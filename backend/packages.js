import {createHash} from "node:crypto";
import {validate} from "../js/domain/packages.js";
import {goods} from "../js/domain/reward-engine.js";
const fail=(status,message)=>{throw Object.assign(Error(message),{status})};
const checksum=pack=>createHash("sha256").update(JSON.stringify(pack)).digest("hex");
export function packages(db,now=Date.now){
  db.exec(`CREATE TABLE IF NOT EXISTS store_packages(
    code TEXT,version INTEGER,checksum TEXT,pack TEXT,actor INTEGER,stamp TEXT,active INTEGER,
    PRIMARY KEY(code,version));
    CREATE TABLE IF NOT EXISTS store_schedule(code TEXT PRIMARY KEY,version INTEGER,checksum TEXT,pack TEXT,actor INTEGER,due INTEGER);`);
  const history=()=>db.prepare("SELECT * FROM store_packages ORDER BY rowid DESC").all().map(r=>({...r,pack:JSON.parse(r.pack)}));
  const scheduled=()=>db.prepare("SELECT *,0 active,1 scheduled FROM store_schedule ORDER BY due").all().map(r=>({...r,stamp:new Date(r.due).toISOString(),pack:JSON.parse(r.pack)}));
  // Can run inside the wallet transaction. Due releases become visible on the first read.
  function release(){
    if(!db.prepare("SELECT 1 FROM store_schedule WHERE due<=?").get(now()))return;
    db.exec("SAVEPOINT open_store");
    try{
      for(const row of db.prepare("SELECT * FROM store_schedule WHERE due<=?").all(now())){
        db.prepare("UPDATE store_packages SET active=0 WHERE code=?").run(row.code);
        const stamp=new Date(now()).toISOString();
        db.prepare("INSERT INTO store_packages VALUES(?,?,?,?,?,?,1)").run(row.code,row.version,row.checksum,row.pack,row.actor,stamp);
        db.prepare("DELETE FROM store_schedule WHERE code=?").run(row.code);
        db.prepare("INSERT INTO audit_log(at,actor_id,action,detail) VALUES(?,?,?,?)").run(stamp,row.actor,"package.open",JSON.stringify({code:row.code,version:row.version}));
      }
      db.exec("RELEASE open_store");
    }catch(e){db.exec("ROLLBACK TO open_store; RELEASE open_store");throw e}
  }
  const catalogue=owned=>{
    release();
    const found=new Map();
    for(const r of history().sort((a,b)=>b.active-a.active)){
      for(const item of r.pack.items){
        if(found.has(item.id)||(!r.active&&!owned.includes(item.id)))continue;
        found.set(item.id,{...item,retired:!r.active,desc:"Bộ sưu tập Lumi · v"+r.version,icon:"star",tone:"sky"});
      }
    }
    return [...found.values()];
  };
  function manage(user,action,data){
    if(user?.role!=="admin")fail(403,"Chỉ quản trị viên được sử dụng xưởng.");
    release();
    if(action==="list")return [...scheduled(),...history()];
    const pack=validate(data?.pack),hash=checksum(pack);
    const {packageId:code,version}=pack;
    db.exec("BEGIN IMMEDIATE");
    try{
      const later=scheduled(),slot=later.find(r=>r.code===code);
      const entries=[...history(),...later],previous=entries.find(r=>r.code===code&&r.version===version);
      if(previous&&previous.checksum!==hash)fail(409,"Mã phiên bản đã dùng cho nội dung khác.");
      if(action!=="rollback"&&!previous&&entries.some(r=>r.code===code&&r.version>=version))fail(409,"Cần tăng số phiên bản.");
      for(const item of pack.items){
        if(goods.some(g=>g.id===item.id)||entries.some(r=>r.pack.items.some(old=>old.id===item.id&&(r.code!==code||old.type!==item.type||old.slot!==item.slot))))
          fail(409,"Mã đã được dùng cho vật phẩm khác · "+item.id);
      }
      if(action==="schedule"||action==="cancel"){
        if(hash!==data.checksum)fail(409,"Xem trước lại gói này.");
        if(action==="cancel"){
          if(slot?.checksum!==hash)fail(409,"Lịch đã thay đổi.");
          db.prepare("DELETE FROM store_schedule WHERE code=?").run(code);
        }else{
          if(slot||previous)fail(409,"Hãy hủy lịch cũ hoặc chọn phiên bản mới.");
          if(!Number.isSafeInteger(data.due)||data.due<=now()||data.due>now()+366*86400000)fail(400,"Chọn giờ mở bán trong vòng một năm tới.");
          db.prepare("INSERT INTO store_schedule VALUES(?,?,?,?,?,?)").run(code,version,hash,JSON.stringify(pack),user.id,data.due);
        }
        db.prepare("INSERT INTO audit_log(at,actor_id,action,detail) VALUES(?,?,?,?)").run(new Date(now()).toISOString(),user.id,"package."+action,JSON.stringify({code,version,hash,due:data.due}));
      }else if(["publish","rollback"].includes(action)){
        if(slot&&action==="publish")fail(409,"Gói đã hẹn mở bán. Hãy hủy lịch trước khi xuất bản.");
        if(hash!==data.checksum)fail(409,"Nội dung đã thay đổi. Xem trước lại.");
        if(action==="rollback"&&!previous?.active)fail(409,"Chỉ hoàn tác bản đang mở.");
        if(action==="publish"&&previous&&!previous.active)fail(409,"Cần tạo phiên bản mới.");
        if(!previous||action==="rollback"){
          db.prepare("UPDATE store_packages SET active=0 WHERE code=?").run(code);
          const stamp=new Date().toISOString();
          if(action==="publish"){
            db.prepare("INSERT INTO store_packages VALUES(?,?,?,?,?,?,1)").run(code,version,hash,JSON.stringify(pack),user.id,stamp);
          }else{
            db.prepare("UPDATE store_packages SET active=1 WHERE code=? AND version=(SELECT MAX(version) FROM store_packages WHERE code=? AND version<?)").run(code,code,version);
          }
          db.prepare("INSERT INTO audit_log(at,actor_id,action,detail) VALUES(?,?,?,?)").run(stamp,user.id,"package."+action,JSON.stringify({code,version,hash}));
        }
      }else if(!["validate","preview"].includes(action))fail(404,"Không tìm thấy chức năng.");
      db.exec("COMMIT");
      return {checksum:hash,packageId:code,version};
    }catch(e){db.exec("ROLLBACK");throw e}
  }
  return {manage,catalogue};
}
