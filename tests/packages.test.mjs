import {test} from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {packages} from "../backend/packages.js";
import {example,validate,templates} from "../js/domain/packages.js";
import {wallet} from "../backend/wallet.js";
test("Gói Lumi chỉ nhận cấu trúc đã hỗ trợ, không cho tài nguyên lạ và phụ thuộc vòng",()=>{
  assert.equal(validate({...example,items:Object.values(templates)}).items.length,7);
  for(const patch of [{price:-1},{price:"5"},{slot:"neck"},{assetId:"missing"},{title:"<a>test</a>"},{style:"x"}]){
    const pack=structuredClone(example);Object.assign(pack.items[1],patch);
    assert.throws(()=>validate(pack),/items\[1\]/);
  }
  assert.throws(()=>validate({...example,items:[templates.bundle]}));
});
test("Xuất bản, kiểm phiên bản và checksum, mua một lần, hoàn tác giữ quyền mặc",()=>{
  const db=new DatabaseSync(":memory:");
  db.exec("CREATE TABLE audit_log(at,actor_id,action,detail);CREATE TABLE learning_records(id INTEGER PRIMARY KEY,student,entity,payload,created)");
  const store=packages(db),service=wallet(db,undefined,store.catalogue);
  const run=(a,pack,checksum)=>store.manage({id:1,role:"admin"},a,{pack,checksum});
  assert.throws(()=>store.manage({role:"teacher"},"list"));
  const {checksum}=run("preview",example);
  assert.throws(()=>run("publish",example,"wrong"));
  for(let i=0;i<2;i++)run("publish",example,checksum);
  assert.equal(run("list").length,1);
  db.prepare("INSERT INTO reward_log(student,ref,label,amount,stamp) VALUES(1,'test','test',200,?)").run(new Date().toISOString());
  const input={action:"buy",key:"lumi_cloud_cape",expectedPrice:120,expectedRevision:0,requestId:"test-03"};
  service.act(1,input);assert.equal(service.act(1,input).balance,80);
  run("rollback",example,checksum);
  assert.equal(service.snapshot(1).equipped.body,input.key);
  assert.ok(!service.snapshot(2).goods.some(g=>g.id===input.key));
  assert.equal(service.act(1,{action:"unequip",key:input.key}).balance,80);
  assert.equal(service.act(1,{action:"equip",key:input.key}).equipped.body,input.key);
  db.close();
});
test("Lịch bán giữ bản đang mở, hủy được và phát hành đúng một lần",()=>{
 const db=new DatabaseSync(":memory:");db.exec("CREATE TABLE audit_log(at,actor_id,action,detail)");
 let time=10000;
 const store=packages(db,()=>time);
 const run=(a,d)=>store.manage({id:2,role:"admin"},a,d);
 const {checksum}=run("preview",{pack:example}),d={pack:example,checksum,due:20000};
 run("schedule",d);
 assert.equal(store.catalogue([]).length,0);
 assert.throws(()=>run("publish",d));
 run("cancel",d);assert.deepEqual(run("list"),[]);
 run("schedule",d);time=20000;
 assert.equal(store.catalogue([]).length,example.items.length);
 assert.equal(run("list").length,1);
 assert.equal(run("list")[0].active,1);
 assert.throws(()=>run("cancel",d));
 db.close();
});
