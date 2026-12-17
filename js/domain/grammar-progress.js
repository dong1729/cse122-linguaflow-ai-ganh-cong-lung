import {days} from "./grammar-scenes.js";
export const day=stamp=>Math.floor((stamp+7*3600000)/86400000);
export function memory(s){
  if(!s?.finished)return s?.attempts?.length?"Đang luyện":"Đã xem";
  const passes=s.reviews.filter(r=>r.correct>=.8*r.total&&r.independent);
  if(new Set(passes.map(r=>r.day)).size>=2&&passes.some(r=>r.day-s.finished>=7))return "Đã nhớ qua hai lần ôn";
  return s.independent>=5&&s.applied?"Đạt ngay · Đang theo dõi":"Cần ôn";
}
const bad=msg=>{throw Object.assign(Error(msg),{status:409})};
export function advance(lesson,prev,data,now=Date.now()){
  const today=day(now);
  const state=structuredClone(prev||{rev:0,version:lesson.version,attempts:[],reviews:[],errors:[],independent:0});
  if(state.rev!==data.rev)bad("Bài vừa thay đổi. Tải lại để tiếp tục.");
  const index=state.attempts.length;
  if(data.type==="answer"){
    const item=lesson.items[index];
    if(!item||![1,2].includes(data.choice))bad("Không còn câu phù hợp.");
    const yes=data.choice===1;
    if(!yes){
      const found=state.errors.find(e=>e.index===index);
      if(!found)state.errors.push({index,rule:lesson.id+"-"+index,prompt:item[0],why:item[3],fixed:item[1],count:1,hint:1,due:today+1});
      else{found.count++;found.hint=2}
    }
    if(yes||state.errors.some(e=>e.index===index&&e.count>=2)){
      const independent=!state.errors.some(e=>e.index===index);
      state.attempts.push({choice:data.choice,independent});
      if(independent&&yes)state.independent++;
    }
  }else if(data.type==="apply"){
    if(state.finished||index!==lesson.items.length||!Array.isArray(data.text)||data.text.length!==2||
      data.text.some(s=>typeof s!=="string"||s.trim().length<5||s.length>400))bad("Hãy viết đủ hai câu sau phần luyện.");
    state.text=data.text;
    state.applied=data.self===true;
    state.finished=today;
    state.due=today+1;
  }else if(data.type==="review"){
    if(!state.finished||today<state.due||!Array.isArray(data.choices)||data.choices.length!==3||!data.choices.every(c=>[1,2].includes(c)))bad("Chưa đến lượt ôn.");
    const correct=data.choices.filter(c=>c===1).length;
    state.reviews.push({day:today,total:3,correct,independent:true});
    const next=days.map(d=>state.finished+d).find(d=>d>today);
    state.due=correct===3?next||today+30:today+1;
  }else if(data.type==="flag"){
    if(!state.errors[data.index])bad("Chưa có lỗi này.");
    state.errors[data.index].flagged=true;
  }else if(data.type!=="view")bad("Chưa có hoạt động này.");
  state.updated=now;
  state.rev++;
  return state;
}
