import {addCampus} from "../js/domain/campus.js";
import {validateCategory, byOrder} from "../js/domain/taxonomy.js";
import {withDerivedFields} from "../js/domain/material-fields.js";
import { recordings } from "./recordings.js";
import { learning } from "./learning.js";
import {readFileSync} from "node:fs";
import {adaptCurriculum} from "../js/domain/curriculum.js";
export function coursework(db) {
  db.exec("CREATE TABLE IF NOT EXISTS coursework(id INTEGER PRIMARY KEY, data TEXT)");
  const records=learning(db);
  // Only enrolled students have a class boundary. Preserve open demo accounts.
  const classRows=db.prepare(`SELECT e.account,e.class_id classId,g.teacher
    FROM enrollment e LEFT JOIN admission_grants g
    ON g.class_id=e.class_id AND g.teacher=?
    WHERE e.class_id<>''`);
  function roster(teacherId) {
    const rows=new Map(classRows.all(teacherId).map(r=>[r.account,r]));
    const allows=id=>!rows.has(id)||rows.get(id).teacher===teacherId;
    return {allows,rows};
  }
  const canTeach=(teacher,student)=>roster(teacher).allows(student);
  const speech=recordings(db,canTeach);
  const seed=adaptCurriculum(JSON.parse(readFileSync(new URL("../assets/data/db.json",import.meta.url))));
  const entities=["config","topics","vocabSets","flashcards","quizzes","listeningLessons","assignments","submissions","drafts"];
  if(!db.prepare("SELECT id FROM coursework").get()) {

    const state=Object.fromEntries(entities.map(e=>[e,["assignments","submissions","drafts"].includes(e)?[]:seed[e]||[]]));
    db.prepare("INSERT INTO coursework VALUES(1,?)").run(JSON.stringify(state));
  }
  // Install once, preserving local IDs, edits and archived material.
  const catalog = JSON.parse(db.prepare("SELECT data FROM coursework WHERE id=1").get().data);
  if (catalog.campusVersion !== 1) {
    db.prepare("UPDATE coursework SET data=? WHERE id=1").run(JSON.stringify(addCampus(catalog)));
  }
  const read=()=>{
    const s=JSON.parse(db.prepare("SELECT data FROM coursework").get().data);
    s.config ??= structuredClone(seed.config || []);
    s.config.sort(byOrder);
    s.topics.sort(byOrder);
    return s;
  };
  const error=(message)=>{throw Object.assign(Error(message),{status:403});};
  return {
    speech,
    publicCatalog() {
      // Approved course IDs only. Never return drafts, owners, exam answers or class data.
      const s=read(), result={};
      for(const type of ["topics","vocabSets","listeningLessons","quizzes","config"]) {
        const allowed=new Set((seed[type]||[]).map(x=>x.id));
        result[type]=s[type].filter(x=>allowed.has(x.id)&&x.status==="active").map(r=>
          Object.fromEntries(["id","title","name","category","level","topicId","order","description","status"].filter(k=>["number","string"].includes(typeof r[k])).map(k=>[k,r[k]])));
      }
      return result;
    },
    snapshot(user) {
      const s=read();
      s.users=db.prepare("SELECT id,name,email,role,level,COALESCE(status,'active') status FROM accounts").all();
      if(user.role==="admin") {
        const revs = new Map(db.prepare("SELECT target_id, MAX(id) AS rev FROM audit_log WHERE action LIKE 'account.%' GROUP BY target_id").all().map(r=>[r.target_id,r.rev]));
        for (const row of s.users) row.accountRevision=revs.get(row.id)||0;
      }
      if(user.role!=="admin") s.users=s.users.filter(u=>u.status==="active");
      if(user.role==="student") {
        s.users=s.users.filter(u=>u.id===user.id);
        const classes=new Map();
        const eligible=a=>{
          if(!classes.has(a.teacherId))classes.set(a.teacherId,canTeach(a.teacherId,user.id));
          return classes.get(a.teacherId);
        };
        // Preserve the learner's history without accepting more work after a transfer.
        s.assignments=s.assignments.filter(a=>a.studentIds.includes(user.id)&&(eligible(a)||
          s.submissions.some(r=>r.assignmentId===a.id&&r.studentId===user.id))).map(a=>({...a,
          status:eligible(a)?a.status:"archived",
          studentIds:[user.id],teacherName:db.prepare("SELECT name FROM accounts WHERE id=?").get(a.teacherId)?.name||"Giảng viên"}));
        s.submissions=s.submissions.filter(a=>a.studentId===user.id);
        for(const e of ["topics","vocabSets","quizzes","listeningLessons"]) s[e]=s[e].filter(r=>r.status==="active");
        s.flashcards=s.flashcards.filter(r=>s.vocabSets.some(v=>v.id===r.setId));
      } else if(user.role!=="admin") {
        for(const key of ["topics","vocabSets","quizzes","listeningLessons"])
          s[key]=s[key].filter(r=>r.status==="active"||r.ownerId===user.id);
        s.flashcards=s.flashcards.filter(r=>s.vocabSets.some(v=>v.id===r.setId));
        const {allows,rows}=roster(user.id);
        s.users=s.users.filter(u=>u.role!=="student"||allows(u.id))
          .map(u=>({...u,classId:rows.get(u.id)?.classId}));
        s.assignments=s.assignments.filter(a=>a.teacherId===user.id).map(a=>{
          const studentIds=a.studentIds.filter(allows);
          return {...a,studentIds,restrictedRoster:studentIds.length!==a.studentIds.length};
        }).filter(a=>a.studentIds.length);
        s.submissions=s.submissions.filter(a=>s.assignments.some(v=>v.id===a.assignmentId&&v.studentIds.includes(a.studentId)));
      }
      s.drafts=s.drafts.filter(a=>a.studentId===user.id);
      return {...s,...records.snapshot(user,s)};
    },
    write(user,operations) {
      if(!Array.isArray(operations)||operations.length>30||operations.some(op=>!op)) error("Yêu cầu không hợp lệ.");
      db.exec("BEGIN IMMEDIATE");
      try {
        const s=read();
        const classroom=user.role==="teacher"?roster(user.id):null;
        let changed=false;
        for(const {entity,values:v} of operations) {
          if(records.write(user,entity,v,s)) continue;
          changed=true;
          if(!entities.includes(entity)||!v) error("Loại dữ liệu chưa hỗ trợ.");
          const rows=s[entity];
          const own=["submissions","drafts"].includes(entity);
          // Sinh viên chỉ được chạm bài của chính mình: tìm theo (studentId, assignmentId), bỏ qua id gửi lên
          // để không ghi đè bài nộp của người khác bằng cách đoán id.
          const old=own&&user.role==="student"
            ? rows.find(r=>r.studentId===user.id&&r.assignmentId===v.assignmentId)
            : rows.find(r=>r.id===v.id);
          if(old && v.updatedAt && old.updatedAt!==v.updatedAt) error("Dữ liệu đã thay đổi. Hãy tải lại.");
          if(v.expectedRevision!==undefined && v.expectedRevision!==(old?.revision||0))
            throw Object.assign(Error("Phiên bản đã thay đổi. Giữ lại nội dung và tải lại trang."),{status:409});
          let value;
          // Tính lại câu, chỗ trống và giải thích đi kèm, nếu không sinh viên vẫn thấy nội dung trước khi sửa.
          try { value={...old,...withDerivedFields(entity,v,old)}; }
          catch { throw Object.assign(Error("Nội dung học liệu chưa hợp lệ."),{status:400}); }
          delete value.expectedRevision;
          if(entity==="config" || entity==="topics") {
            if(entity==="config"&&user.role!=="admin") error("Chỉ quản trị viên được sửa cấu hình.");
            value={...old,...validateCategory(entity,rows,old,v)};
          }
          if(["vocabSets","listeningLessons","quizzes"].includes(entity) && value.topicId && value.topicId!==old?.topicId
             && !s.topics.some(t=>t.id===value.topicId&&t.status==="active")) error("Chủ đề đã ẩn hoặc không tồn tại.");
          if(["submissions","drafts"].includes(entity)) {
            // A grade must be authorized against the assignment of the stored submission.
            if(user.role!=="student" && old?.assignmentId!==value.assignmentId)error("Bài nộp không khớp bài giao.");
            const a=s.assignments.find(a=>a.id===value.assignmentId);
            if(!a) error("Không có bài giao.");
            if(user.role==="student") {
              if(entity==="submissions" && v.assignmentRevision!==undefined && v.assignmentRevision!==(a.revision||0))
                throw Object.assign(Error("Đề đã thay đổi. Hãy kiểm tra lại yêu cầu trước khi nộp."),{status:409});
              if(entity==="drafts"&&s.submissions.some(r=>r.studentId===user.id&&r.assignmentId===a.id&&r.status==="graded"))error("Bài đã được chấm.");
              if(a.opensAt&&Date.parse(a.opensAt)>Date.now())error("Chưa đến giờ nhận bài.");
              if(!a.studentIds.includes(user.id)||!canTeach(a.teacherId,user.id)||a.status!=="active"||old?.status==="graded"||(!a.allowLate&&Date.parse(a.dueAt)<Date.now())) error("Bài giao đã khóa hoặc không thuộc tài khoản.");
              if(typeof v.text!=="string"||v.text.length>10000||(entity==="submissions"&&v.text.trim().length<30)) error("Nội dung bài chưa hợp lệ.");
              const draft=s.drafts.find(d=>d.assignmentId===a.id&&d.studentId===user.id);
              if(entity==="submissions" && (v.draftRevision??0)!==(draft?.revision||0))
                throw Object.assign(Error("Có bản nháp mới hơn. Hãy sao chép phần đang viết và tải lại."),{status:409});
              const audioMeta=speech.attach(user,a,v.audioMeta,entity==="submissions",old?.audioMeta);
              value={...old,assignmentId:a.id,studentId:user.id,text:v.text,audioMeta,status:entity==="drafts"?"draft":"pending",score:null,feedback:"",submittedAt:new Date().toISOString()};
              if(entity==="submissions"){
                const {title,type,level,description,keywords=[],targetWords,dueAt,revision,allowLate}=a;
                value.brief={title,type,level,description,keywords,targetWords,dueAt,revision,allowLate};
                value.attempt=(old?.attempt||(old?1:0))+1;
                value.earlier=[...(old?.earlier||[]),...(old?[{attempt:old.attempt||1,submittedAt:old.submittedAt,chars:old.text?.length||0}]:[])].slice(-20);
              }
            } else {
              if(entity!=="submissions"||!old||!classroom?.allows(old.studentId)||!a.studentIds.includes(old.studentId)||a.teacherId!==user.id||!Number.isFinite(v.score)||v.score<0||v.score>10||typeof v.feedback!=="string"||v.feedback.trim().length<10) error("Không có quyền chấm hoặc điểm chưa hợp lệ.");
              const feedback=v.feedback.trim();
              if(feedback.length>3000)error("Phản hồi tối đa 3000 ký tự.");
              const history=old.gradeHistory||[];
              if(old.status==="graded"&&old.score===v.score&&old.feedback===feedback)continue;
              const reason=old.status==="graded"&&typeof v.reason==="string"?v.reason.trim():"";
              if(old.status==="graded"&&(!reason||reason.length>500)) error("Nhập lý do điều chỉnh điểm, tối đa 500 ký tự.");
              const grade={score:v.score,feedback,reason,graderId:user.id,gradedAt:new Date().toISOString()};
              value={...old,...grade,status:"graded",gradeHistory:[...history,grade]};
            }
          } else {
            if(!["teacher","admin"].includes(user.role)) error("Chỉ giảng viên được quản lý học liệu.");
            // Chủ sở hữu thẻ là chủ bộ thẻ HIỆN TẠI của thẻ (old.setId), không phải bộ đích gửi lên.
            const owner=entity==="assignments"?old?.teacherId:entity==="flashcards"?s.vocabSets.find(r=>r.id===old?.setId)?.ownerId:old?.ownerId;
            if(old&&owner!==user.id&&user.role!=="admin") error("Bạn không sở hữu học liệu.");
            if(entity==="assignments") {
              if(!Array.isArray(value.studentIds)||!value.studentIds.length||!Number.isFinite(Date.parse(value.dueAt))) error("Danh sách sinh viên hoặc hạn nộp chưa hợp lệ.");
              if(classroom&&(!value.studentIds.every(classroom.allows)||old?.studentIds.some(id=>!classroom.allows(id))))
                error("Danh sách có sinh viên ngoài lớp được phân công. Hãy tải lại.");
              value.studentIds=[...new Set(value.studentIds)];
              if(!old&&Date.parse(value.dueAt)<=Date.now())error("Hạn nộp phải ở tương lai.");
              if(value.opensAt&&!(Date.parse(value.opensAt)<Date.parse(value.dueAt)))error("Giờ mở phải trước hạn nộp.");
              if(old&&s.submissions.some(r=>r.assignmentId===old.id)&&old.type!==value.type)error("Không đổi kỹ năng khi đã có bài nộp.");
              if(!old&&s.assignments.some(r=>r.teacherId===user.id&&r.title===value.title&&r.dueAt===value.dueAt&&r.status==="active"&&r.studentIds.some(id=>value.studentIds.includes(id))))error("Đã giao bài này cho người học cùng thời hạn.");
              // Sinh viên đã được giao rồi mới bị khóa thì giữ lại, để giảng viên còn sửa được bài.
              for(const id of value.studentIds) if(!old?.studentIds.includes(id)&&!db.prepare("SELECT id FROM accounts WHERE id=? AND role='student' AND COALESCE(status,'active')='active'").get(id)) error("Sinh viên không tồn tại.");
              // Học liệu lưu trữ sau khi giao thì vẫn giữ được, chỉ cấm gắn mới.
              const sameResource=old&&old.resourceId===value.resourceId&&old.resourceType===value.resourceType;
              if(value.resourceId&&!sameResource&&!s[value.resourceType]?.some(r=>r.id===value.resourceId&&r.status==="active")) error("Học liệu không khả dụng.");
              if(s.submissions.some(r=>r.assignmentId===old?.id&&!value.studentIds.includes(r.studentId))) error("Không bỏ sinh viên đã nộp.");
              value.teacherId=old?.teacherId||user.id;
            } else value.ownerId=old?.ownerId||user.id;
            if(entity==="flashcards"&&!s.vocabSets.some(r=>r.id===value.setId&&r.ownerId===user.id)) error("Bộ thẻ không thuộc tài khoản.");
            if(entity!=="assignments" && !String(value.title||value.name||value.word||"").trim()) error("Cần tên học liệu.");
          }
          value.revision=(old?.revision||0)+1;
          value.id=old?.id||Math.max(0,...rows.map(r=>r.id))+1;
          value.status ||= "active";
          value.updatedAt=new Date().toISOString();
          if(old) rows[rows.indexOf(old)]=value; else rows.push(value);
          if(entity==="submissions"&&user.role==="student") s.drafts=s.drafts.filter(d=>!(d.assignmentId===value.assignmentId&&d.studentId===user.id));
        }
        if(changed) db.prepare("UPDATE coursework SET data=? WHERE id=1").run(JSON.stringify(s));
        db.exec("COMMIT");
      } catch(e) {db.exec("ROLLBACK");throw e;}
    }
  };
}
