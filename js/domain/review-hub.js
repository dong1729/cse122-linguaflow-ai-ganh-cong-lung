import {schedule} from "./srs.js";

// Same word + same translation is one scheduling unit, even in several sets.
// A different sense keeps its own schedule. Never change a teacher's card.
const normalize=s=>String(s||"").normalize("NFC").toLowerCase().trim().replace(/\s+/g," ");
export const sense=c=>JSON.stringify([normalize(c.word),normalize(c.meaning||c.meaning_vi||c.vi)]);
export function uniqueCards(rows){
  const seen=new Set();
  return rows.filter(c=>{
    const key=sense(c);
    if(seen.has(key))return false;
    seen.add(key);
    return true;
  });
}
export function deckCards(db) {
  const active=new Set(db.vocabSets.filter(d=>d.status==="active").map(d=>d.id));
  return db.flashcards.filter(c=>c.status==="active"&&active.has(c.setId));
}
const keyOf=(type,id)=>(type==="personal"?"p":"c")+id;
const reviewFields=["nextReviewAt","status","rating","repetitions","lapses","ease","intervalDays","reviewedAt"];
const fields=row=>Object.fromEntries(reviewFields.filter(k=>row?.[k]!==undefined).map(k=>[k,row[k]]));
function group(db,studentId) {
  const map=new Map(),reviews=new Map(db.cardReviews.filter(r=>r.studentId===studentId).map(r=>[r.cardId,r]));
  function include(c,type,old){
    const key=sense(c);
    if(!map.has(key))map.set(key,{items:[]});
    const g=map.get(key);
    g.items.push({c,type,old});
    if(old && (!g.latest||String(old.reviewedAt||"")>String(g.latest.reviewedAt||"")))g.latest=old;
  }
  for(const c of deckCards(db))include(c,"set",reviews.get(c.id));
  for(const w of db.personalWords)if(w.studentId===studentId)include(w,"personal",w);
  return map;
}
export function projected(db,studentId){
  const next={...db,personalWords:[],cardReviews:[]};
  for(const {items,latest} of group(db,studentId).values()){
    for(const {c,type,old} of items){
      if(type==="personal")next.personalWords.push({...c,...fields(latest)});
      else if(latest)next.cardReviews.push({...old,studentId,cardId:c.id,...fields(latest)});
    }
  }
  return next;
}
export async function rateCard(api,studentId,type,id,rating,expected) {
  const eventId=crypto.randomUUID();
  const now=new Date();
  await api.transaction((db,put)=>{
    const g=Array.from(group(db,studentId).values()).find(g=>g.items.some(i=>i.c.id===id&&i.type===type));
    if(!g)throw Error("Thẻ đã ẩn hoặc không còn trong tài khoản.");
    const revision=g.latest?.reviewedAt||null;
    if(expected!==undefined&&expected!==revision)throw Error("Thẻ đã được ôn ở nơi khác. Tải lại để xem lịch mới.");
    const next=schedule(g.latest||{},rating,now);
    // Persist a single reference in each store. Project it over identical senses
    // in other sets without generating a second progress event.
    for(const {c,type:kind,old} of g.items.filter(x=>x.type==="personal" || (x.type===type&&x.c.id===id) || x.old).slice(0,28)){
      if(kind==="personal")put("personalWords",{...c,...next,expectedReview:old?.reviewedAt||null});
      else put("cardReviews",{...old,studentId,cardId:c.id,...next,expectedReview:old?.reviewedAt||null});
    }
    put("progressLogs",{studentId,kind:"flashcard",cardType:type,senseKey:sense(g.items[0].c),eventId,resourceId:id,minutes:1,
      date:now.toLocaleDateString("en-CA",{timeZone:"Asia/Ho_Chi_Minh"}),
      learnedCardIds:type==="set"&&["good","easy"].includes(rating)?[id]:[],status:"completed"});
  });
}
export function reviewHub(db,studentId,now=Date.now()){
  const view=projected(db,studentId);
  const reviews=new Map(view.cardReviews.map(r=>[r.cardId,r]));
  const decks=[], byId=new Map(), all=deckCards(db);
  function make(c,type){
    const r=type==="personal"?c:reviews.get(c.id);
    const card={id:keyOf(type,c.id),word:c.word,vi:c.meaning||c.meaning_vi||"",def:c.definition||"",
      example:c.example||c.example_en||"",ipa:c.phonetic||c.ipa||"",star:type==="personal",type,sourceId:c.id,
      intervals:Object.fromEntries(["again","hard","good","easy"].map(tag=>{
        const d=schedule(r||{},tag).intervalDays;
        return [tag,d<1?"10 phút":Number(d.toFixed(1)).toLocaleString("vi-VN")+" ngày"];
      })),
      reviewAt:r?.reviewedAt||null, next:r?.nextReviewAt, fresh:!r, shared:true,
      due:!!r&&(!r.nextReviewAt||Date.parse(r.nextReviewAt)<=now),
      box:r?.rating==="easy"||r?.intervalDays>=7?4:r?.rating==="good"||r?.status==="remembered"?3:r?.rating==="hard"?2:1};
    byId.set(card.id,card);return card;
  }
  if(view.personalWords.length)decks.push({id:"shared-personal",title:"Từ đã lưu",level:"Của bạn",tone:"sun",icon:"star",desc:"Từ điển và phụ đề",set:"personal",
    cards:uniqueCards(view.personalWords.map(c=>make(c,"personal")))});
  for(const s of db.vocabSets.filter(s=>s.status==="active")){
    const cards=uniqueCards(all.filter(c=>c.setId===s.id).map(c=>make(c,"set")));
    if(cards.length)decks.push({id:"shared-"+s.id,title:s.title||s.name,level:s.level||"Thẻ từ",tone:"mint",icon:"layers",desc:s.description||"Lịch chung với Thẻ từ",set:String(s.id),cards});
  }
  const cards=uniqueCards(Array.from(byId.values()));
  return {decks,byId,cards,due:cards.filter(c=>c.due).sort((a,b)=>String(a.next).localeCompare(String(b.next)))};
}
