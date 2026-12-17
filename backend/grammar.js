import {course as lessons} from "../js/domain/grammar-course.js";
import {advance} from "../js/domain/grammar-progress.js";
export function grammarStore(db){
  db.exec(`CREATE TABLE IF NOT EXISTS grammar_attempts(student INTEGER,lesson TEXT,version INTEGER,progress TEXT,PRIMARY KEY(student,lesson,version))`);
  return (user,data)=>{
    const read=()=>Object.fromEntries(db.prepare("SELECT lesson,progress FROM grammar_attempts WHERE student=? AND version=1").all(user.id).map(r=>[r.lesson,JSON.parse(r.progress)]));
    if(!data)return read();
    const lesson=lessons.find(l=>l.id===data.lesson);
    if(!lesson)throw Object.assign(Error("Bài chưa mở."),{status:404});
    db.exec("BEGIN IMMEDIATE");
    try{
      const next=advance(lesson,read()[lesson.id],data);
      db.prepare("INSERT OR REPLACE INTO grammar_attempts VALUES(?,?,?,?)").run(user.id,lesson.id,lesson.version,JSON.stringify(next));
      db.exec("COMMIT");
      return next;
    }catch(e){db.exec("ROLLBACK");throw e}
  };
}

// Aggregate by one class, one lesson version and one item. Never return text written by learners.
export function classPractice(db,user){
  if(!["teacher","admin"].includes(user?.role))throw Object.assign(Error("Cần quyền giảng viên."),{status:403});
  const rows=db.prepare(`SELECT e.class_id AS classId,g.lesson,g.version,g.progress FROM grammar_attempts g
    JOIN enrollment e ON e.account=g.student JOIN applications a ON a.id=e.application
    WHERE a.state='activated' AND e.class_id<>'' AND (?='admin' OR EXISTS (
      SELECT 1 FROM admission_grants r WHERE r.teacher=? AND r.class_id=e.class_id
    )) ORDER BY e.class_id,g.lesson`).iterate(user.role,user.id);
  const groups=new Map(),minimum=5;
  for(const row of rows){
    const lesson=lessons.find(l=>l.id===row.lesson&&l.version===row.version);
    if(!lesson)continue;
    const key=JSON.stringify([row.classId,lesson.id,lesson.version]);
    if(!groups.has(key))groups.set(key,{classId:row.classId,lesson:lesson.id,version:lesson.version,
      items:lesson.items.map(()=>({seen:0,missed:0}))});
    const {attempts,errors}=JSON.parse(row.progress);
    const wrong=new Set(errors.map(e=>e.index));
    groups.get(key).items.forEach((cell,i)=>{
      if(attempts[i]||wrong.has(i))cell.seen++;
      if(wrong.has(i))cell.missed++;
    });
  }
  const result=[];
  for(const {items,...group} of groups.values()){
    const bands=items.map(({seen,missed})=>seen<minimum?null:missed/seen<.25?"low":missed/seen<.5?"medium":"high");
    if(bands.some(Boolean))result.push({...group,bands});
  }
  return {minimum,groups:result};
}
