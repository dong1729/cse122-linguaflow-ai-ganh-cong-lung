import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {learning} from "../backend/learning.js";
import {exams} from "../backend/exams.js";
import {examSets} from "../js/domain/exam-bank.js";
function setup(t) {
  const db=new DatabaseSync(":memory:");
  t.after(()=>db.close());
  learning(db);
  const bank=structuredClone(examSets);
  let now=Date.UTC(2026,11,14,17,0,0);
  const advance=ms=>{now+=ms};
  const service=exams(db,{bank,clock:()=>now});
  function api(data=null,id=1){return service(id,data&&{student:id,...data});}
  function start(){return api({action:"start",setId:"ielts-ac"}).attempt}
  return {db,advance,api,start,bank};
}
const payload=(a,changes={})=>({action:"save",attempt:a.attempt,revision:a.revision,answers:a.answers,flags:a.flags,idx:a.idx,...changes});

test("L12 keeps fixed deadline and original questions when catalog or client clock changes",t=>{
  const {api,advance,start,bank}=setup(t);
  const initial=api();
  assert.equal(initial.catalog.length,3);
  assert.equal(initial.catalog[0].parts[0].count,2);
  const a=start();
  assert.equal(start().attempt,a.attempt);
  assert.equal(a.deadline-a.started,15*60000);
  assert.ok(a.questions.every(q=>!Object.hasOwn(q,"answer")&&!Object.hasOwn(q,"explain")));
  advance(13000);
  const b=api(payload(a,{answers:{0:0},flags:{0:true},idx:1,deadline:1234,questions:[]})).attempt;
  const old=bank[0].parts[0].questions[0].explain;
  Object.assign(bank[0].parts[0].questions[0],{answer:2,prompt:"different",explain:"changed"});
  advance(15*60000-25000);
  const r=api();
  assert.equal(r.attempt.deadline-r.now,12000);
  assert.deepEqual(r.attempt,b);
  assert.equal(r.attempt.spent[0],13000);
  advance(12000);
  const result=api(payload(b,{action:"submit",answers:{0:3,1:3}}));
  assert.equal(result.attempt.result.correct,1);
  assert.equal(result.attempt.result.xp,0);
  assert.equal(result.attempt.questions[0].explain,old);
  assert.equal(result.attempt.result.expired,true);
  assert.equal(result.attempt.spent.reduce((a,b)=>a+b,0),900000);
  assert.equal(result.count,1);
  assert.deepEqual(api(payload(b,{action:"submit"})),result);
  assert.deepEqual(api({action:"review",attempt:b.attempt}),result);
  assert.equal(api().attempt,null);
});

test("L12 protects ownership and stale saves, validates question indexes and options",t=>{
  const {api,start}=setup(t);
  const a=start();
  assert.equal(api(null,2).attempt,null);
  assert.throws(()=>api(payload(a),2),{status:404});
  assert.throws(()=>api({...payload(a),student:2}),{status:403});
  for(const patch of [{answers:{1:-1}},{answers:{6:0}},{answers:{0:4}},{flags:{"01":true}},{idx:6},{idx:2.5},{flags:{0:1}}])
    assert.throws(()=>api(payload(a,patch)),{status:400});
  const next=api(payload(a,{answers:{0:1}}));
  assert.throws(()=>api(payload(a,{action:"submit",answers:{0:2}})),{status:409});
  assert.deepEqual(api().attempt,next.attempt);
});

test("L12 grades once across tabs, records earned XP atomically and counts prior errors",t=>{
  const {api,db,start,advance}=setup(t);
  const a=start();
  advance(42000);
  const submission=payload(a,{action:"submit",answers:{0:2,1:0,2:0,3:1,4:0,5:1}});
  const first=api(submission);
  assert.equal(first.attempt.result.xp,40);
  assert.deepEqual(api(submission),first);
  const row=db.prepare("SELECT payload FROM learning_records WHERE entity='progressLogs'").all();
  assert.equal(row.length,1);
  assert.equal(JSON.parse(row[0].payload).xp,40);
  const b=start();
  advance(25*60000);
  const expired=api();
  assert.equal(expired.attempt.attempt,b.attempt);
  assert.equal(expired.count,2);
  assert.equal(expired.attempt.result.xp,0);
  assert.equal(expired.attempt.result.repeats[0],1);
  assert.equal(db.prepare("SELECT count(*) n FROM learning_records").get().n,1);
});


test("Exam accepts a last save before the deadline, freezes at the exact boundary and ignores later edits",t=>{
 const {api,start,advance}=setup(t);
 const a=start();
 assert.ok(a.questions.every(q=>!("answer" in q)&&!("explain" in q)));
 advance(a.deadline-a.started-1);
 const saved=api(payload(a,{answers:{0:1}})).attempt;
 assert.equal(saved.finished,null);
 advance(1);
 const closed=api(payload(saved,{action:"submit",answers:{0:2}})).attempt;
 assert.equal(closed.finished,a.deadline);
 assert.equal(closed.answers[0],1);
 assert.equal(closed.result.expired,true);
 advance(1);
 assert.deepEqual(api(payload(saved,{action:"submit",answers:{0:3}})).attempt,closed);
});

test("Lost autosave receipt can be retried without advancing revision or accepting a stale edit",t=>{
  const {api,start,advance}=setup(t);
  const attempt=start();
  const save=payload(attempt,{idx:1,answers:{0:2},flags:{0:true}});
  const first=api(save).attempt;
  advance(3000);
  assert.deepEqual(api(save).attempt,first);
  for(const change of [{idx:2},{answers:{0:0}},{flags:{}},{action:"submit"}])
    assert.throws(()=>api({...save,...change}),{status:409});
  assert.throws(()=>api(save,2),{status:404});
  assert.deepEqual(api().attempt,first);
});
