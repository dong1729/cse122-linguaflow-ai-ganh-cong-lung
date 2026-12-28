// Independent of DOM and storage. Only scores and item numbers are persisted.
import {course} from "./ipa-course.js";
import {reviewState,compareWords} from "./pronunciation-lab.js";

export const sections=[
  ["Nguyên âm ngắn",1,7],["Nguyên âm dài",8,12],["Nguyên âm đôi",13,20],
  ["Phụ âm khó",21,33],["Âm cuối từ",34,44],["Trọng âm",0,0],["Ngữ điệu và nối âm",0,0]
].map(([title,first,last],i)=>({title,index:i+1,units:course.filter(u=>u.id>=first&&u.id<=last)}));
export const trialIds=[3,21,1];
export const logId=id=>-92000-id;
export const sampleList=unit=>[...unit.words,...unit.lines];
export const dayOffset=(day,n)=>new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10);
export const average=values=>values.length?Math.round(values.reduce((a,b)=>a+b,0)/values.length):null;
const inRange=(value,min,max)=>Number.isInteger(value)&&value>=min&&value<=max;
const readingMark=m=>inRange(m?.score,0,100)&&(
  ["typed","whisper"].includes(m.method) ||
  m.method==="self"&&[40,100].includes(m.score) ||
  m.method==="skip"&&m.score===0
);
const targetsFor=targets=>Array.isArray(targets)&&targets.length===4&&
  Array.from(targets).every(v=>inRange(v,0,1));
const choicesFor=choices=>Array.isArray(choices)&&choices.length<=4&&
  Array.from(choices).every(v=>inRange(v,-1,1));
const marksFor=(marks,valid)=>Array.isArray(marks)&&marks.length===11&&Array.from(marks).every(valid);
const overall=(listening,words,sentences)=>Math.round(listening*5+words*.4+sentences*.4);
const passes=(listening,sentences,score)=>listening>=3&&sentences>=70&&score>=80;

export function newAttempt(id,random=Math.random){
  return {id,step:1,part:"listen",index:0,position:0,choices:[],marks:Array(11).fill(null),
    targets:Array.from({length:4},()=>Number(random()>=.5))};
}
export function validDraft(x){
  return !!x && course.some(l=>l.id===x.id) && [1,2].includes(x.step) && ["listen","read"].includes(x.part) &&
    inRange(x.index,0,10) && inRange(x.position,0,3) && targetsFor(x.targets) && choicesFor(x.choices) &&
    marksFor(x.marks,m=>m===null||readingMark(m)) &&
    (x.part!=="read"||heard(x)>=3 && x.choices.length===4);
}
export const heard=a=>a.choices.filter((v,i)=>v===a.targets[i]).length;

export function measureText(reference,input){
  const r=compareWords(reference,input);
  return {...r,score:Math.round(100*r.hits/(r.total+r.extra.length))};
}
export function resultOf(a){
  const listening=heard(a);
  const scores=a.marks.map(m=>m?.score??0);
  const words=average(scores.slice(0,8));
  const sentences=average(scores.slice(8));
  const score=overall(listening,words,sentences);
  const weak=scores.flatMap((v,i)=>v<70?[i]:[]);
  const complete=a.choices.length===4&&a.marks.every(Boolean);
  const pass=complete&&passes(listening,sentences,score);
  const self=a.marks.filter(m=>m?.method==="self").length;
  const typed=a.marks.filter(m=>m?.method==="typed").length;
  const recognized=a.marks.filter(m=>m?.method==="whisper").length;
  return {score,pass,listening,words,sentences,weak,complete,self,typed,recognized};
}

// The reading methods report practice scores. Only the aggregate is kept by the shared API.
export function gradeIpaAttempt(attempt){
  if(!attempt || !targetsFor(attempt.targets) || !choicesFor(attempt.choices) ||
    attempt.choices.length!==4 || !marksFor(attempt.marks,readingMark))return null;
  return resultOf(attempt);
}
function datedResult(log,today){
  if(log?.kind!=="pronunciation"||!course.some(unit=>logId(unit.id)===log.resourceId))return null;
  const {date,ipa}=log;
  if(typeof date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(date)||date>today)return null;
  const time=Date.parse(date);
  if(!Number.isFinite(time)||new Date(time).toISOString().slice(0,10)!==date)return null;
  if(ipa?.complete!==true||!inRange(ipa.score,0,100)||!inRange(ipa.listening,0,4)||
    !inRange(ipa.words,0,100)||!inRange(ipa.sentences,0,100)||!Array.isArray(ipa.weak)||ipa.weak.length>11||
    !Array.from(ipa.weak).every(index=>inRange(index,0,10)))return null;
  const score=overall(ipa.listening,ipa.words,ipa.sentences);
  if(ipa.score!==score)return null;
  const pass=passes(ipa.listening,ipa.sentences,score);
  return {...log,practiceAgain:!pass,ipa:{...ipa,pass,weak:[...new Set(ipa.weak)]}};
}

export function courseStats(logs,today){
  const records=Array.isArray(logs)?logs.map(log=>datedResult(log,today)).filter(Boolean):[];
  const month=dayOffset(today,-29);
  const stats=course.map(unit=>{
    const attempts=records.filter(l=>l.resourceId===logId(unit.id));
    const passed=attempts.some(l=>l.ipa.pass);
    const mistakes=attempts.filter(l=>l.date>=month)
      .reduce((sum,l)=>sum+l.ipa.weak.length+4-l.ipa.listening,0);
    return {unit,passed,mistakes,...reviewState(attempts,logId(unit.id),today)};
  });
  const week=Array.from({length:7},(_,i)=>{
    const date=dayOffset(today,i-6);
    return {date,value:average(records.filter(r=>r.date===date).map(l=>l.ipa.score))};
  });
  return {stats,passed:stats.filter(s=>s.passed).length,avg:average(records.map(l=>l.ipa.score)),week,
    errors:stats.filter(s=>s.mistakes).sort((a,b)=>b.mistakes-a.mistakes).slice(0,4),
    due:stats.filter(s=>s.due).sort((a,b)=>a.next.localeCompare(b.next))};
}
