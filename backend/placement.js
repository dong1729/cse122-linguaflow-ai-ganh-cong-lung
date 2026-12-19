import {placementBank} from "../js/domain/placement-bank.js";
import {begin,choose,display,finish} from "../js/domain/placement-demo.js";

export function placement(db){
  db.exec(`CREATE TABLE IF NOT EXISTS placement_attempts (
    id TEXT PRIMARY KEY,guest TEXT UNIQUE NOT NULL,created INTEGER NOT NULL,updated INTEGER NOT NULL,
    data TEXT NOT NULL,submitted INTEGER)`);
  const load=guest=>JSON.parse(db.prepare("SELECT data FROM placement_attempts WHERE guest=?").get(guest)?.data||"null");
  const result=(guest,id)=>{
    const a=load(guest);
    return a?.id===id?a?.result:null;
  };
  function handle(guest,action,data={}){
    db.exec("BEGIN IMMEDIATE");
    try{
      let a=load(guest);
      if(action==="start"&&!a){
        a=begin(placementBank);
        db.prepare("INSERT INTO placement_attempts VALUES(?,?,?,?,?,NULL)").run(a.id,guest,a.created,a.created,JSON.stringify(a));
      }else if(action==="choose"||action==="submit"){
        if(!a||data.id!==a.id)throw Object.assign(Error("Không tìm thấy lượt thi."),{status:404});
        if(!a.result){
          if(action==="choose")choose(a,data,placementBank);
          else finish(a);
          db.prepare("UPDATE placement_attempts SET updated=?,data=?,submitted=? WHERE id=?").run(Date.now(),JSON.stringify(a),a.result?Date.now():null,a.id);
        }else if(action==="choose")throw Object.assign(Error("Bài đã nộp."),{status:409});
      }
      db.exec("COMMIT");
      return a?display(a):null;
    }catch(e){db.exec("ROLLBACK");throw e}
  }
  return {handle,result};
}
