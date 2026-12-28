import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { sharedStore } from "../backend/shared.js";

// Kho SQLite tạm, tách khỏi local-data thật. Mật khẩu ngẫu nhiên, không dùng mật khẩu thật.
const account = (store, name, role) =>
  store.create({ name, email: `${name.toLowerCase()}@example.test`, password: randomBytes(12).toString("hex") }, role);
const essay = (who) => `${who} writes a short paragraph about campus life and study habits.`;

test("preferences survive reopen, reject stale changes and stay private", async () => {
  const dir=await mkdtemp(join(tmpdir(),"lf-prefs-"));
  let store=sharedStore(dir);
  try {
    const a=await account(store,"Owner","student"),b=await account(store,"Second","student");
    const pref=store.preferences;
    const patch={alias:"Phương Anh",minutes:30,theme:"dark",interests:["food"]};
    assert.deepEqual(pref.save(a.id,{rev:0,patch}),{rev:1,...patch});
    assert.throws(()=>pref.save(a.id,{rev:0,patch:{minutes:20}}),{status:409});
    for(const bad of [{minutes:0},{coins:200},{alias:"<b>"},{interests:[]},{theme:"purple"}])
      assert.throws(()=>pref.save(a.id,{rev:1,patch:bad}),{status:400});
    assert.deepEqual(pref.read(b.id),{rev:0});
    store.close();
    store=sharedStore(dir);
    assert.deepEqual(store.preferences.read(a.id),{rev:1,...patch});
    assert.deepEqual(store.preferences.save(a.id,{rev:1,patch:{minutes:10}}),{...patch,rev:2,minutes:10});
  } finally {
    store.close();
    await rm(dir,{recursive:true,force:true});
  }
});

test("assignment opening, grade zero, revision conflict and feedback history",async()=>{
  const dir=await mkdtemp(join(tmpdir(),"lf-grade-"));
  const store=sharedStore(dir);
  try {
    const t=await account(store,"Instructor","teacher"),a=await account(store,"Reader","student");
    const c=store.courses;
    const write=(user,entity,values)=>c.write(user,[{entity,values}]);
    const assignment={title:"Essay 2",type:"writing",studentIds:[a.id,a.id],
      opensAt:new Date(Date.now()+3600000).toISOString(),dueAt:new Date(Date.now()+86400000).toISOString()};
    write(t,"assignments",assignment);
    const first=c.snapshot(t).assignments.find(x=>x.title===assignment.title);
    assert.deepEqual(first.studentIds,[a.id]);
    const submit=text=>write(a,"submissions",{assignmentId:first.id,text});
    assert.throws(()=>submit(essay("Student")));
    write(t,"assignments",{...first,opensAt:new Date(Date.now()-60000).toISOString()});
    assert.throws(()=>submit("a".repeat(29)+"  "));
    assert.throws(()=>submit("a".repeat(10001)));
    submit(essay("Student"));
    const {id,revision}=c.snapshot(t).submissions[0];
    const grade=(score,expectedRevision)=>write(t,"submissions",{id,expectedRevision,score,feedback:"Check the second example.",reason:"Cập nhật theo tiêu chí."});
    grade(0,revision);
    assert.equal(c.snapshot(a).submissions[0].score,0);
    assert.throws(()=>grade(8,revision),{status:409});
    assert.throws(()=>write(t,"submissions",{id,expectedRevision:revision+1,score:8,feedback:"Update published grade."}),/lý do/);
    grade(8,revision+1);
    grade(8,revision+2);
    assert.deepEqual(c.snapshot(a).submissions[0].gradeHistory.map(g=>g.score),[0,8]);
    assert.throws(()=>write(a,"drafts",{assignmentId:first.id,text:essay("Student")}));
  } finally {
    store.close();
    await rm(dir,{recursive:true,force:true});
  }
});

import {DatabaseSync} from "node:sqlite";
import {copyFile} from "node:fs/promises";
import {checkResponse,coach} from "../backend/coach.js";
import {correction} from "../js/services/coach.js";
import {changedTime} from "../js/learning/bridge.js";
import {classMistakes} from "../js/domain/reteach.js";

