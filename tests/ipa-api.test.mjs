import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { sharedStore } from "../backend/shared.js";
import { logId } from "../js/domain/ipa-path.js";
import { dayOf } from "../backend/wallet.js";

test("Coursework API validates IPA attempts and stores one aggregate per event",async t=>{
  const dir=await mkdtemp(join(tmpdir(),"lf-ipa-"));
  const store=sharedStore(dir);
  t.after(async()=>{store.close();await rm(dir,{recursive:true,force:true});});
  const account=name=>store.create({name,email:name+"@example.test",password:randomBytes(18).toString("hex")});
  const learner=await account("Learner");
  const other=await account("Other");
  const api=store.courses;
  const op=values=>({entity:"progressLogs",values});
  const save=values=>api.write(learner,[op(values)]);
  const logs=()=>api.snapshot(learner).progressLogs;
  const ipa={targets:[0,1,0,1],choices:[0,1,0,-1],
    marks:Array.from({length:11},()=>({score:100,method:"self",transcript:"discard this"}))};
  const uuid=randomUUID();
  const values={studentId:learner.id,kind:"pronunciation",resourceId:logId(44),eventId:"ipa:44:"+uuid,
    ipa:{...ipa,score:0,pass:false},date:"2000-01-01",minutes:70,xp:500,status:"pending",practiceAgain:true,
    transcript:"discard this",audio:"discard this",score:0};
  for(const wrong of [
    {resourceId:logId(45)}, {resourceId:String(logId(44))}, {kind:"listening"},
    {eventId:"ipa:43:"+uuid}, {eventId:"ipa:44:"+uuid.replace(/^(.{14})4/,"$1a")},
    {eventId:"ipa:44:invalid"}, {eventId:undefined}, {eventId:values.eventId+"\n"},
    {ipa:undefined,eventId:"different"}, {ipa:{score:100,pass:true,complete:true}},
    {ipa:{...ipa,choices:[0,1,0]}}, {ipa:{...ipa,marks:ipa.marks.slice(1)}}
  ]) assert.throws(()=>save({...values,...wrong}),{status:400});
  assert.throws(()=>api.write(other,[op(values)]),{status:403});
  assert.deepEqual(logs(),[]);

  const general={studentId:learner.id,kind:"pronunciation",resourceId:3,
    eventId:"word-ipa:2026-12-18:3",date:"2026-12-18",minutes:1,status:"completed"};
  assert.throws(()=>api.write(learner,[op(general),op({...values,ipa:null})]),{status:400});
  assert.deepEqual(logs(),[],"an invalid attempt rolls back its transaction");

  save(values);
  const [saved]=logs();
  assert.equal(saved.date,dayOf(new Date(saved.createdAt)));
  assert.equal(saved.status,"completed");
  assert.equal(saved.practiceAgain,false);
  assert.equal(saved.minutes,0);
  assert.deepEqual(saved.ipa,{score:95,pass:true,listening:3,words:100,sentences:100,weak:[],
    complete:true,self:11,typed:0,recognized:0});
  for(const key of ["score","xp","transcript","audio"])assert.ok(!(key in saved));
  assert.ok(!JSON.stringify(saved).includes("discard this"));

  save({...values,eventId:values.eventId.toUpperCase(),ipa:{...ipa,choices:[0,1,1,-1]}});
  assert.deepEqual(logs(),[saved],"replay keeps the original score and activity");
  assert.deepEqual(api.snapshot(other).progressLogs,[]);
  save({...values,eventId:"ipa:44:"+randomUUID(),ipa:{...ipa,choices:[0,1,1,-1]}});
  assert.equal(logs().at(-1).ipa.score,90);
  assert.equal(logs().at(-1).ipa.pass,false);
  assert.equal(logs().at(-1).practiceAgain,true);
  save(general);
  assert.equal(logs().at(-1).minutes,1);
  assert.equal(logs().at(-1).ipa,undefined);
});
