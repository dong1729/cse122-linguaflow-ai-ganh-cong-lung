import {randomUUID} from "node:crypto";
import {isDeepStrictEqual} from "node:util";
import {examSets} from "../js/domain/exam-bank.js";
import {dayOf} from "./wallet.js";

const ensure = (ok, status=400, message="Dữ liệu luyện đề không hợp lệ.") => {
  if (!ok) throw Object.assign(new Error(message),{status});
};
const record = value => value && typeof value === "object" && !Array.isArray(value);
const summary = ({parts,...info}) => ({
  ...info, parts:parts.map(({name,questions,audio})=>({name,count:questions.length,audio:!!audio}))
});
const flatten = set => set.parts.flatMap(part => part.questions.map(q=>({
  ...q,part:part.name,passage:q.passage || part.passage || "",audio:!!part.audio
})));
const expose = row => {
  if (row.finished != null) return row;
  return {...row,questions:row.questions.map(({answer,explain,...q})=>q)};
};
const snapshot = (body,questions) => {
  const index = i => Number.isInteger(i) && i>=0 && i<questions.length;
  const {answers,flags,idx} = body;
  ensure(index(idx) && record(answers) && record(flags));
  for(const [k,v] of Object.entries(answers))
    ensure(String(+k)===k && index(+k) && Number.isInteger(v) && v>=0 && v<questions[k].options.length);
  for(const [k,v] of Object.entries(flags))ensure(String(+k)===k && index(+k) && typeof v==="boolean");
  return {idx,answers,flags};
};

// Keep one immutable question snapshot per attempt. Start, autosave, timeout
// and manual submission serialize on the same SQLite write lock.
export function exams(db,{clock=Date.now,bank=examSets}={}) {
  db.exec(`CREATE TABLE IF NOT EXISTS exam_attempts(
    attempt TEXT PRIMARY KEY, student INTEGER NOT NULL, set_id TEXT NOT NULL,
    started INTEGER NOT NULL, finished INTEGER, payload TEXT NOT NULL);
    CREATE UNIQUE INDEX IF NOT EXISTS exam_active ON exam_attempts(student) WHERE finished IS NULL;
    CREATE INDEX IF NOT EXISTS exam_history ON exam_attempts(student,finished DESC);`);
  if(db.prepare("PRAGMA user_version").get().user_version<5)db.exec("PRAGMA user_version=5");

  const active=db.prepare("SELECT payload FROM exam_attempts WHERE student=? AND finished IS NULL");
  const one=db.prepare("SELECT payload FROM exam_attempts WHERE student=? AND attempt=?");
  const read = row => row ? JSON.parse(row.payload) : null;
  const insert=db.prepare("INSERT INTO exam_attempts VALUES(?,?,?,?,NULL,?)");
  const update=db.prepare("UPDATE exam_attempts SET finished=?,payload=? WHERE student=? AND attempt=? AND finished IS NULL");
  const resultCount=db.prepare("SELECT count(*) AS count FROM exam_attempts WHERE student=? AND finished IS NOT NULL");
  const results=db.prepare(`SELECT attempt,finished,json_extract(payload,'$.set.title') title,
      json_extract(payload,'$.result.correct') correct,json_extract(payload,'$.result.total') total
    FROM exam_attempts WHERE student=? AND finished IS NOT NULL ORDER BY finished DESC,rowid DESC LIMIT 10`);
  const earlier=db.prepare(`SELECT payload FROM exam_attempts WHERE student=? AND set_id=? AND finished IS NOT NULL
    ORDER BY finished DESC,rowid DESC LIMIT 10`);
  const activity=db.prepare(`INSERT INTO learning_records(student,entity,ref,payload,created,updated)
    VALUES(?,'progressLogs',?,?,?,?)`);

  function persist(student,a,time,input,finish) {
    const end=Math.min(time,a.deadline);
    a.spent[a.idx]+=Math.max(0,end-a.changed);
    a.changed=end;
    if(input)Object.assign(a,input);
    a.revision++;
    if(finish){
      const total=a.questions.length;
      const prior=earlier.all(student,a.set.id).map(read);
      const correct=a.questions.filter((q,i)=>q.answer===a.answers[i]).length;
      const repeats=a.questions.map(q=>prior.filter(old=>old.questions.some((x,j)=>
        x.prompt===q.prompt && old.answers[j]!==x.answer)).length);
      const attempted=Object.keys(a.answers).length;
      const xp=attempted===total ? (a.set.tag==="IELTS"?40:30) : 0;
      a.finished=end;
      a.result={correct,total,xp,repeats,expired:end===a.deadline};
      if(attempted){
        const stamp=new Date(end),eventId="exam:"+a.attempt;
        activity.run(student,eventId,JSON.stringify({
          studentId:student,eventId,kind:"exam",source:"member-practice",status:"completed",
          resourceId:a.set.id,date:dayOf(stamp),completedAt:stamp.toISOString(),xp,correct,total,
          minutes:Math.max(0,Math.round((end-a.started)/60000))
        }),stamp.toISOString(),stamp.toISOString());
      }
    }
    ensure(update.run(a.finished,JSON.stringify(a),student,a.attempt).changes===1,409,"Lượt thi đã được lưu ở nơi khác.");
  }

  function handle(student,body){
    const now=clock();
    const show=(a,includeList=false)=>({
      student,now,attempt:a?expose(a):null,
      ...(includeList || a?.finished != null ? {
        catalog:bank.map(summary),history:results.all(student),count:resultCount.get(student).count
      }:{})
    });
    ensure(body===null || record(body));
    if(body!==null)ensure(body.student===student,403,"Tài khoản đang mở đã thay đổi. Hãy tải lại trang.");
    if(body===null || body.action==="start"){
      const current=read(active.get(student));
      if(current && current.deadline<=now)persist(student,current,now,null,true);
      if(body===null || current)return show(current,true);
      const set=bank.find(set=>set.id===body.setId);
      ensure(set,404,"Không tìm thấy đề.");
      const questions=flatten(set);
      const row={attempt:randomUUID(),set:summary(set),questions,idx:0,answers:{},flags:{},
        revision:1,started:now,changed:now,finished:null,deadline:now+60000*set.minutes,spent:questions.map(()=>0)};
      insert.run(row.attempt,student,set.id,now,JSON.stringify(row));
      return show(row);
    }
    ensure(["save","submit","review"].includes(body.action) && typeof body.attempt==="string");
    const current=read(one.get(student,body.attempt));
    ensure(current,404,"Không tìm thấy lượt thi của bạn.");
    if(current.finished!=null)return show(current);
    if(current.deadline<=now){
      // Never accept a changed answer after the fixed deadline.
      persist(student,current,now,null,true);
      return show(current);
    }
    if(body.action==="review")return show(current,true);
    // Only acknowledge a matching draft after a lost reply.
    // A different selection, navigation change or submission must still conflict.
    if(body.action==="save" && body.revision===current.revision-1){
      const draft=snapshot(body,current.questions);
      if(isDeepStrictEqual(draft,snapshot(current,current.questions)))return show(current);
    }
    ensure(body.revision===current.revision,409,"Bài làm vừa thay đổi ở tab khác. Hãy tải bản mới nhất.");
    persist(student,current,now,snapshot(body,current.questions),body.action==="submit");
    return show(current);
  }

  return (student,body=null)=>{
    db.exec("BEGIN IMMEDIATE");
    try{
      const result=handle(student,body);
      db.exec("COMMIT");
      return result;
    }catch(error){
      if(db.isTransaction)db.exec("ROLLBACK");
      throw error;
    }
  };
}