test("coach: consent, roles, evidence, exact edit boundaries and route allowlist",async()=>{
  const text="Yes, I am agree.";
  const r=correction(text);
  const checked=checkResponse("writing",{text},r);
  assert.equal(text.slice(checked.start,checked.end),"I am agree");
  assert.equal(checked.replacement,"I agree");
  for(const source of [text+text,"No"])assert.throws(()=>checkResponse("writing",{text:source},r));
  const author={question:"Which word?",options:["Yes","No","Maybe","Never"],answer:0,evidence:"Yes",explain:"Xem câu đầu."};
  assert.equal(checkResponse("author",{text},author).answer,0);
  for(const patch of [{options:["A","a","b","c"]},{answer:4},{evidence:"outside"}])
    assert.throws(()=>checkResponse("author",{text},{...author,...patch}));
  assert.throws(()=>checkResponse("chat",{text},{reply:"<script>",hint:"Try again."}));
  assert.throws(()=>checkResponse("next",{ids:["quiz"]},{id:"admin",reason:"x"}));
  await assert.rejects(coach({role:"student"},{task:"writing",text}),{status:422});
  await assert.rejects(coach({role:"student"},{task:"author",text,accepted:true}),{status:403});
});

test("instead: require a different meeting time and target expression",()=>{
  for(const good of ["Could we meet at 6 pm instead?","Can we move it to five instead?"])assert(changedTime(good));
  for(const bad of ["instead","Could we meet at four instead?","Could we meet at 4 pm instead?","meet at 53 instead","Meet at six."])assert(!changedTime(bad));
});

test("teacher only receives common errors, counts learners once, excludes another class",()=>{
  const q={question:"Which?",options:["x","y"],answer:0};
  const db={users:[1,2,3].map(id=>({id,role:"student",status:"active"})),assignments:[{teacherId:5,status:"active",studentIds:[1,2]}],
    quizzes:[{ownerId:5,status:"active",id:99,questions:[q]}],quizResults:[1,1,3].map(studentId=>({studentId,quizId:99,answers:[1]}))};
  assert.deepEqual(classMistakes(db,5),[]);
  db.quizResults.push({studentId:2,quizId:99,answers:[1]});
  assert.deepEqual(classMistakes(db,5),[{quizId:99,index:0,count:2}]);
  assert.deepEqual(classMistakes(db,6),[]);
  db.quizResults.push({studentId:1,quizId:99,answers:[0]});
  assert.deepEqual(classMistakes(db,5),[]);
});

test("SQLite v2 backup, v3 upgrade twice, rollback on a copy",async()=>{
 const dir=await mkdtemp(join(tmpdir(),"lf-restore-"));
 const file=join(dir,"shared.sqlite"),backup=file+".v2";
 let s=sharedStore(dir);
 try{
   const a=await account(s,"Sandbox","student");
   const course=s.courses.snapshot(a).quizzes[0];
   s.courses.write(a,[{entity:"quizResults",values:{studentId:a.id,quizId:course.id,answers:course.questions.map(q=>q.answer),attemptId:"one"}}]);
   const balance=s.wallet.snapshot(a.id).balance;
   s.close();s=null;
   const old=new DatabaseSync(file);
   old.exec("DROP TABLE learner_preferences; PRAGMA user_version=2");
   old.close();
   await copyFile(file,backup);
   for(let i=0;i<2;i++){
     s=sharedStore(dir);
     assert.equal(s.courses.snapshot(a).quizResults[0].score,10);
     assert.equal(s.wallet.snapshot(a.id).balance,balance);
     assert.equal(s.preferences.read(a.id).rev,i);
     if(!i)s.preferences.save(a.id,{rev:0,patch:{theme:"dark"}});
     s.close();s=null;
   }
   await copyFile(backup,file);
   const restored=new DatabaseSync(file);
   try{
     assert.equal(restored.prepare("PRAGMA user_version").get().user_version,2);
     assert.equal(restored.prepare("SELECT count(*) n FROM accounts").get().n,1);
     assert.equal(restored.prepare("SELECT count(*) n FROM learning_records WHERE entity='quizResults'").get().n,1);
   }finally{restored.close()}
 }finally{s?.close();await rm(dir,{recursive:true,force:true})}
});

