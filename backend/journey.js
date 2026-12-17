import {tourEditor} from "./tour-editor.js";
import {randomUUID} from "node:crypto";
import {capabilities,record,groups,modules,words,updateNotebook} from "../js/domain/trial.js";
import {course as lessons,trialLessons as samples} from "../js/domain/grammar-course.js";
import {advance} from "../js/domain/grammar-progress.js";

const fail=(status,message)=>{throw Object.assign(Error(message),{status})};
export function journey(db,admit,prefs,clock=Date.now){
  db.exec(`CREATE TABLE IF NOT EXISTS trial_holds(guest TEXT,topic TEXT,unit INTEGER,lease TEXT,expires INTEGER,PRIMARY KEY(guest,topic));
    CREATE TABLE IF NOT EXISTS guest_practice(guest TEXT PRIMARY KEY,data TEXT,updated INTEGER);
    CREATE TABLE IF NOT EXISTS learner_guides(student INTEGER,page TEXT,step INTEGER,state TEXT,version INTEGER,updated INTEGER,PRIMARY KEY(student,page));
    CREATE TABLE IF NOT EXISTS feature_rules(scope TEXT,module TEXT,mode TEXT,quota INTEGER,message TEXT,PRIMARY KEY(scope,module));
    CREATE TABLE IF NOT EXISTS feature_windows(scope TEXT,module TEXT,mode TEXT,quota INTEGER,message TEXT,starts INTEGER,ends INTEGER,PRIMARY KEY(scope,module));
    CREATE TABLE IF NOT EXISTS trial_imports(student INTEGER PRIMARY KEY,guest TEXT UNIQUE,decision TEXT,created INTEGER,data TEXT);`);
  const editor=tourEditor(db);
  const one=(q,...args)=>db.prepare(q).get(...args),all=(q,...args)=>db.prepare(q).all(...args);
  const usage=key=>JSON.parse(one("SELECT data FROM guest_practice WHERE guest=?",key)?.data||"{}");
  const rules=()=>all("SELECT scope,module,mode,quota AS 'limit',message FROM feature_rules");
  const windows=()=>all("SELECT scope,module,mode,quota AS 'limit',message,starts,ends FROM feature_windows ORDER BY starts");
  const revision=()=>one("SELECT COALESCE(MAX(id),0) rev FROM audit_log WHERE action='features.update'").rev;
  function policy(user){
    const cls=user&&admit.enrollment(user.id)?.classId;
    const result={};
    const now=clock();
    // A temporary override never replaces the permanent rule in the database.
    const rows=[...windows().filter(r=>r.starts<=now&&now<r.ends),...rules()];
    for(const m of modules){
      const global=rows.find(r=>r.scope==="*"&&r.module===m);
      const role=rows.find(r=>r.scope===(user?"@students":"guest")&&r.module===m);
      const local=cls&&rows.find(r=>r.scope===cls&&r.module===m);
      result[m]=["off","maintenance"].includes(global?.mode)?global:local||role||global;
    }
    return result;
  }
  const caps=user=>capabilities({},policy(user),!!user);
  function config(user,d){
    if(user?.role!=="admin")fail(403,"Quyền quản trị cần thiết.");
    if(d){
      const {scope,module,mode,limit,message,starts,ends}=d;
      const timed=d.timed===true;
      if(timed&&mode!=="inherit"&&(!Number.isSafeInteger(starts)||!Number.isSafeInteger(ends)||
        starts<0||ends<=starts||ends<=clock()||ends>8640000000000000))fail(400,"Chọn khoảng thời gian hợp lệ, kết thúc sau hiện tại.");
      if(!modules.includes(module)||!["open","off","maintenance","view","inherit"].includes(mode)||
        typeof scope!=="string"||!scope.trim()||scope!==scope.trim()||!/^(?:@students|\*|[\p{L}\p{M}\d ._-]{1,40})$/u.test(scope)||!Number.isInteger(limit)||limit<0||limit>groups[module][1]||
        typeof message!=="string"||message.length>140)fail(400,"Kiểm tra lại phạm vi, chế độ và số lượt.");
      db.exec("BEGIN IMMEDIATE");
      try{
        if(d.rev!==undefined&&d.rev!==revision())fail(409,"Có quản trị viên vừa thay đổi chính sách. Hãy tải lại trước khi lưu.");
        if(timed){
          if(mode==="inherit")db.prepare("DELETE FROM feature_windows WHERE module=? AND scope=?").run(module,scope);
          else db.prepare("INSERT OR REPLACE INTO feature_windows VALUES(?,?,?,?,?,?,?)").run(scope,module,mode,limit,message,starts,ends);
        }else if(mode==="inherit")db.prepare("DELETE FROM feature_rules WHERE module=? AND scope=?").run(module,scope);
        else db.prepare("INSERT OR REPLACE INTO feature_rules VALUES(?,?,?,?,?)").run(scope,module,mode,limit,message);
        db.prepare("INSERT INTO audit_log(at,actor_id,action,detail) VALUES(?,?,?,?)").run(new Date().toISOString(),user.id,"features.update",
          JSON.stringify({scope,module,limit,mode,timed,...(timed&&mode!=="inherit"?{starts,ends}:{})}));
        db.exec("COMMIT");
      }catch(e){db.exec("ROLLBACK");throw e}
    }
    const stages=["SELECT COUNT(*) n FROM placement_attempts","SELECT COUNT(*) n FROM placement_attempts WHERE submitted IS NOT NULL",
      "SELECT COUNT(*) n FROM applications","SELECT COUNT(*) n FROM enrollment","SELECT COUNT(*) n FROM applications WHERE state='activated'",
      "SELECT COUNT(DISTINCT account) n FROM enrollment JOIN learning_records ON student=account AND entity='progressLogs'"];
    const classes=all("SELECT class_id scope,COUNT(*) n FROM enrollment JOIN accounts ON accounts.id=enrollment.account WHERE accounts.status='active' GROUP BY class_id");
    return {rules:rules(),windows:windows(),rev:revision(),now:clock(),stages:stages.map(q=>one(q).n),classes,
      total:one("SELECT COUNT(*) n FROM accounts WHERE role='student' AND status='active'").n,
      mail:all("SELECT state,COUNT(*) n FROM mail_outbox GROUP BY state")};
  }
  // A reservation lasts longer than the provider timeout. No draft is saved on the server.
  async function suggest(guest,d,respond){
    if(!["chat","writing"].includes(d?.group)||d.accepted!==true||
        typeof d.text!=="string"||!d.text.trim()||d.text.length>600||!Number.isInteger(d.unit))fail(400,"Kiểm tra câu trả lời và xác nhận gửi.");
    const lease=randomUUID();
    db.exec("BEGIN IMMEDIATE");
    try{
      db.prepare("DELETE FROM trial_holds WHERE expires<=?").run(Date.now());
      const data=usage(guest);
      if(d.unit!==(data[d.group]?.length||0))fail(409,"Lượt này đã thay đổi. Hãy tải lại.");
      record(data,d.group,d.unit,policy(null)); // validate only, commit after a valid response
      if(!db.prepare("INSERT OR IGNORE INTO trial_holds VALUES(?,?,?,?,?)").run(guest,d.group,d.unit,lease,Date.now()+40000).changes)
        fail(409,"Một thẻ khác đang xử lý câu trả lời này.");
      db.exec("COMMIT");
    }catch(e){db.exec("ROLLBACK");throw e}
    try{
      const result=await respond({task:d.group,text:d.text.trim(),accepted:true});
      if(!result)fail(503,"Dịch vụ chưa phản hồi.");
      return {...trial(guest,{group:d.group,unit:d.unit},lease),result};
    }finally{
      db.prepare("DELETE FROM trial_holds WHERE lease=?").run(lease);
    }
  }
  function trial(guest,d,lease){
    db.exec("BEGIN IMMEDIATE");
    try{
      const data=usage(guest),rules=policy(null);
      if(d?.notebook){
        updateNotebook(data,d.notebook,rules);
      }else if(d){
        if(["chat","writing"].includes(d.group)){
          const hold=one("SELECT * FROM trial_holds WHERE guest=? AND topic=? AND expires>?",guest,d.group,Date.now());
          if(hold?.lease!==lease)fail(409,"Lượt đang xử lý hoặc đã hết hạn. Hãy tải lại.");
          if(d.unit>(data[d.group]?.length||0))fail(400,"Hãy hoàn tất lần lượt từng câu.");
        }
        record(data,d.group,d.unit,rules);
        if(d.action!==undefined){
          const lesson=lessons.find(l=>l.id===samples[d.unit]);
          if(d.group!=="grammar"||!lesson||d.action?.lesson!==lesson.id)fail(400,"Bài này không thuộc lượt học thử.");
          // Store only server-validated transitions, never a client-supplied score or notebook.
          const lab=data.lab??={};
          lab[lesson.id]=advance(lesson,lab[lesson.id],d.action);
        }
        if(d.group==="planner"&&!data.focusUntil)data.focusUntil=Date.now()+300000;
        data.last=d.group;
      }
      if(d){
        db.prepare("INSERT OR REPLACE INTO guest_practice VALUES(?,?,?)").run(guest,JSON.stringify(data),Date.now());
      }
      db.exec("COMMIT");
      return {data,features:capabilities(data,rules),now:Date.now()};
    }catch(e){db.exec("ROLLBACK");throw e}
  }
  function tours(user,d){
    if(user?.role!=="student")fail(403,"Hãy đăng nhập bằng tài khoản học viên.");
    const enrollment=admit.enrollment(user.id);
    const editions=editor.published();
    const trial=enrollment?.guest?usage(enrollment.guest):{};
    if(d?.import){
      if(!enrollment?.guest||!["yes","no"].includes(d.import))fail(400,"Không có phiên học thử.");
      if(!trial.last)fail(400,"Chưa có tiến độ học thử.");
      db.exec("BEGIN IMMEDIATE");
      try{
        const accepted=d.import==="yes";
        const payload=accepted?{words:(trial.words||[]).map(i=>words[i]),last:trial.last,lessons:[]}:{};
        const now=Date.now(),stamp=new Date(now).toISOString();
        const receipt=db.prepare("INSERT OR IGNORE INTO trial_imports VALUES(?,?,?,?,?)")
          .run(user.id,enrollment.guest,d.import,now,JSON.stringify(payload));
        // The consent receipt and both imports commit together. Never replace member data.
        if(receipt.changes&&accepted){
          const addWord=db.prepare(`INSERT INTO learning_records(student,entity,ref,payload,created,updated)
            VALUES(?,'personalWords',?,?,?,?) ON CONFLICT(student,entity,ref) DO NOTHING`);
          for(const [word,meaning] of payload.words){
            const entry={word,meaning,source:"Học thử",status:"new"};
            addWord.run(user.id,word.trim().toLowerCase(),JSON.stringify(entry),stamp,stamp);
          }
          const addLesson=db.prepare(`INSERT INTO grammar_attempts(student,lesson,version,progress)
            VALUES(?,?,?,?) ON CONFLICT(student,lesson,version) DO NOTHING`);
          for(const {id,version} of lessons){
            const progress=trial.lab?.[id];
            if(!samples.includes(id)||progress?.version!==version)continue;
            if(addLesson.run(user.id,id,version,JSON.stringify(progress)).changes)payload.lessons.push(id);
          }
          if(trial.notebook?.draft){
            const message={promptId:"meetup",promptTitle:"Đổi lịch học nhóm",level:"A2",
              draftText:trial.notebook.draft,status:"draft",history:[]};
            payload.writing=!!db.prepare(`INSERT INTO learning_records(student,entity,ref,payload,created,updated)
              VALUES(?,'writingPractices','meetup',?,?,?) ON CONFLICT(student,entity,ref) DO NOTHING`)
              .run(user.id,JSON.stringify(message),stamp,stamp).changes;
          }
          if(trial.notebook?.preferences){
            const existing=prefs.read(user.id);
            const patch=Object.fromEntries(Object.entries(trial.notebook.preferences).filter(([k])=>!Object.hasOwn(existing,k)));
            if(Object.keys(patch).length)prefs.save(user.id,{rev:existing.rev,patch});
            payload.preferences=Object.keys(patch);
          }
          db.prepare("UPDATE trial_imports SET data=? WHERE student=?").run(JSON.stringify(payload),user.id);
        }
        db.exec("COMMIT");
      }catch(e){db.exec("ROLLBACK");throw e}
    }else if(d){
      if(typeof d.page!=="string"||!/^[\w-]{1,50}$/.test(d.page)||!Number.isInteger(d.step)||d.step<0||d.step>5||
        !["active","done","skipped","off"].includes(d.state))fail(400,"Bước không phù hợp.");
      const version=d.version??1;
      if(!Number.isSafeInteger(version)||version<1||version>(editions[d.page]?.version||1))fail(400,"Phiên bản hướng dẫn không hợp lệ.");
      db.prepare(`INSERT INTO learner_guides VALUES(?,?,?,?,?,?)
        ON CONFLICT(student,page) DO UPDATE SET step=excluded.step,state=excluded.state,version=excluded.version,updated=excluded.updated
        WHERE learner_guides.version<=excluded.version`).run(user.id,d.page,d.step,d.state,version,Date.now());
    }
    const saved=one("SELECT data FROM trial_imports WHERE student=?",user.id);
    const used=!!enrollment?.guest&&one("SELECT 1 FROM trial_imports WHERE guest=?",enrollment.guest);
    return {editions,first:!!enrollment,canImport:!!(trial.last&&!saved&&!used),carried:JSON.parse(saved?.data||"null"),
      pages:all("SELECT page,step,state,version,updated FROM learner_guides WHERE student=?",user.id)};
  }
  return {caps,config,trial,tours,suggest,editTour:editor.manage};
}
