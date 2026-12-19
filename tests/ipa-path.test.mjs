import test from "node:test";
import assert from "node:assert/strict";
import { course } from "../js/domain/ipa-course.js";
import { courseStats, gradeIpaAttempt, logId, newAttempt, validDraft } from "../js/domain/ipa-path.js";

const marks=(word,sentence)=>Array.from({length:11},(_,index)=>({score:index<8?word:sentence,method:"typed"}));
const attempt=(choices=[0,1,0,1],word=100,sentence=100)=>({
  targets:[0,1,0,1], choices, marks:marks(word,sentence)
});

test("IPA requires four listening answers and eleven valid reading marks",()=>{
  const complete=attempt();
  assert.equal(gradeIpaAttempt(complete).score,100);
  for(const invalid of [
    null,
    {...complete,targets:[0,2,0,1]},
    {...complete,targets:Array(4)},
    {...complete,choices:[0,1,0]},
    {...complete,choices:[0,1,0,"1"]},
    {...complete,choices:[0,1,0,-2]},
    {...complete,marks:complete.marks.slice(1)},
    {...complete,marks:Array(11)},
    ...[null,{score:101,method:"typed"},{score:70.5,method:"typed"},{score:"100",method:"whisper"},
      {score:50,method:"self"},{score:1,method:"skip"},{score:0,method:"other"}]
      .map(mark=>({...complete,marks:[mark,...complete.marks.slice(1)]}))
  ]) assert.equal(gradeIpaAttempt(invalid),null);

  const draft=newAttempt(1,()=>0.2);
  assert.equal(validDraft(draft),true);
  draft.marks[0]=null;
  draft.marks[1]={score:0,method:"skip"};
  assert.equal(validDraft(draft),true);
  draft.marks[2]=undefined;
  assert.equal(validDraft(draft),false);
});

test("IPA checks each pass threshold and counts skips as zero",()=>{
  const close=[0,1,0,-1];
  const exact=gradeIpaAttempt(attempt(close,92,70));
  assert.equal(exact.listening,3);
  assert.equal(exact.sentences,70);
  assert.equal(exact.score,80);
  assert.equal(exact.pass,true);
  assert.equal(gradeIpaAttempt(attempt(close,91,70)).pass,false);
  assert.equal(gradeIpaAttempt(attempt([0,1,0,1],100,69)).pass,false);
  assert.equal(gradeIpaAttempt(attempt([0,1,-1,-1])).pass,false);

  const withSkip=attempt(close);
  withSkip.marks[0]={score:0,method:"skip"};
  withSkip.marks[1]={score:40,method:"self"};
  withSkip.marks[2]={score:100,method:"whisper"};
  const scored=gradeIpaAttempt(withSkip);
  assert.equal(scored.complete,true);
  assert.equal(scored.words,80);
  assert.deepEqual(scored.weak,[0,1]);
  assert.deepEqual([scored.self,scored.recognized,scored.typed],[1,1,8]);
});

test("IPA stats tolerate malformed local records and derive completion statistics",()=>{
  const day="2026-03-02";
  const result=gradeIpaAttempt(attempt());
  const good={kind:"pronunciation",resourceId:logId(3),date:day,ipa:result};
  const failed=gradeIpaAttempt(attempt([0,1,0,-1],100,69));
  const previous={...good,resourceId:logId(44),date:"2026-03-01",
    practiceAgain:false,ipa:{...failed,pass:true,weak:[8,8,9,10]}};
  const stats=courseStats([
    null, {}, good, previous,
    {...good,kind:"listening"}, {...good,resourceId:logId(45)}, {...good,resourceId:String(logId(3))},
    {...good,date:"2026-02-30"}, {...good,date:7}, {...good,date:"2026-03-03"},
    {...good,ipa:{...result,weak:null}}, {...good,ipa:{...result,weak:[11]}},
    {...good,ipa:{...result,listening:"4"}}, {...good,ipa:{...result,score:20}},
    {...good,ipa:{...result,complete:false}}
  ],day);
  assert.equal(course.length,44);
  assert.equal(stats.passed,1);
  assert.equal(stats.avg,Math.round((result.score+failed.score)/2));
  assert.equal(stats.week.at(-1).value,100);
  assert.equal(stats.stats[43].passed,false);
  assert.equal(stats.stats[43].mistakes,4);
  assert.equal(stats.stats[43].next,day);
  assert.equal(courseStats(null,day).avg,null);
});
