// Only personal preferences. Scores, identity and wallet never come from the member shell.
const clean = (value, max) => typeof value==="string" && value.trim().length<=max && !/[<>\u0000-\u001f]/.test(value);
const reject=(status,message)=>{throw Object.assign(Error(message),{status})};
export function preferences(db){
  db.exec(`CREATE TABLE IF NOT EXISTS learner_preferences (
    student INTEGER PRIMARY KEY REFERENCES accounts(id), rev INTEGER NOT NULL,
    data TEXT NOT NULL, updated TEXT NOT NULL)`);
  if(db.prepare("PRAGMA user_version").get().user_version<3)db.exec("PRAGMA user_version=3");
  function read(student){
    const row=db.prepare("SELECT rev,data FROM learner_preferences WHERE student=?").get(student);
    return row?{rev:row.rev,...JSON.parse(row.data)}:{rev:0};
  }
  function save(student,input){
    const {rev,patch,owner}=input||{};
    if(owner!==undefined&&owner!==student)reject(403,"Phiên đăng nhập đã đổi. Mở lại đúng tài khoản để đồng bộ.");
    if(!Number.isSafeInteger(rev)||!patch||typeof patch!=="object"||Array.isArray(patch)||!Object.keys(patch).length)reject(400,"Thiếu phiên bản cài đặt.");
    const old=read(student);
    if(rev!==old.rev)reject(409,"Cài đặt đã đổi ở thiết bị khác. Tải lại trước khi chỉnh tiếp.");
    const {rev:_,...result}=old;
    for(const [k,v] of Object.entries(patch)){
      const ok=k==="minutes"?[10,20,30,45,60].includes(v):
        k==="accent"?["US","GB"].includes(v):
        k==="rate"?[.75,.9,1,1.1,1.25].includes(v):
        k==="theme"?["light","dark","system"].includes(v):
        k==="alias"?clean(v,48)&&v.trim():
        k==="interests"?Array.isArray(v)&&v.length>=1&&v.length<=4&&v.every(i=>/^[\w-]{1,32}$/.test(i)):
        ["goal","style"].includes(k)&&clean(v,40)&&/^[\w-]+$/.test(v);
      if(!ok)reject(400,"Tùy chọn không hợp lệ.");
      result[k]=v;
    }
    const change=db.prepare(`INSERT INTO learner_preferences(student,rev,data,updated) VALUES(?,?,?,?)
      ON CONFLICT(student) DO UPDATE SET rev=excluded.rev,data=excluded.data,updated=excluded.updated
      WHERE learner_preferences.rev=?`).run(student,rev+1,JSON.stringify(result),new Date().toISOString(),rev);
    if(!change.changes)reject(409,"Cài đặt đã đổi. Vui lòng tải lại.");
    return read(student);
  }
  return {read,save};
}
