import {show,on,onListen,$,esc} from "./entry-ui.js";
import {figure} from "../components/wardrobe.js";
import {speakLines,stop} from "../services/speech.js";

// Two perspectives on one situation. Compare against a model, not an exhaustive grammar checker.
export function builder(lesson,progress,back,practice){
  let variant=0;
  function paint(){
    stop();
    const [,sentence,meaning,why]=lesson.models[variant],pieces=sentence.split("|");
    const order=pieces.map((_,i)=>i).reverse();
    const selected=[];
    show(`<div class="stack"><div class="between">
      <button id="library">← Các bài học</button>
      <span class="pill">${lesson.level} · Ghép câu</span></div>
      <section class="panel build-head"><div>${figure(lesson.pose,{},150)}</div>
      <div><h1>${esc(lesson.title)}</h1><p>${esc(lesson.goal)}</p>
      <div class="row">${lesson.models.map(([name],i)=>`<button data-variant="${i}" aria-pressed="${variant===i}">${esc(name)}</button>`).join("")}</div></div></section>
      <section class="panel stack"><div><small>Ghép các cụm theo câu mẫu</small><h2>${esc(meaning)}</h2></div>
      <div class="sentence-board" id="assembled" lang="en" aria-live="polite"></div>
      <div class="row" id="bank" lang="en">${order.map(i=>`<button data-piece="${i}">${esc(pieces[i])}</button>`).join("")}</div>
      <div id="result" role="status"></div><div class="row">
      <button id="undo">Bỏ cụm cuối</button><button id="hear">Nghe mẫu</button>
      <button id="reveal">Xem gợi ý</button></div>
      <div class="between"><button id="switch">Đổi góc nhìn →</button>
      <button class="primary" id="practice">${progress.finished?"Xem kết quả":progress.attempts.length===6?"Vận dụng":"Luyện câu "+(progress.attempts.length+1)+" / 6"} →</button></div></section></div>`);
    const redraw=()=>{
      const all=selected.length===pieces.length;
      const right=all&&selected.every((v,i)=>v===i);
      $("#assembled").textContent=selected.map(i=>pieces[i]).join(" ")||"…";
      $("#undo").disabled=!selected.length;
      order.forEach(i=>$('[data-piece="'+i+'"]').disabled=selected.includes(i));
      $("#result").textContent=right?"Khớp câu mẫu. "+why:all?"Thứ tự khác câu mẫu. Thử nghe lại rồi đổi vị trí các cụm.":"";
      $("#result").className=right?"pill":"";
    };
    order.forEach(i=>on('[data-piece="'+i+'"]',()=>{selected.push(i);redraw()}));
    on("#undo",()=>{selected.pop();redraw()});
    onListen("#hear",async()=>{if(await speakLines([pieces.join(" ")])===false)throw Error("Máy chưa có giọng tiếng Anh. Hãy dùng gợi ý.")});
    on("#reveal",()=>{$("#result").textContent=pieces.join(" ")+" · "+why});
    const change=i=>{variant=i;paint();$('[data-variant="'+i+'"]').focus({preventScroll:true})};
    lesson.models.forEach((_,i)=>on('[data-variant="'+i+'"]',()=>change(i)));
    on("#switch",()=>change(1-variant));
    on("#practice",()=>{stop();practice()});
    on("#library",back);
    redraw();
  }
  paint();
}
