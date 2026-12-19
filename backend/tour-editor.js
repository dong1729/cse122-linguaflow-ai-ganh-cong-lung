import {sourceTour} from "../js/domain/tour-content.js";

const fail=(status,message)=>{throw Object.assign(Error(message),{status})};
function normalize(page,content){
  const original=sourceTour(page);
  const {steps,trigger}=content||{};
  if(!original||!["manual","first"].includes(trigger)||!Array.isArray(steps)||steps.length!==original.steps.length)
    fail(400,"Hãy giữ đủ các bước trên trang và chọn cách hiển thị.");
  const targets=new Set();
  const text=(v,max)=>{
    if(typeof v!=="string"||!v.trim()||v.length>max||/[<>\u0000-\u0008]/.test(v))
      fail(400,"Kiểm tra độ dài và ký tự trong tiêu đề hoặc hướng dẫn.");
    return v.trim();
  };
  return {trigger,steps:steps.map(s=>{
    if(!Number.isInteger(s?.target)||!original.steps[s.target]||targets.has(s.target))
      fail(400,"Mỗi vị trí hướng dẫn chỉ được dùng một lần.");
    targets.add(s.target);
    return {target:s.target,title:text(s.title,80),body:text(s.body,320)};
  })};
}
export function tourEditor(db){
  // Immutable history. Publishing or restoring appends a version, preserving prior progress.
  db.exec(`CREATE TABLE IF NOT EXISTS tour_editions(page TEXT,version INTEGER,content TEXT,actor INTEGER,stamp TEXT,PRIMARY KEY(page,version));
    CREATE TABLE IF NOT EXISTS tour_work(page TEXT PRIMARY KEY,rev INTEGER,draft TEXT);`);
  const latest=db.prepare("SELECT * FROM tour_editions WHERE page=? ORDER BY version DESC LIMIT 1");
  const current=db.prepare("SELECT * FROM tour_work WHERE page=?");
  const all=db.prepare("SELECT * FROM tour_editions WHERE page=? ORDER BY version DESC");
  const published=()=>Object.fromEntries(db.prepare(`SELECT e.* FROM tour_editions e JOIN
    (SELECT page,MAX(version) v FROM tour_editions GROUP BY page) t ON e.page=t.page AND e.version=t.v`)
    .all().map(r=>[r.page,{...JSON.parse(r.content),version:r.version}]));
  function manage(user,page,data){
    if(user?.role!=="admin")fail(403,"Chỉ quản trị viên được sửa hướng dẫn.");
    const original=sourceTour(page);
    if(!original)fail(400,"Trang hướng dẫn không tồn tại.");
    if(data){
      db.exec("BEGIN IMMEDIATE");
      try{
        const {action,rev}=data;
        const work=current.get(page);
        if(rev!==(work?.rev||0))fail(409,"Hướng dẫn đã thay đổi. Hãy giữ nội dung và tải lại trang.");
        let draft=null;
        if(action==="save")draft=JSON.stringify(normalize(page,data.content));
        else if(action==="publish"||action==="restore"){
          const version=(latest.get(page)?.version||1)+1;
          const source=action==="publish"?JSON.parse(work?.draft||"null"):data.version===1?original:
            JSON.parse(db.prepare("SELECT content FROM tour_editions WHERE page=? AND version=?").get(page,data.version??-1)?.content||"null");
          if(!source)fail(400,"Cần lưu nháp hoặc chọn phiên bản có thật.");
          db.prepare("INSERT INTO tour_editions VALUES(?,?,?,?,?)")
            .run(page,version,JSON.stringify(normalize(page,source)),user.id,new Date().toISOString());
        }else if(action!=="discard")fail(400,"Thao tác không hợp lệ.");
        db.prepare("INSERT OR REPLACE INTO tour_work VALUES(?,?,?)").run(page,rev+1,draft);
        db.prepare("INSERT INTO audit_log(at,actor_id,action,detail) VALUES(?,?,?,?)")
          .run(new Date().toISOString(),user.id,"tour."+action,JSON.stringify({page,rev:rev+1,source:data.version??null}));
        db.exec("COMMIT");
      }catch(e){db.exec("ROLLBACK");throw e}
    }
    const work=current.get(page);
    return {page,rev:work?.rev||0,draft:JSON.parse(work?.draft||"null"),
      history:[...all.all(page).map(({version,content,actor,stamp})=>({version,actor,stamp,...JSON.parse(content)})),original]};
  }
  return {manage,published};
}
