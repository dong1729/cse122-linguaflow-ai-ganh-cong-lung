import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {course} from "../js/domain/ipa-course.js";
import {sections,trialIds} from "../js/domain/ipa-path.js";
import {boundaries} from "../js/domain/ipa-clips.js";

test("44 IPA lessons have 660 mapped audio segments in the lesson order",()=>{
  assert.equal(sections.length,7);
  assert.deepEqual(sections.flatMap(s=>s.units),course);
  assert.deepEqual(course.map(u=>u.id),Array.from({length:44},(_,i)=>i+1));
  assert.equal(new Set(course.map(u=>u.sound)).size,44);
  assert.equal(new Set(course.map(u=>u.video)).size,44);
  assert.deepEqual(trialIds.map(id=>course[id-1].sound),["ɪ","θ","æ"]);
  for(const u of course){
    assert.match(u.video,/^[\w-]{11}$/);
    assert.equal(u.words.length,8);
    assert.equal(u.lines.length,3);
    assert.equal(u.contrasts.length,4);
    assert.equal(u.indices.length,4);
    for(const [word,ipa] of u.words)assert.ok(ipa.includes(u.sound),word);
    for(const [sentence,vi] of u.lines)assert.ok(sentence&&vi&&vi!==sentence);
    for(const [i,index] of u.indices.entries()){
      assert.ok(Number.isInteger(index)&&u.words[index]);
      assert.notEqual(u.words[index][1],u.contrasts[i][1]);
    }
    const cuts=boundaries[u.id];
    assert.equal(cuts.length,16);
    assert.equal(cuts[0],0);
    assert.ok(cuts.slice(1).every((v,i)=>Number.isFinite(v)&&v>cuts[i]));
    const audio=readFileSync(new URL("../assets/video/trial-ipa/"+u.id+".mp4",import.meta.url));
    assert.equal(audio.toString("ascii",4,8),"ftyp");
    const header=audio.indexOf("mvhd");
    assert.ok(header>0);
    const duration=audio.readUInt32BE(header+20)/audio.readUInt32BE(header+16);
    assert.ok(Math.abs(duration-cuts.at(-1))<.1,"timing for "+u.sound);
  }
});
