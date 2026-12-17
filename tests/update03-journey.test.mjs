import {test} from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {journey} from "../backend/journey.js";
import {preferences} from "../backend/preferences.js";
import {learning} from "../backend/learning.js";
import {classPractice,grammarStore} from "../backend/grammar.js";

const student={role:"student",id:1};
function fixture(t){
  const db=new DatabaseSync(":memory:");
  t.after(()=>db.close());
  const records=learning(db),grammar=grammarStore(db);
  db.exec("CREATE TABLE accounts(id INTEGER PRIMARY KEY); INSERT INTO accounts VALUES(1)");
  const prefs=preferences(db);
  const flow=journey(db,{enrollment:id=>id===1?{guest:"mine",classId:"A"}:null},prefs);
  const act=(rev,type,choice=1)=>flow.trial("mine",{group:"grammar",unit:0,action:{lesson:"routine",type,rev,choice}});
  const words=()=>records.snapshot(student,{assignments:[]}).personalWords;
  return {flow,db,grammar,words,act,prefs,writing:()=>records.snapshot(student,{assignments:[]}).writingPractices};
}
test("Transfer the enrolled guest's words and grammar notebook once, and only after choosing to import",t=>{
  const {flow,act,grammar,words}=fixture(t);
  flow.trial("other",{group:"words",unit:2});
  flow.trial("mine",{group:"words",unit:0});
  act(0,"view");act(1,"answer",2);act(2,"answer");
  const before=flow.tours(student);
  assert.equal(before.canImport,true);assert.deepEqual(words(),[]);assert.deepEqual(grammar(student),{});
  assert.throws(()=>flow.tours({role:"student",id:2},{import:"yes"}),{status:400});
  assert.throws(()=>flow.tours({role:"teacher",id:1},{import:"yes"}),{status:403});
  const saved=flow.tours(student,{import:"yes"});
  assert.equal(saved.canImport,false);
  assert.deepEqual(saved.carried.lessons,["routine"]);
  assert.deepEqual(words().map(w=>w.word),["instead"]);
  assert.equal(grammar(student).routine.errors[0].count,1);
  assert.equal(grammar(student).routine.attempts.length,1);
  flow.trial("mine",{group:"words",unit:1});act(3,"answer");
  flow.tours(student,{import:"yes"});
  assert.equal(words().length,1);assert.equal(grammar(student).routine.rev,3);
});
test("Declining import leaves member progress unchanged, including after a repeated request",t=>{
  const {flow,act,grammar,words}=fixture(t);
  act(0,"view");flow.trial("mine",{group:"words",unit:0});
  flow.tours(student,{import:"no"});flow.tours(student,{import:"yes"});
  assert.equal(words().length,0);assert.deepEqual(grammar(student),{});
});
test("An existing definition or a more recent member attempt always wins",t=>{
  const {db,flow,act,grammar,words}=fixture(t);
  db.prepare("INSERT INTO learning_records(student,entity,ref,payload,created,updated) VALUES(1,'personalWords','instead',?,'t','t')")
    .run(JSON.stringify({word:"instead",meaning:"nghĩa riêng"}));
  grammar(student,{type:"view",rev:0,lesson:"routine"});
  act(0,"view");act(1,"answer",2);flow.trial("mine",{group:"words",unit:0});
  const receipt=flow.tours(student,{import:"yes"});
  assert.equal(words()[0].meaning,"nghĩa riêng");assert.deepEqual(receipt.carried.lessons,[]);
  assert.deepEqual(grammar(student).routine.errors,[]);
});
test("Guest exercises reject stale tabs, invalid lessons and skip counting failed transitions",t=>{
  const {flow,act}=fixture(t);
  assert.throws(()=>flow.trial("mine",{group:"grammar",unit:0,action:{lesson:"finished",type:"view",rev:0}}),{status:400});
  assert.equal(flow.trial("mine").features.grammar.used,0);
  act(0,"view");act(1,"answer");
  assert.throws(()=>act(1,"answer"),{status:409});
  assert.equal(flow.trial("mine").features.grammar.used,1);
  assert.equal(flow.trial("mine").data.lab.routine.independent,1);
});
test("Aggregate each learner once, require five attempts per item and check current class grants",t=>{
  const {db,grammar}=fixture(t);
  db.exec(`CREATE TABLE enrollment(account INTEGER PRIMARY KEY,application INTEGER,class_id TEXT);
    CREATE TABLE applications(id INTEGER PRIMARY KEY,state TEXT);
    CREATE TABLE admission_grants(teacher INTEGER,class_id TEXT);
    INSERT INTO admission_grants VALUES(40,'A');`);
  const teacher={role:"teacher",id:40};
  const get=()=>classPractice(db,teacher).groups;
  for(let id=1;id<=11;id++){
    db.prepare("INSERT INTO enrollment VALUES(?,?,?)").run(id,id,id<=5?"A":"B");
    db.prepare("INSERT INTO applications VALUES(?,?)").run(id,id===11?"pending":"activated");
    const user={id};
    const choose=(rev,choice)=>grammar(user,{lesson:"routine",type:"answer",rev,choice});
    choose(0,id<=3?2:1);
    if(id<=3)choose(1,2);
    if(id<=4)choose(id<=3?2:1,1);
    if(id===4)assert.equal(get().length,0);
  }
  assert.deepEqual(get(),[{classId:"A",lesson:"routine",version:1,bands:["high",null,null,null,null,null]}]);
  assert.equal(classPractice(db,{role:"admin",id:100}).groups.length,2);
  assert.throws(()=>classPractice(db,student),{status:403});
  db.exec("DELETE FROM admission_grants");
  assert.equal(get().length,0);
});
test("A trial notebook is optional, revisioned and never awards credits or overwrites member settings",t=>{
  const {flow,prefs,writing}=fixture(t);
  const edit=notebook=>flow.trial("mine",{notebook});
  const first=edit({kind:"preferences",rev:0,minutes:45,accent:"GB",coins:999});
  assert.equal(first.features.planner.used,0);
  assert.throws(()=>edit({kind:"preferences",rev:1,minutes:12,accent:"US"}),{status:400});
  assert.throws(()=>edit({kind:"draft",rev:0,text:"older"}),{status:409});
  assert.throws(()=>edit({kind:"draft",rev:1,text:"a".repeat(601)}),{status:400});
  const saved=edit({kind:"draft",rev:1,text:"Hi Maya!",score:200});
  assert.equal(saved.features.writing.used,0);
  assert.deepEqual(writing(),[]);assert.deepEqual(prefs.read(1),{rev:0});
  prefs.save(1,{rev:0,patch:{minutes:20}});
  const receipt=flow.tours(student,{import:"yes"});
  assert.deepEqual(receipt.carried.preferences,["accent"]);
  assert.deepEqual(prefs.read(1),{rev:2,minutes:20,accent:"GB"});
  assert.equal(writing()[0].draftText,"Hi Maya!");
  assert.equal(writing()[0].score,undefined);
  flow.tours(student,{import:"yes"});
  assert.equal(writing().length,1);assert.equal(prefs.read(1).rev,2);
});
test("Declining notebook transfer preserves the empty account. Reload doesn't reset the focus timer",t=>{
  const {flow,prefs,writing}=fixture(t);
  flow.trial("mine",{notebook:{kind:"draft",rev:0,text:"Do not carry"}});
  flow.trial("mine",{notebook:{kind:"preferences",rev:1,minutes:45,accent:"GB"}});
  const begin=()=>flow.trial("mine",{group:"planner",unit:0});
  const until=begin().data.focusUntil;
  assert.ok(until>Date.now());assert.equal(begin().data.focusUntil,until);
  assert.equal(flow.trial("mine").features.planner.used,1);
  flow.tours(student,{import:"no"});flow.tours(student,{import:"yes"});
  assert.deepEqual(writing(),[]);assert.deepEqual(prefs.read(1),{rev:0});
});
