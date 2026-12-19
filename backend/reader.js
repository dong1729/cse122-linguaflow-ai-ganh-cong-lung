import {randomUUID} from "node:crypto";

const reject=(status,message)=>{throw Object.assign(Error(message),{status})};
const conflict=()=>reject(409,"Bài đã thay đổi. Hãy tải lại để xem phiên bản mới.");
function lesson(value){
  const text=(s,n)=>{
    if(typeof s!=="string"||!s.trim()||s.length>n||/[<>\u0000-\u0008]/.test(s))
      reject(400,"Kiểm tra nội dung, độ dài và ký tự đặc biệt.");
    return s.trim();
  };
  if(!value||!["A1","A2","B1","B2","C1","C2"].includes(value.level)||
    !Array.isArray(value.options)||value.options.length!==3||![0,1,2].includes(value.answer))
    reject(400,"Chọn trình độ, ba phương án và một đáp án.");
  const options=value.options.map(v=>text(v,180));
  if(new Set(options.map(o=>o.toLowerCase())).size!==3)reject(400,"Các phương án cần khác nhau.");
  const passage=text(value.passage,4500),evidence=text(value.evidence,500);
  if(!passage.includes(evidence))reject(400,"Trích dẫn cần khớp nguyên văn một phần bài đọc.");
  return {title:text(value.title,120),level:value.level,passage,question:text(value.question,250),
    options,answer:value.answer,evidence,explain:text(value.explain,600),source:text(value.source,200)};
}
export function reader(db){
  db.exec(`CREATE TABLE IF NOT EXISTS reading_editions(
    code TEXT,version INTEGER,payload TEXT,stage TEXT,actor INTEGER,stamp TEXT,PRIMARY KEY(code,version));
    CREATE UNIQUE INDEX IF NOT EXISTS one_live_edition ON reading_editions(code) WHERE stage='live';
    CREATE TABLE IF NOT EXISTS reading_sessions(
      id TEXT PRIMARY KEY,student INTEGER,code TEXT,version INTEGER,pick INTEGER,updated TEXT,UNIQUE(student,code,version));`);
  const run=(s,...p)=>db.prepare(s).run(...p);
  const get=(s,...p)=>db.prepare(s).get(...p);
  const all=(s,...p)=>db.prepare(s).all(...p);
  function list(user){
    if(user.role==="admin")return {editor:true,rows:all(`SELECT e.*,
      (SELECT COUNT(*) FROM reading_sessions s WHERE s.code=e.code AND s.version=e.version AND pick IS NULL) pending
      FROM reading_editions e ORDER BY e.rowid DESC`).map(({payload,...r})=>({...r,lesson:JSON.parse(payload)}))};
    const rows=all(`SELECT e.code,e.version,e.payload,e.stage,s.id,s.pick FROM reading_editions e
      LEFT JOIN reading_sessions s ON e.code=s.code AND e.version=s.version AND s.student=?
      WHERE e.stage='live' OR s.id IS NOT NULL ORDER BY e.rowid DESC`,user.id);
    return {rows:rows.map(({payload,pick,...r})=>{
      const {title,level}=JSON.parse(payload);
      return {...r,title,level,done:pick!==null};
    })};
  }
  function mutate(user,d){
    const {action,code,version}=d,stamp=new Date().toISOString();
    if(typeof code!=="string"||!/^[a-z][a-z0-9_-]{1,50}$/.test(code)||!Number.isSafeInteger(version)||version<0)
      reject(400,"Mã bài gồm 2–51 ký tự thường, số, gạch dưới hoặc gạch ngang, bắt đầu bằng chữ.");
    const row=get("SELECT * FROM reading_editions WHERE code=? AND version=?",code,version);
    if(user.role==="admin"){
      if(action==="draft"){
        const current=get("SELECT MAX(version) v FROM reading_editions WHERE code=?",code);
        if((current.v||0)!==version)conflict();
        run("INSERT INTO reading_editions VALUES(?,?,?,'draft',?,?)",code,version+1,JSON.stringify(lesson(d.lesson)),user.id,stamp);
      }else if(action==="publish"||action==="restore"||action==="hide"){
        const live=get("SELECT version FROM reading_editions WHERE code=? AND stage='live'",code);
        if(!row||row.stage!==({publish:"draft",restore:"past",hide:"live"})[action]||(live?.version||0)!==d.expectedLive)conflict();
        run("UPDATE reading_editions SET stage='past' WHERE code=? AND stage='live'",code);
        if(action!=="hide")run("UPDATE reading_editions SET stage='live' WHERE code=? AND version=?",code,version);
      }else reject(400,"Thao tác không hợp lệ.");
      run("INSERT INTO audit_log(at,actor_id,action,detail) VALUES(?,?,?,?)",stamp,user.id,"reader."+action,JSON.stringify({code,version:action==="draft"?version+1:version}));
      return list(user);
    }
    // Only an existing attempt may continue on a retired edition. Never send the key before grading.
    if(!row||row.stage==="draft")reject(404,"Chưa có bài đọc này.");
    if(action==="start"&&row.stage==="live")
      run("INSERT OR IGNORE INTO reading_sessions VALUES(?,?,?,?,NULL,?)",randomUUID(),user.id,code,version,stamp);
    const s=get("SELECT * FROM reading_sessions WHERE student=? AND code=? AND version=?",user.id,code,version);
    if(!s)conflict();
    if(action==="answer"){
      if(d.id!==s.id||![0,1,2].includes(d.pick))reject(400,"Kiểm tra lại lượt và lựa chọn.");
      if(s.pick===null){
        run("UPDATE reading_sessions SET pick=?,updated=? WHERE id=? AND pick IS NULL",d.pick,stamp,s.id);
        s.pick=d.pick;
      }
    }else if(action!=="start")reject(403,"Học viên chỉ được mở và làm bài.");
    const {answer,evidence,explain,...question}=JSON.parse(row.payload);
    return {id:s.id,code,version,...question,...(s.pick===null?{}:{answer,evidence,explain,pick:s.pick,correct:s.pick===answer})};
  }
  return (user,d)=>{
    if(!["admin","student"].includes(user?.role))reject(403,"Hãy đăng nhập bằng tài khoản phù hợp.");
    if(!d)return list(user);
    db.exec("BEGIN IMMEDIATE");
    try{const value=mutate(user,d);db.exec("COMMIT");return value;}
    catch(err){db.exec("ROLLBACK");throw err}
  };
}
