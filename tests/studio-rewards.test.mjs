import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { sharedStore } from "../backend/shared.js";
import { createStudio, captionCache } from "../backend/studio.js";
import { buildLesson, readCaptions, normalizeCues, toSrt } from "../js/domain/studio.js";
import { gradeVideo } from "../js/domain/video.js";
import { checkSuggestion } from "../backend/studio-ai.js";

const srt="1\n00:00:00,000 --> 00:00:03,000\nThe library opens at nine.\n\n2\n00:00:04,200 --> 00:00:07,500\nWe study chemistry every Friday.";
const transcript=readCaptions(srt,8);
const temporary=async f=>{
  const dir=await mkdtemp(join(tmpdir(),"lf-video-spec-"));
  const store=sharedStore(dir);
  try {await f(store,dir);}
  finally {store.close();await rm(dir,{recursive:true,force:true});}
};
const student={id:100001,role:"student"};
const other={id:100002,role:"student"};
const practice=(owner,kind="listening",eventId="same-event")=>({entity:"progressLogs",values:{studentId:owner.id,
  kind,eventId,date:"2026-12-12",minutes:1,status:"completed"}});
test("SRT and rolling WebVTT produce ordered cues without duplicated speech",()=>{
  assert.equal(transcript[1].start,4.2);
  const vtt="WEBVTT\n\n00:00.000 --> 00:02.000\n<i>We like</i>\n\n00:01.200 --> 00:03.000\nWe like reading.";
  const rows=readCaptions(vtt,4);
  assert.equal(rows.map(s=>s.text).join(" "),"We like reading.");
  assert.equal(rows.at(-1).end,3);
});
test("Reject malformed timelines, huge cues and unspoken content",()=>{
  assert.throws(()=>readCaptions(srt,3));
  assert.throws(()=>normalizeCues([...transcript,...transcript],9));
  assert.throws(()=>normalizeCues([{start:0,end:1,text:"x".repeat(610)}],10));
  assert.throws(()=>buildLesson([{start:0,end:3,text:"[Music]"}],5));
  assert.throws(()=>readCaptions("00:61.000 --> 00:64.000\nHello",70));
});
test("Generated exercises can be completed with transcript evidence",()=>{
  const lesson=buildLesson(transcript,8);
  assert.equal(lesson.questions.length,2);
  assert.deepEqual(lesson.questions.map(q=>q.type),["gap","mcq"]);
  assert.equal(lesson.analysis.count,10);
  const answers=Object.fromEntries(lesson.questions.map(q=>[q.id,q.answer]));
  assert.equal(gradeVideo(lesson,answers).correct,2);
  assert.equal(new Set(lesson.questions[1].options).size,4);
});
test("AI review flags weekday discrepancies and blocks invalid answer keys",()=>{
  const data={translations:["Thứ Năm"],question:"What day?",options:["Monday","Friday","Saturday","Tuesday"],answer:1,line:0};
  assert.deepEqual(checkSuggestion(data,["Friday"]).warnings,[0]);
  assert.throws(()=>checkSuggestion({...data,answer:7},["Friday"]));
  assert.throws(()=>checkSuggestion({...data,translations:[]},["Friday"]));
});
test("Private video lessons require confirmation, enforce ownership and allow removal",()=>temporary(async(_,dir)=>{
  const handler=createStudio(dir,{json:(_,status,data)=>data,body:req=>req.data});
  const call=(user,method,path="",data)=>handler({method,data},{},new URL("http://localhost/api/studio"+path),user.id);
  try {
    const args={title:"At school",url:"https://youtu.be/f2FlKi3GNvQ",segments:transcript,duration:8};
    await assert.rejects(call(student,"POST","",{...args,url:"http://invalid.test/"}),{status:400});
    const {lesson}=await call(student,"POST","",args);
    assert.equal((await call(student,"GET")).lessons.length,1);
    assert.equal((await call(other,"GET")).lessons.length,0);
    await assert.rejects(call(other,"DELETE","/"+lesson.id),{status:404});
    await call(student,"DELETE","/"+lesson.id);
    assert.deepEqual((await call(student,"GET")).lessons,[]);
  } finally {handler.close();}
}));
test("Quiz scores are calculated by server. Private words and drafts stay in the student account",()=>temporary(({courses:c})=>{
  const quiz=c.snapshot(student).quizzes[0];
  c.write(student,[{entity:"quizResults",values:{quizId:quiz.id,studentId:student.id,answers:quiz.questions.map(q=>q.answer),score:0}},
    {entity:"personalWords",values:{word:"campus",studentId:student.id}},
    {entity:"writingPractices",values:{promptId:"test",studentId:student.id,draftText:"Private practice"}}]);
  assert.equal(c.snapshot(student).quizResults[0].score,10);
  assert.deepEqual(c.snapshot(other).personalWords,[]);
  assert.deepEqual(c.snapshot({id:2,role:"admin"}).writingPractices,[]);
  assert.equal(c.snapshot(student).submissions.length,0);
  assert.throws(()=>c.write(student,[practice(other)]),{status:403});
}));
test("Wallet refuses duplicate rewards, fabricated prices, insufficient balance and wrong owner",()=>temporary(({wallet:w,courses:c})=>{
  const {id}=student;
  assert.throws(()=>w.act(id,{action:"all"}));
  c.write(student,[practice(student),practice(student)]);
  assert.equal(c.snapshot(student).progressLogs.length,1);
  assert.equal(w.act(id,{action:"all",coins:10000}).balance,40);
  assert.throws(()=>w.act(id,{action:"claim",key:"listen"}));
  assert.throws(()=>w.act(id,{action:"buy",key:"aurora",price:0}));
  const next=w.act(id,{action:"buy",key:"coast",price:0});
  assert.equal(next.balance,20);
  assert.equal(next.equipped.scene,"coast");
  assert.equal(w.snapshot(other.id).balance,0);
  assert.throws(()=>w.act(other.id,{action:"toggle",key:"coast"}));
  assert.equal(w.act(id,{action:"toggle",key:"coast"}).equipped.scene,"");
  assert.throws(()=>w.act(id,{action:"buy",key:"coast"}));
}));
test("A failed operation rolls back all activity in its batch",()=>temporary(({courses:c})=>{
  assert.throws(()=>c.write(student,[practice(student),practice(other)]));
  assert.equal(c.snapshot(student).progressLogs.length,0);
}));

