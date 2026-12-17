import test from "node:test";
import assert from "node:assert/strict";
import {advance,memory} from "../js/domain/grammar-progress.js";
import {lessons,timeline} from "../js/domain/grammar-scenes.js";
import {record,capabilities} from "../js/domain/trial.js";
test("3 bài cảnh, 81 lựa chọn chủ ngữ, thời điểm và thể câu",()=>{
  for(const l of lessons){
    assert.equal(l.items.length,6);
    for(const t of [0,1,2])for(const who of ["I","Lumi","she"])for(const mode of ["positive","negative","question"]){
      const v=timeline(l.id,t,who,mode);
      assert.ok(v.vi&&v.reason&&v.parts.length>=3);
      assert.match(v.parts.at(-1)[0],mode==="question"?/\?$/:/\.$/);
    }
  }
  assert.equal(timeline("library",1,"I","question",true).parts.map(w=>w[0]).join(" "),"Have I been reading since two o’clock?");
});
test("Sổ lỗi, không đếm lại khi tải lại, đợi hai ngày ôn độc lập và mốc ngày 7",()=>{
  let s;const now=Date.now();
  const save=(type,d={},days=0)=>s=advance(lessons[2],s,{type,rev:s?.rev||0,...d},now+86400000*days);
  save("answer",{choice:2});
  assert.equal(s.errors.length,1);
  for(let i=0;i<6;i++)save("answer",{choice:1});
  assert.equal(s.independent,5);
  save("apply",{text:["I have read three books.","I have been reading."],self:true});
  const perfect={choices:[1,1,1]};
  assert.throws(()=>save("review",perfect));
  save("review",perfect,1);assert.throws(()=>save("review",perfect,1));
  save("review",perfect,3);assert.match(memory(s),/Đang theo dõi/);
  save("review",perfect,7);assert.match(memory(s),/Đã nhớ/);
});
test("Giới hạn độc lập, không lập lại ghi nhận và không mở học liệu ngoài mẫu",()=>{
  const data={};record(data,"quiz",0);record(data,"quiz",0);
  assert.equal(capabilities(data).quiz.remaining,0);assert.equal(capabilities(data).reading.remaining,1);
  assert.throws(()=>record(data,"video",2));assert.throws(()=>record(data,"video",0,{video:{mode:"off"}}));
});

import {course,trialLessons} from "../js/domain/grammar-course.js";
test("Twelve sentence-building units, matching models, progress and reviews",()=>{
  assert.equal(new Set(course.map(l=>l.id)).size,15);
  assert.deepEqual(trialLessons,["routine","library"]);
  for(const lesson of course.filter(l=>l.models)){
    assert.equal(lesson.models.length,2);
    for(const [label,line,vi,why] of lesson.models){
      assert.ok(label&&vi&&why&&line.split("|").length>=3);
    }
    assert.equal(lesson.items.length,6);assert.equal(lesson.reviews.length,5);
    for(const [sentence,answer,trap,why] of [...lesson.items,...lesson.reviews]){
      assert.ok(sentence.includes("___")&&answer&&trap&&why);
      assert.notEqual(answer,trap);
    }
    let s;
    for(let i=0;i<6;i++)s=advance(lesson,s,{type:"answer",choice:1,rev:i});
    s=advance(lesson,s,{type:"apply",rev:6,text:lesson.pairs[0],self:true});
    assert.equal(s.independent,6);
    assert.equal(s.due,s.finished+1);
  }
});
