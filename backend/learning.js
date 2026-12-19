import {sense} from "../js/domain/review-hub.js";
import {classMistakes} from "../js/domain/reteach.js";
import { dayOf } from "./wallet.js";
import { gradeQuiz } from "../js/domain/assessment.js";
import { course as ipaCourse } from "../js/domain/ipa-course.js";
import { gradeIpaAttempt, logId } from "../js/domain/ipa-path.js";

const ipaEvent=/^ipa:(\d{1,2}):[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ipaResources=new Map(ipaCourse.map(unit=>[logId(unit.id),unit.id]));
const ipaLesson=id=>ipaResources.get(typeof id==="string"?Number(id):id);
const isIpa=value=>value.ipa!==undefined || ipaLesson(value.resourceId)!==undefined ||
  typeof value.eventId==="string" && value.eventId.toLowerCase().startsWith("ipa:");

const types = ["progressLogs","quizResults","personalWords","cardReviews","listeningProgress","writingPractices"];
const check = (valid,message="Dữ liệu luyện tập không hợp lệ.") => {
  if(!valid) throw Object.assign(Error(message),{status:400});
};

// Share the coursework transaction so the attempt and its activity log commit together.
export function learning(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS learning_records(
    id INTEGER PRIMARY KEY, student INTEGER NOT NULL, entity TEXT NOT NULL, ref TEXT,
    payload TEXT NOT NULL, created TEXT NOT NULL, updated TEXT NOT NULL,
    UNIQUE(student,entity,ref))`);
  function snapshot(user,state) {
    const out=Object.fromEntries(types.map(key=>[key,[]]));
    const attempts=[];
    const own=user.role==="student";
    const students=new Set(state.assignments.flatMap(a=>a.studentIds));
    const rows=own ? db.prepare("SELECT * FROM learning_records WHERE student=? ORDER BY id").all(user.id) :
      db.prepare("SELECT * FROM learning_records WHERE entity IN ('quizResults','progressLogs') ORDER BY id").all();
    for(const r of rows) {
      if(!own && user.role!=="admin" && !students.has(r.student))continue;
      const data=JSON.parse(r.payload);
      if(user.role==="teacher"&&r.entity==="quizResults")attempts.push({...data,studentId:r.student});
      if(!own) {
        const fields=["kind","date","minutes","resourceId","quizId","score","correct","total","completedAt","status","skill"];
        for(const key of Object.keys(data)) if(!fields.includes(key)) delete data[key];
      }
      out[r.entity].push({...data,id:r.id,studentId:r.student,createdAt:r.created,updatedAt:r.updated});
    }
    if(user.role==="teacher")out.classMistakes=classMistakes(state,user.id,attempts);
    return out;
  }
  function write(user,entity,value,s) {
    if(!types.includes(entity))return false;
    check(value && typeof value==="object" && !Array.isArray(value));
    if(user.role!=="student" || value.studentId!==user.id)
      throw Object.assign(Error("Chỉ được lưu kết quả của chính mình."),{status:403});
    let ref=null, row={...value};
    const time=new Date().toISOString();
    if(entity==="quizResults") {
      const quiz=s.quizzes.find(q=>q.id===value.quizId && q.status==="active");
      check(quiz && Array.isArray(value.answers),"Quiz không còn khả dụng.");
      if(value.questionSnapshot && JSON.stringify(value.questionSnapshot)!==JSON.stringify(quiz.questions))
        throw Object.assign(Error("Đề đã cập nhật. Vui lòng tải lại và kiểm tra trước khi nộp."),{status:409});
      let result;
      try { result=gradeQuiz(quiz,value.answers); } catch(e){ check(false,e.message); }
      if(value.attemptId){
        check(typeof value.attemptId==="string" && value.attemptId.length<128);
        ref="attempt:"+value.attemptId;
        if(db.prepare("SELECT 1 FROM learning_records WHERE student=? AND entity=? AND ref=?").get(user.id,entity,ref))return true;
      }
      row={quizId:quiz.id,attemptId:value.attemptId,answers:value.answers,...result,questionSnapshot:quiz.questions,completedAt:time,status:"completed"};
    } else if(entity==="progressLogs" && isIpa(value)) {
      const event=typeof value.eventId==="string" && ipaEvent.exec(value.eventId);
      const lesson=ipaLesson(value.resourceId);
      const ipa=gradeIpaAttempt(value.ipa);
      check(value.kind==="pronunciation" && lesson && value.resourceId===logId(lesson) &&
        event && event[1]===String(lesson) && ipa,"Lượt luyện IPA không hợp lệ.");
      const eventId=value.eventId.toLowerCase();
      ref="event:"+eventId;
      if(db.prepare("SELECT 1 FROM learning_records WHERE student=? AND entity=? AND ref=?").get(user.id,entity,ref))return true;
      row={kind:"pronunciation",resourceId:value.resourceId,eventId,date:dayOf(new Date(time)),
        status:"completed",minutes:0,eligible:true,ruleVersion:2,practiceAgain:!ipa.pass,ipa};
    } else if(entity==="progressLogs") {
      check(typeof value.kind==="string" && value.kind.length<=48 && /^\d{4}-\d\d-\d\d$/.test(value.date));
      check((value.minutes??0)>=0 && (value.minutes??0)<=1440 && (value.xp??0)>=0 && (value.xp??0)<=500);
      row.date=dayOf(new Date(time));
      row.ruleVersion=2;
      const related=(type,key)=>db.prepare("SELECT id,payload FROM learning_records WHERE student=? AND entity=? AND ref=?").get(user.id,type,String(key));
      row.eligible=true;
      if(value.kind==="quiz"){
        const record=related("quizResults","attempt:"+value.attemptId);
        row.eligible=!!record && JSON.parse(record.payload).quizId===value.resourceId;
      }
      if(value.kind==="flashcard"){
        row.cardType=value.cardType==="personal"?"personal":"set";
        const personal=row.cardType==="personal";
        const card=personal
          ? JSON.parse(db.prepare("SELECT payload FROM learning_records WHERE student=? AND entity='personalWords' AND id=?").get(user.id,value.resourceId??null)?.payload||"null")
          : s.flashcards.find(c=>c.id===value.resourceId);
        row.eligible=!!card && (personal || !!related("cardReviews",value.resourceId));
        row.senseKey=card?sense(card):null;
      }
      if(value.kind==="listening" && value.resourceId===-7001){
        const record=JSON.parse(related("listeningProgress",-7001)?.payload||"{}");
        check(record.status==="completed" && record.segments.heard && record.attemptId===value.attemptId && value.eventId==="plans:"+value.attemptId);
      }
      if(value.kind==="video"){
        check(Number.isInteger(value.resourceId));
        ref="video:"+value.resourceId+":"+row.date;
        const prev=JSON.parse(related(entity,ref)?.payload||"{}");
        if(Array.isArray(value.seconds)){
          check(value.seconds.length<=86400 && value.seconds.every(t=>Number.isInteger(t)&&t>=0&&t<86400));
          const used=new Set(db.prepare("SELECT payload FROM learning_records WHERE student=? AND entity='progressLogs' AND ref LIKE ? AND ref<>?").all(user.id,"video:"+value.resourceId+":%",ref).flatMap(r=>JSON.parse(r.payload).seconds||[]));
          row.seconds=[...new Set([...(prev.seconds||[]),...value.seconds.filter(t=>!used.has(t))])];
          row.base=prev.base??Number(prev.minutes||0);
          row.minutes=row.base+row.seconds.length/60;
        }else row.minutes=Math.max(prev.minutes||0,value.minutes||0);
      } else if(value.eventId) {
        check(typeof value.eventId==="string" && value.eventId.length<160);
        ref="event:"+value.eventId;
        if(db.prepare("SELECT 1 FROM learning_records WHERE student=? AND entity=? AND ref=?").get(user.id,entity,ref))return true;
      }
    } else if(entity==="personalWords") {
      check(typeof value.word==="string" && !!value.word.trim() && value.word.length<=160);
      ref=value.word.trim().toLowerCase();
    } else if(entity==="cardReviews") {
      check(s.flashcards.some(c=>c.id===value.cardId));
      ref=String(value.cardId);
    } else if(entity==="listeningProgress") {
      if(value.lessonId===-7001){
        const v=value.segments;
        check(Number.isInteger(value.currentIndex)&&value.currentIndex>=0&&value.currentIndex<=4&&v&&typeof value.attemptId==="string"&&value.attemptId.length<110);
        const prior=db.prepare("SELECT payload FROM learning_records WHERE student=? AND entity=? AND ref='-7001'").get(user.id,entity);
        const old=prior&&JSON.parse(prior.payload);
        if(old?.status==="completed"&&old.attemptId===value.attemptId)return true;
        if(old && old.attemptId!==value.attemptId)check(value.previous===old.attemptId && old.status==="completed","Bài đã thay đổi ở tab khác. Hãy tải lại.");
        if(value.status==="completed")check(value.currentIndex===4&&v.choice===4&&/^(four|4)$/i.test(String(v.gap).trim())&&(v.spoken||v.reply?.trim()));
      }
      check((value.lessonId===-7001 || s.listeningLessons.some(l=>l.id===value.lessonId)) && !!value.segments && typeof value.segments==="object");
      ref=String(value.lessonId);
    } else {
      check(value.promptId && String(value.promptId).length<140 && typeof value.draftText==="string");
      ref=String(value.promptId);
    }
    if((entity==="cardReviews"||entity==="personalWords")&&value.expectedReview!==undefined) {
      const prior=db.prepare("SELECT payload FROM learning_records WHERE student=? AND entity=? AND ref=?").get(user.id,entity,ref);
      if((JSON.parse(prior?.payload||"{}").reviewedAt||null)!==value.expectedReview)
        throw Object.assign(Error("Thẻ vừa được ôn ở thiết bị khác. Tải lại lịch mới."),{status:409});
      delete row.expectedReview;
    }
    const payload=JSON.stringify(row);
    check(payload.length<=400000,"Nội dung luyện tập quá dài.");
    db.prepare(`INSERT INTO learning_records(student,entity,ref,payload,created,updated) VALUES(?,?,?,?,?,?)
      ON CONFLICT(student,entity,ref) DO UPDATE SET payload=excluded.payload,updated=excluded.updated`)
      .run(user.id,entity,ref,payload,time,time);
    return true;
  }
  return {snapshot,write};
}
