import {deckCards} from "./review-hub.js";
const viDay = new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Ho_Chi_Minh"});
const viTime = new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Ho_Chi_Minh",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
export const dayKey = time => viDay.format(new Date(time));
export const clock = time => viTime.format(new Date(time));
export function shift(iso,n) {
  const d=new Date(iso+"T12:00:00Z");
  d.setUTCDate(d.getUTCDate()+n);
  return d.toISOString().slice(0,10);
}
export function monday(iso) {
  return shift(iso,-((new Date(iso+"T12:00:00Z").getUTCDay()+6)%7));
}
export function quiet(time,from,to) {
  if(from===to)return false;
  return from<to?time>=from&&time<to:time>=from||time<to;
}
export function agenda(db,studentId,now=Date.now()) {
  const today=dayKey(now), assignments=[],reviews={},learned={};
  for(const row of db.assignments||[]) {
    if(row.status!=="active" || !row.studentIds?.includes(studentId) || !Number.isFinite(Date.parse(row.dueAt)))continue;
    const submitted=db.submissions?.some(s=>s.studentId===studentId&&s.assignmentId===row.id&&s.status!=="draft");
    assignments.push({id:row.id,title:row.title,date:dayKey(row.dueAt),time:clock(row.dueAt),submitted,
      open:!row.opensAt||Date.parse(row.opensAt)<=now,closed:!submitted&&!row.allowLate&&Date.parse(row.dueAt)<now});
  }
  assignments.sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  const seen=new Set();
  // Thẻ đã lưu trữ hoặc thuộc bộ đã ẩn không ôn được nữa nên không tính vào lịch.
  const live=db.flashcards&&new Set(deckCards(db).map(c=>c.id));
  for (const type of ["cardReviews","personalWords"]) for(const row of db[type]||[]) {
    if(type==="cardReviews"&&live&&!live.has(row.cardId))continue;
    const due=row.nextReviewAt||row.nextReviewDate;
    if(row.studentId!==studentId || !Number.isFinite(Date.parse(due))||row.status==="archived") continue;
    const key=type+":"+(type==="cardReviews"?row.cardId:row.id);
    if(seen.has(key))continue;
    seen.add(key);
    const iso=dayKey(due)<today?today:dayKey(due);
    reviews[iso]=(reviews[iso]||0)+1;
  }
  for(const r of db.progressLogs||[]) {
    if(r.studentId!==studentId||r.status!=="completed")continue;
    const iso=r.date|| (r.createdAt && dayKey(r.createdAt));
    if(iso) (learned[iso]??=[]).push(r.kind);
  }
  return {assignments,reviews,learned};
}

const tasks=[
  {kind:"flash",activity:"flashcard",title:"Ôn từ trong ngữ cảnh",route:"flashcards",mins:5},
  {kind:"listen",activity:"listening",title:"Nghe và kiểm tra ý chính",route:"listen",mins:10},
  {kind:"pron",activity:"pronunciation",title:"Phát âm một cặp âm",route:"pron",mins:5},
  {kind:"read",activity:"reading",title:"Đọc một đoạn theo chủ đề",route:"read",mins:10},
  {kind:"write",activity:"writing-practice",title:"Viết một đoạn ngắn",route:"write",mins:15},
  {kind:"chat",activity:"conversation",title:"Đối thoại theo tình huống",route:"chat",mins:15}
];
export function makeWeek({today,budget=20,week=0,moves={},facts={},evening,resume}) {
  const start=shift(monday(today),7*week);
  const allowance=[10,20,30,45,60].includes(+budget)?+budget:20;
  const days=Array.from({length:7},(_,i)=>{
    const iso=shift(start,i);
    return {iso,date:Number(iso.slice(-2)),label:["T2","T3","T4","T5","T6","T7","CN"][i],today:iso===today,slots:[],
      budget:allowance,reviews:facts.reviews?.[iso]||0,
      deadlines:(facts.assignments||[]).filter(a=>a.date===iso),
      completed:facts.learned?.[iso]||[]};
  });
  for(const [i,day] of days.entries()){
    let spare=allowance;
    const priority=day.deadlines.find(a=>a.open&&!a.closed&&!a.submitted);
    const picks=[...tasks];
    if(i%2 && !day.reviews)[picks[1],picks[3]]=[picks[3],picks[1]];
    if(day.reviews)picks[0]={...tasks[0],title:"Ôn "+day.reviews+" thẻ đến hạn",href:"student-flashcard.html"};
    if(priority)picks.unshift({kind:"lesson",title:"Soạn bài · "+priority.title,href:"student-submission.html?assignment="+priority.id,mins:10,locked:true});
    if(day.today && resume && !priority) picks.splice(day.reviews?1:0,1,{...resume,mins:10,kind:"lesson",locked:true});
    for(const task of picks) {
      if(!spare) break;
      const id=day.iso+"."+task.kind;
      const target=!task.locked && days.find(d=>d.iso===moves[id]) || day;
      const minutes=Math.min(spare,task.mins);
      spare-=minutes;
      target.slots.push({...task,id,minutes,origin:day.iso,moved:target!==day});
    }
  }
  for(const day of days) {
    const remaining=[...day.completed];
    let t=(evening===day.iso?21:20)*60;
    for (const slot of day.slots) {
      const hit=remaining.indexOf(slot.activity);
      slot.done=hit>=0;
      if(slot.done)remaining.splice(hit,1);
      slot.time=String(Math.floor(t/60)%24).padStart(2,"0")+":"+String(t%60).padStart(2,"0");
      t+=slot.minutes;
    }
    day.minutes=day.slots.reduce((sum,s)=>sum+s.minutes,0);
  }
  return days;
}
export function move(days,id,target,today,moves) {
  const from=days.find(day=>day.slots.some(s=>s.id===id));
  const slot=from?.slots.find(s=>s.id===id);
  const to=days.find(d=>d.iso===target);
  if(!slot||slot.locked||slot.done||!to||to===from||to.iso<today||from.iso<today)throw Error("Chỉ dời hoạt động chưa xong sang ngày khác trong tuần, từ hôm nay.");
  if(to.minutes+slot.minutes>120)throw Error("Ngày đã có hơn hai giờ học. Chọn ngày khác.");
  const next={...moves};
  if(slot.origin===to.iso)delete next[id];else next[id]=to.iso;
  return next;
}
