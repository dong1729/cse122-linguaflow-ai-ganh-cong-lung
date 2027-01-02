import {AsyncLocalStorage} from "node:async_hooks";
import {dayKey,shift} from "../js/domain/week.js";
import {observe} from "./ai-provider.js";

// One row per attempt at a provider. Never store prompts, answers, names or email here.
// "perUser" is the daily limit of one account. The "all" row caps the whole class.
export const features={
  tutor:["Hội thoại với Lumi",40],
  grading:["Chấm theo tiêu chí",60],
  draft:["Nhận xét bản nháp",10],
  authoring:["Soạn bộ câu hỏi",15],
  practice:["Luyện lỗi sai",10],
  hints:["Gợi ý nhanh",30],
  studio:["Dịch bài video",10],
  voice:["Nhận dạng giọng nói",20],
  trial:["AI học thử",100]
};
const wholeClass=400, keepDays=90;
export const taskFeature=task=>({review:"grading",draft:"draft",author:"authoring",chat:"tutor"})[task]||"hints";
const fail=(status,message)=>{throw Object.assign(Error(message),{status})};
const store=new AsyncLocalStorage();
observe(call=>store.getStore()?.(call));

export function aiUsage(db,now=Date.now){
  db.exec(`CREATE TABLE IF NOT EXISTS ai_usage(id INTEGER PRIMARY KEY, at INTEGER NOT NULL, day TEXT NOT NULL,
      user_id INTEGER, feature TEXT NOT NULL, attempt INTEGER NOT NULL, vendor TEXT NOT NULL, model TEXT NOT NULL,
      outcome TEXT NOT NULL, ms INTEGER NOT NULL, input_tokens INTEGER, output_tokens INTEGER);
    CREATE INDEX IF NOT EXISTS ai_usage_day ON ai_usage(day,feature,user_id);
    CREATE TABLE IF NOT EXISTS ai_rules(feature TEXT PRIMARY KEY, enabled INTEGER NOT NULL, daily INTEGER NOT NULL,
      updated_at INTEGER NOT NULL, updated_by INTEGER);`);
  const read=db.prepare("SELECT enabled,daily FROM ai_rules WHERE feature=?");
  const write=db.prepare(`INSERT INTO ai_usage(at,day,user_id,feature,attempt,vendor,model,outcome,ms,input_tokens,output_tokens)
    VALUES(?,?,?,?,?,?,?,?,?,?,?)`);
  const mine=db.prepare("SELECT COUNT(*) n FROM ai_usage WHERE day=? AND feature=? AND user_id IS ? AND attempt=1");
  const everyone=db.prepare("SELECT COUNT(*) n FROM ai_usage WHERE day=?");
  const waiting=new Map();
  let pruned="";
  const rule=feature=>{
    const row=read.get(feature);
    return {enabled:row?!!row.enabled:true,daily:row?.daily??(feature==="all"?wholeClass:features[feature][1])};
  };
  const id=user=>Number.isSafeInteger(user?.id)?user.id:null;
  const key=(user,feature)=>feature+":"+id(user);
  function allowance(user,feature){
    const today=dayKey(now()),own=rule(feature),all=rule("all");
    const pending=[...waiting.values()].reduce((a,b)=>a+b,0);
    const used=mine.get(today,feature,id(user)).n+(waiting.get(key(user,feature))||0);
    const left=Math.max(0,Math.min(own.daily-used,all.daily-everyone.get(today).n-pending));
    return {enabled:own.enabled&&all.enabled,used,daily:own.daily,left};
  }
  // Check the switch and the limits, run one request, then log each attempt it made.
  async function run(user,feature,work){
    if(!Object.hasOwn(features,feature))fail(400,"Tính năng AI không hợp lệ.");
    const {enabled,used,daily,left}=allowance(user,feature);
    if(!enabled)fail(403,"Quản trị viên đang tắt tính năng AI này. Bạn vẫn dùng được công cụ trên máy.");
    if(!left)fail(429,used>=daily?"Bạn đã dùng hết "+daily+" lượt AI hôm nay của mục này. Lượt mới có vào ngày mai."
      :"Lớp đã dùng hết lượt AI hôm nay. Bạn vẫn dùng được công cụ trên máy.");
    const today=dayKey(now()),slot=key(user,feature);
    waiting.set(slot,(waiting.get(slot)||0)+1);
    let attempt=0;
    try{
      return await store.run(call=>{
        const count=n=>Number.isSafeInteger(n)&&n>=0?n:null;
        write.run(now(),today,id(user),feature,++attempt,call.vendor,call.model,call.outcome,Math.round(call.ms),count(call.input),count(call.output));
      },work);
    }finally{
      const rest=waiting.get(slot)-1;
      if(rest)waiting.set(slot,rest);else waiting.delete(slot);
      if(pruned!==today){
        db.prepare("DELETE FROM ai_usage WHERE day<?").run(shift(today,-keepDays));
        pruned=today;
      }
    }
  }
  function report(days=7){
    if(![1,7,30].includes(days))fail(400,"Chọn 1, 7 hoặc 30 ngày.");
    const today=dayKey(now()),from=shift(today,1-days);
    const good="SUM(CASE WHEN outcome='ok' THEN 1 ELSE 0 END)";
    const sums=`COUNT(*) calls, COALESCE(${good},0) ok, COALESCE(SUM(input_tokens),0) input, COALESCE(SUM(output_tokens),0) output,
      CAST(AVG(CASE WHEN outcome='ok' THEN ms END) AS INTEGER) ms`;
    const range="FROM ai_usage WHERE day BETWEEN ? AND ?";
    const daily=new Map(db.prepare(`SELECT day,${sums} ${range} GROUP BY day`).all(from,today).map(r=>[r.day,r]));
    return {days,from,today,
      total:{...db.prepare(`SELECT ${sums}, COUNT(DISTINCT user_id) people ${range}`).get(from,today)},
      daily:Array.from({length:days},(_,i)=>{const day=shift(from,i),r=daily.get(day);return {day,calls:r?.calls||0,ok:r?.ok||0}}),
      vendors:db.prepare(`SELECT vendor,model,${sums} ${range} GROUP BY vendor,model ORDER BY calls DESC`).all(from,today),
      errors:db.prepare(`SELECT vendor,outcome,COUNT(*) n,MAX(at) last ${range} AND outcome<>'ok' GROUP BY vendor,outcome ORDER BY n DESC`).all(from,today),
      features:(()=>{
        const rows=new Map(db.prepare(`SELECT feature,${sums} ${range} GROUP BY feature`).all(from,today).map(r=>[r.feature,r]));
        return Object.entries(features).map(([name,[label,initial]])=>({feature:name,label,initial,...rule(name),
          calls:rows.get(name)?.calls||0,ok:rows.get(name)?.ok||0}));
      })(),
      all:{...rule("all"),initial:wholeClass,used:everyone.get(today).n}};
  }
  function save(actor,input,audit){
    const rows=input?.rules;
    if(!Array.isArray(rows)||!rows.length||rows.length>20||new Set(rows.map(r=>r?.feature)).size!==rows.length)fail(400,"Danh sách thiết lập không hợp lệ.");
    for(const r of rows){
      if(r?.feature!=="all"&&!Object.hasOwn(features,r?.feature)||typeof r.enabled!=="boolean"||
        !Number.isInteger(r.daily)||r.daily<0||r.daily>(r.feature==="all"?20000:1000))fail(400,"Giới hạn cần là số nguyên từ 0 đến 1.000 (toàn lớp đến 20.000).");
    }
    db.exec("BEGIN IMMEDIATE");
    try{
      for(const r of rows){
        const old=rule(r.feature);
        if(old.enabled===r.enabled&&old.daily===r.daily)continue;
        db.prepare(`INSERT INTO ai_rules VALUES(?,?,?,?,?) ON CONFLICT(feature) DO UPDATE SET
          enabled=excluded.enabled,daily=excluded.daily,updated_at=excluded.updated_at,updated_by=excluded.updated_by`)
          .run(r.feature,r.enabled?1:0,r.daily,now(),actor.id);
        audit?.(actor.id,"ai.rule",null,{feature:r.feature,enabled:r.enabled,daily:r.daily});
      }
      db.exec("COMMIT");
    }catch(e){db.exec("ROLLBACK");throw e}
  }
  return {run,allowance,report,save};
}
