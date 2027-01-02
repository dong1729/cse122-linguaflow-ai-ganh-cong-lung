import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {learning} from "../backend/learning.js";
import {wallet} from "../backend/wallet.js";
import {rewardEngine} from "../js/domain/reward-engine.js";

function setup(){
  const db=new DatabaseSync(":memory:");
  learning(db);
  let now=new Date("2026-12-07T04:00:00Z");
  const w=wallet(db,()=>now);
  const practice=(kind="listening",extra={})=>{
    db.prepare("INSERT INTO learning_records(student,entity,payload,created,updated) VALUES(1,'progressLogs',?,?,?)")
      .run(JSON.stringify({kind,status:"completed",...extra}),now.toISOString(),now.toISOString());
  };
  const act=(action,key,props)=>w.act(1,{action,key,...props});
  const days=n=>{
    for(let i=0;i<n;i++){
      now=new Date(Date.UTC(2026,11,7+i,4));
      practice();
      act("all");
    }
  };
  return {db,w,act,practice,days,set:v=>now=new Date(v),read:()=>w.snapshot(1)};
}
test("Mốc nghe, ngày thứ năm, hạng và số dư độc lập",()=>{
  const {days,read,act}=setup();
  days(5);
  assert.deepEqual(read().badges.map(b=>b.date),["2026-12-07","2026-12-11"]);
  assert.equal(read().balance,300);
  act("buy","jacket_pilot");
  const result=act("buy","theme_library");
  assert.equal(result.balance,0);
  assert.equal(result.earned,300);
  assert.deepEqual(result.equipped,{body:"jacket_pilot",scene:"theme_library"});
  assert.throws(()=>act("claim","week"));
});
test("Chuyển ngày, tuần theo +07, không nhận bù ngày nghỉ",()=>{
  const {set,practice,read,act}=setup();
  set("2026-12-13T16:59:59Z");practice();
  assert.equal(act("all").balance,40);
  set("2026-12-13T17:00:00Z");
  assert.equal(read().today,"2026-12-14");
  assert.deepEqual(read().activity,Array(7).fill(false));
  practice();
  assert.throws(()=>act("all","",{day:"2026-12-13"}));
  assert.equal(act("all").balance,80);
  set("2026-12-17T17:00:01Z");
  assert.equal(read().days,2);
  assert.throws(()=>act("all"));
});
test("Ví cũ nâng hai lần, phân trang không trùng, cộng dòng khớp số dư",()=>{
  const {db,days,read,w}=setup();
  days(15);
  const page=read();
  db.exec("DROP TABLE reward_state; DROP TABLE reward_requests; DROP INDEX reward_page; PRAGMA user_version=0");
  wallet(db);wallet(db);
  const all=[...page.history,...w.snapshot(1,page.next).history];
  assert.equal(page.history.length,20);
  assert.equal(new Set(all.map(r=>r.id)).size,32);
  assert.equal(read().balance,all.reduce((sum,h)=>sum+h.amount,0));
  assert.equal(all[0].balanceAfter,800);
});
test("Hai yêu cầu cùng phiên bản, mất phản hồi và thay giá",()=>{
  const {act,practice,read}=setup();
  practice();
  const r={expectedRevision:0,requestId:"once"};
  const first=act("all","",r);
  assert.throws(()=>act("all","",{...r,requestId:"other"}));
  assert.equal(act("all","",r).replayed,true);
  assert.throws(()=>act("buy","coast",r));
  const buy={expectedPrice:30,expectedRevision:first.revision,requestId:"scarf"};
  assert.throws(()=>act("buy","scarf_sunrise",{...buy,expectedPrice:1}));
  act("buy","scarf_sunrise",buy);
  assert.throws(()=>act("buy","coast",{expectedRevision:first.revision,expectedPrice:20}));
  assert.throws(()=>act("buy","coast"));
  assert.equal(act("buy","scarf_sunrise",buy).balance,10);
  assert.equal(read().history.length,3);
});
test("Bộ phối chỉ lưu đồ sở hữu và không chuyển giữa hai tài khoản",()=>{
  const {act,read,days,w,db}=setup();
  days(15);
  act("favorite","suit_orbit");
  act("buy","suit_orbit");
  assert.equal(read().favorite,"");
  assert.throws(()=>act("buy","suit_orbit"));
  act("buy","scarf_sunrise");
  assert.equal(read().equipped.body,"");
  act("buy","jacket_pilot");
  act("buy","coat_library");
  assert.equal(read().equipped.body,"coat_library");
  for(let i=0;i<3;i++)act("saveOutfit","",{name:"Set "+i,items:{scene:"theme_library"}});
  assert.throws(()=>act("saveOutfit","",{name:"fourth"}));
  const key=read().outfits[0].id,amount=read().balance;
  act("clear");act("renameOutfit",key,{name:"Lumi"});
  assert.throws(()=>w.act(2,{action:"applyOutfit",key}));
  assert.equal(w.snapshot(2).history.length,0);
  assert.equal(act("applyOutfit",key).equipped.body,"coat_library");
  assert.equal(read().equipped.scene,"");
  act("deleteOutfit",key);
  assert.equal(read().owned.length,4);
  assert.equal(read().balance,amount);
  const sets=read().outfits;
  sets[0].items.body="unavailable";
  db.prepare("UPDATE reward_state SET data=? WHERE student=1").run(JSON.stringify({outfits:sets,favorite:""}));
  assert.throws(()=>act("applyOutfit",sets[0].id));
});
test("Chỉ 5 thẻ riêng và có đánh giá mới đạt nhiệm vụ",()=>{
  const {read,practice}=setup();
  const count=()=>read().missions.find(m=>m.key==="cards").value;
  for(let i=0;i<5;i++)practice("flashcard",{resourceId:1});
  assert.equal(count(),1);
  for(let i=2;i<=5;i++)practice("flashcard",{resourceId:i});
  assert.equal(count(),5);
});

test("Huy hiệu do quản trị thêm ghi ngày đọc xong bài khác nhau thứ hai",()=>{
  const row=(resourceId,created)=>({payload:JSON.stringify({kind:"reading",status:"completed",resourceId}),created});
  const badge={id:"reader",type:"badge",title:"Bạn đọc",rule:{threshold:2}};
  const read=rows=>rewardEngine({history:()=>[],wearing:()=>[],state:()=>null,catalogue:()=>[badge],activity:()=>rows}).snapshot(1).badges.at(-1);
  const rows=[row(1,"2026-12-07T04:00:00Z"),row(1,"2026-12-08T04:00:00Z"),row(2,"2026-12-09T04:00:00Z")];
  assert.equal(read(rows).date,"2026-12-09");
  assert.equal(read(rows).percent,100);
  assert.equal(read(rows.slice(0,2)).date,undefined);
});