import {agenda,makeWeek,dayKey,monday,move,quiet} from "../js/domain/week.js";
test("Vietnam week budgets, midnight, assignments, reminders and moves are independent of class due dates",()=>{
  assert.equal(dayKey("2026-12-31T17:05Z"),"2027-01-01");
  assert.equal(monday("2027-01-03"),"2026-12-28");
  assert.equal(monday("2027-01-04"),"2027-01-04");
  assert.ok(quiet("06:59","22:00","07:00"));assert.ok(!quiet("07:00","22:00","07:00"));
  const today="2026-12-30",facts=agenda({
    assignments:[{id:1,studentIds:[8],status:"active",dueAt:"2026-12-30T05:00Z",title:"Room"}, {id:2,studentIds:[40],status:"active",dueAt:"2026-12-30T05:00Z"}],
    cardReviews:[{studentId:8,cardId:1,nextReviewAt:"2026-12-29"},{studentId:8,cardId:1,nextReviewAt:"2026-12-30"}],
    progressLogs:[{studentId:8,date:today,status:"completed",kind:"flashcard"}]
  },8,Date.parse("2026-12-30T01:00Z"));
  for(const budget of [10,20,30,45,60]){
    const days=makeWeek({today,budget,facts});
    assert.ok(days.every(d=>d.minutes===budget));assert.equal(days[2].reviews,1);
    assert.equal(days[2].deadlines.length,1);
    assert.throws(()=>move(days,days[2].slots[0].id,days[3].iso,today,{}));
  }
  const days=makeWeek({today,budget:20,facts});
  assert.equal(days[2].slots[1].done,true);
  assert.throws(()=>move(days,days[2].slots[1].id,days[4].iso,today,{}));
  const moved=makeWeek({today,budget:20,facts,moves:move(days,days[2].slots.at(-1).id,days[3].iso,today,{})});
  assert.equal(moved[2].minutes,15);assert.equal(moved[3].minutes,25);
  assert.equal(moved[2].completed.length,1);assert.equal(moved[3].completed.length,0);
});
test("admin taxonomy is revisioned and preserves references and private material",async()=>{
 const dir=await mkdtemp(join(tmpdir(),"lf-admin-"));
 const s=sharedStore(dir);
 try{
   const a=await account(s,"Taxonomy","admin"),t=await account(s,"Lecture","teacher");
   const c=s.courses,edit=(u,entity,values)=>c.write(u,[{entity,values}]);
   const old=c.snapshot(a).topics[0],row=c.snapshot(a).config[0];
   assert.throws(()=>edit(t,"config",{id:row.id,description:"Nope"}),{status:403});
   assert.throws(()=>edit(a,"config",{id:row.id,status:"archived"}),{status:400});
   edit(a,"topics",{id:old.id,name:"Từ   vựng",expectedRevision:0});
   assert.throws(()=>edit(a,"topics",{id:old.id,name:"Lost",expectedRevision:0}),{status:409});
   assert.throws(()=>edit(a,"topics",{name:"  từ   VỰNG  ",level:"B1"}),{status:409});
   const references=()=>c.snapshot(a).vocabSets.filter(v=>v.topicId===old.id).length;
   const before=references();
   edit(t,"topics",{name:"Private topic",level:"A2"});
   edit(a,"topics",{id:old.id,status:"archived"});
   assert.equal(references(),before);
   assert.ok(!c.publicCatalog().topics.some(r=>r.id===old.id));
   edit(a,"topics",{id:old.id,status:"active"});
   assert.equal(c.publicCatalog().topics.find(r=>r.id===old.id).name,"Từ vựng");
   assert.doesNotMatch(JSON.stringify(c.publicCatalog()),/Private topic|ownerId|teacherId|email|answers|questions/);
 } finally {s.close();await rm(dir,{recursive:true,force:true})}
});