test("Corrected timestamps and vocabulary survive an SRT export and import",()=>{
  const text=toSrt(transcript,8);
  assert.match(text,/00:00:04,200/);
  assert.deepEqual(readCaptions(text,8),transcript);
});

test("Studio analyzes SRT on the server without saving a lesson, aligns only overlapping translations",()=>temporary(async(_,dir)=>{
 const handler=createStudio(dir,{json:(_,s,v)=>v,body:r=>r.data});
 const call=(method,path,data)=>handler({method,data},{},new URL("http://localhost/api/studio"+path),student.id);
 try{
   const subtitles="1\n00:00:00,000 --> 00:00:03,000\nLet's meet after class.\n\n2\n00:00:05,100 --> 00:00:07,500\nBring the library books.";
   const vietnamese="WEBVTT\n\n00:05.000 --> 00:07.000\nMang sách thư viện nhé.";
   const lesson=await call("POST","/analyze",{subtitles,vietnamese,duration:9});
   assert.equal(lesson.segments.length,2);
   assert.equal(lesson.segments[0].translation,"");
   assert.equal(lesson.segments[1].translation,"Mang sách thư viện nhé.");
   assert.equal(lesson.alignment.matched,1);assert.ok(lesson.questions.length);
   assert.equal((await call("GET","")).lessons.length,0);
   await assert.rejects(call("POST","/analyze",{subtitles,vietnamese:"WEBVTT\n\n00:08.000 --> 00:09.000\nKhông khớp",duration:9}),{status:422});
 }finally{handler.close()}
}));

test("Caption previews share an in-flight request only within the same account and expire after five minutes",async()=>{
  let time=1000, calls=0;
  const previews=captionCache(()=>time);
  const fetchPreview=async()=>++calls;
  const read=(user=student.id,id="f2FlKi3GNvQ")=>previews.get(user,id,fetchPreview);
  assert.deepEqual(await Promise.all([read(),read()]),[1,1]);
  assert.equal(await read(other.id),2);
  assert.equal(await read(student.id,"KLf25wR7bNQ"),3);
  time+=299999;
  assert.equal(await read(),1);
  time++;
  assert.equal(await read(),4);
  const fail=()=>Promise.reject(Error("timeout"));
  await assert.rejects(previews.get(other.id,"KLf25wR7bNQ",fail),/timeout/);
  assert.equal(await read(other.id,"KLf25wR7bNQ"),5);
  previews.clear();
  assert.equal(await read(),6);
});

test("Existing video lessons show Vietnamese for matching BBC cues, preserving manual translations and unrelated text",()=>temporary(async(_,dir)=>{
  const service=createStudio(dir,{json:(_,s,v)=>v,body:r=>r.data});
  const call=(method,path,data)=>service({method,data},{},new URL("http://localhost/api/studio"+path),student.id);
  const segments=[
    {start:0,end:1,text:"Hi Phil."},
    {start:1,end:2,text:"Hi Becca.",translation:"Xin chào bạn Becca."},
    {start:2,end:3,text:"Different text here."},
    {start:3,end:6,text:"or explaining why is called ghosting."}
  ];
  try{
    await call("POST","",{title:"English",duration:6,url:"https://youtu.be/f2FlKi3GNvQ",segments});
    const rows=(await call("GET","")).lessons[0].segments;
    assert.equal(rows[0].translation,"Chào Phil.");
    assert.equal(rows[1].translation,segments[1].translation);
    assert.equal(rows[2].translation,"");
    assert.match(rows[3].translation,/giải thích lý do/);
    const other=await call("POST","",{title:"Another",duration:6,url:"https://youtu.be/M7lc1UVf-VE",segments});
    assert.equal(other.lesson.segments[0].translation,"");
  }finally{service.close()}
}));

test("Offline translation bounds requests and handles a missing engine without losing English captions",()=>temporary(async(_,dir)=>{
  const handler=createStudio(dir,{json:(_,s,v)=>v,body:r=>r.data});
  const translate=lines=>handler({method:"POST",data:{lines}},{},new URL("http://localhost/api/studio/vietnamese"),student.id);
  try{
    for(const lines of [[],[null],[" "],["x".repeat(601)],Array(41).fill("one"),Array(12).fill("x".repeat(501))])
      await assert.rejects(translate(lines),{status:422});
    if(!process.env.LF_VI_TOOLS&&!process.env.LF_VIDEO_TOOLS)
      await assert.rejects(translate(["My friend."]),{status:503});
  }finally{handler.close()}
}));
