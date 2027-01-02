import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {admissionStats} from "../backend/admission-stats.js";

test("Phễu bám theo ngày bắt đầu ở Việt Nam, không lộ mã khách và không đếm trùng",t=>{
  const db=new DatabaseSync(":memory:");
  t.after(()=>db.close());
  db.exec(`CREATE TABLE placement_attempts(id,guest,created,submitted);
    CREATE TABLE applications(id,attempt,guest,state,class_id);
    CREATE TABLE enrollment(account,application,class_id);
    CREATE TABLE learning_records(student,entity);
    CREATE TABLE grammar_attempts(student,progress);`);
  const midnight=Date.parse("2026-12-15T00:00:00+07:00");
  const get=(params="")=>admissionStats(db,{role:"admin"},new URLSearchParams(params));
  for(let i=0;i<20;i++){
    db.prepare("INSERT INTO placement_attempts VALUES(?,?,?,?)").run(i,"private-"+i,midnight+i-1,i>=2?midnight+1000:null);
    if(i>=3)db.prepare("INSERT INTO applications VALUES(?,?,?,?,?)").run(i,i,"private-"+i,i>=5?"activated":"approved","B");
    if(i>=4)db.prepare("INSERT INTO enrollment VALUES(?,?,?)").run(i,i,"A");
    if(i>=6)db.prepare("INSERT INTO grammar_attempts VALUES(?,?)").run(i,'{"attempts":[{}]}');
    if(i>=7)db.prepare("INSERT INTO learning_records VALUES(?,?)").run(i,"progressLogs");
  }
  const today=get("from=2026-12-15&until=2026-12-15");
  assert.deepEqual(today.counts,[19,18,17,16,15,14]);
  assert.equal(today.pages,2);assert.equal(today.rows.length,12);
  assert.equal(get("from=2026-12-15&stage=5&page=2").rows.length,2);
  // Hồ sơ đã phân lớp nhưng chưa duyệt vẫn hiện lớp, sau khi duyệt thì theo lớp nhập học.
  const classes=new Map([1,2].flatMap(page=>get("page="+page).rows).map(r=>[r.application,r.classId]));
  assert.equal(classes.get(3),"B");assert.equal(classes.get(4),"A");assert.equal(classes.get(null),null);
  assert.equal(get("until=2026-12-14").counts[0],1);
  assert.doesNotMatch(JSON.stringify(today),/private-/);
  // Hồ sơ hết hạn lưu bị xóa mã khách: số liệu giữ nguyên, chỉ bỏ liên kết mở hồ sơ.
  db.prepare("UPDATE applications SET guest='' WHERE id=19").run();
  const purged=get("from=2026-12-15&until=2026-12-15");
  assert.deepEqual(purged.counts,today.counts);
  assert.equal(purged.rows[0].reached,5);assert.equal(purged.rows[0].application,null);
  assert.throws(()=>get("from=2026-02-30"),{status:400});
  assert.throws(()=>get("from=2026-12-16&until=2026-12-15"),{status:400});
  assert.throws(()=>admissionStats(db,{role:"teacher"},new URLSearchParams()),{status:403});
});
