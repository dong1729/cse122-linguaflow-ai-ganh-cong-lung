import {lessons,itemsFor,compareWords,reviewState} from "../domain/pronunciation-lab.js";
import {dayOf} from "../domain/reward-engine.js";
import {speakLines,stop} from "../services/speech.js";
import {icon,esc} from "../ui.js";
import {recordPanel} from "./pronunciation-audio.js";

export function pronunciationLab(root,{trial,logs=()=>[],save}){
  const member=trial===undefined;
  const topics=member?lessons:[lessons[trial]];
  const all=topics.flatMap(topic=>itemsFor(topic).map(item=>({...item,topic})));
  const state=item=>reviewState(logs(),item.id,dayOf(new Date()));
  const q=s=>root.querySelector(s);
  let current=all.findIndex(item=>state(item).due);
  if(current<0)current=Math.max(0,all.findIndex(item=>!state(item).done));
  let rate=.9,disposeAudio,disposed=false,saving=false;

  function move(index){
    if(saving||disposed||!all[index])return;
    disposeAudio?.();
    current=index;
    draw();
    const target=q(".ipa-focus");
    target.focus({preventScroll:true});
    if(target.getBoundingClientRect().top<0||matchMedia("(max-width:760px)").matches)
      target.scrollIntoView({block:"start"});
  }

  function overview(){
    const states=all.map(state);
    const done=states.filter(s=>s.done).length;
    const due=states.filter(s=>s.due).length;
    q(".ipa-course").innerHTML=`<div class="ipa-line"><b>${member?"Lộ trình IPA":"Luyện theo câu"}</b>
      <span>${member?done:current+1}/${all.length} câu</span></div>
      <progress max="${all.length}" value="${member?done:current+1}"></progress>
      ${member?`<div class="ipa-line"><small>Hôm nay · ${states.filter(s=>s.today).length} câu</small>
        <button data-due ${due?"":"disabled"}>Ôn tập · ${due}</button></div>`:""}
      <div class="ipa-topics">${topics.map((t,i)=>`<button data-topic-id="${i}" aria-pressed="${all[current].topic===t}">
          <span>${String(t.id).padStart(2,"0")}</span><span><b>/${t.sounds[0]}/ & /${t.sounds[1]}/</b><small>${t.title}</small></span>
          ${states[2*i].done&&states[2*i+1].done?icon("checks"):""}</button>`).join("")}</div>
      ${member?'<a href="#pronounce-search">Kho từ theo cấp độ ↓</a>':""}`;
    if(member)q("[data-due]").onclick=()=>move(states.findIndex(s=>s.due));
    root.querySelectorAll("[data-topic-id]").forEach(btn=>btn.onclick=()=>{
      const i=2*Number(btn.dataset.topicId);
      if(all[current].topic!==all[i].topic)move(states[i].done&&!states[i+1].done?i+1:i);
    });
  }

  function draw(){
    const item=all[current],{topic,text,words,focus}=item;
    root.innerHTML=`<aside class="ipa-course" aria-label="Danh sách nhóm âm"></aside>
      <section class="ipa-focus" tabindex="-1" aria-labelledby="ipa-title">
        <div class="ipa-line"><span class="ipa-step">${icon("headphones")} Bài ${String(topic.id).padStart(2,"0")} · Câu ${current%2+1}/2</span>
          <div class="ipa-line"><button data-prev aria-label="Câu trước" ${current===0?"disabled":""}>←</button>
            <button data-next aria-label="Câu tiếp theo" ${current===all.length-1?"disabled":""}>→</button></div>
        </div>
        <h2 id="ipa-title">${topic.title} <span>/${topic.sounds[0]}/ & /${topic.sounds[1]}/</span></h2>
        <div class="ipa-words" role="group" aria-label="Chọn từ để nghe và xem hướng dẫn">
          ${words.map(({word,ipa},i)=>`<button lang="en-GB" data-token="${i}" aria-pressed="false">
            <b>${word}${i===words.length-1?".":""}</b><span>/${ipa}/</span><small></small></button>`).join("")}
        </div>
        <p class="ipa-vi">${item.vi}</p>
        <div class="ipa-line ipa-speaker">
          <button data-hear="sentence">${icon("volume")} Nghe cả câu</button>
          <div class="ipa-line" aria-label="Tốc độ đọc" role="group">${[.7,.9,1].map(n=>`<button data-rate="${n}" aria-pressed="${rate===n}">${n}×</button>`).join("")}</div>
        </div>
        <div class="ipa-coach"><span data-symbol></span><div><b data-word-title></b><p data-tip></p>
        <button data-hear="word">${icon("volume")} Nghe từ</button></div></div>
        <div class="ipa-answer" role="status" hidden></div>
        <div class="ipa-line ipa-test"><button data-test>${icon("headphones")} Nghe và chọn</button>
          ${topic.pair.map((w,i)=>`<button lang="en" data-choice="${i}" disabled>${w}</button>`).join("")}
          <small role="status" data-feedback>Phân biệt hai âm bằng tai.</small></div>
        <div role="status" data-speech></div>
        <div class="ipa-record"></div>
        <div class="ipa-save"></div>
      </section>`;
    overview();
    let selected=focus[0],answer=null;
    const tokens=[...root.querySelectorAll("[data-token]")];
    q("[data-prev]").onclick=()=>move(current-1);
    q("[data-next]").onclick=()=>move(current+1);

    function explain(i){
      selected=i;
      const sound=focus.indexOf(i);
      tokens.forEach((btn,j)=>btn.setAttribute("aria-pressed",String(i===j)));
      q("[data-symbol]").textContent="/"+(sound<0?words[i].ipa:topic.sounds[sound])+"/";
      q("[data-word-title]").textContent=words[i].word+"  /"+words[i].ipa+"/";
      q("[data-tip]").textContent=sound<0?"Nghe từ riêng rồi ghép lại vào câu. Hai từ trọng tâm là “"+words[focus[0]].word+"” và “"+words[focus[1]].word+"”.":topic.tips[sound];
    }
    const status=q("[data-speech]");
    async function play(value){
      if(q("[data-mic]").classList.contains("is-live"))return false;
      status.textContent="";
      const ok=await speakLines([value],{accent:"GB",voice:"",rate});
      if(ok===false)status.textContent="Chưa phát được giọng mẫu. Hãy bật giọng tiếng Anh trên thiết bị hoặc thử lại.";
      return ok;
    }
    tokens.forEach((btn,i)=>btn.onclick=()=>{explain(i);void play(words[i].word)});
    explain(selected);
    q('[data-hear="sentence"]').onclick=()=>play(text);
    q('[data-hear="word"]').onclick=()=>play(words[selected].word);
    const speeds=root.querySelectorAll("[data-rate]");
    for(const btn of speeds)btn.onclick=()=>{
      rate=Number(btn.dataset.rate);
      for(const other of speeds)other.setAttribute("aria-pressed",String(btn===other));
    };
    const options=root.querySelectorAll("[data-choice]"),feedback=q("[data-feedback]");
    q("[data-test]").onclick=async()=>{
      if(answer===null)answer=Math.floor(Math.random()*2);
      options.forEach(btn=>btn.disabled=true);
      feedback.textContent="Bạn nghe thấy từ nào?";
      if(await play(topic.pair[answer]))options.forEach(btn=>btn.disabled=false);
      else feedback.textContent="Bấm nghe lại để bắt đầu.";
    };
    options.forEach((btn,i)=>btn.onclick=()=>{
      if(answer===null)return;
      feedback.textContent=(answer===i?"Đúng rồi! ":"Nghe lại nhé. ")+topic.pair[answer]+" có âm /"+topic.sounds[answer]+"/.";
      explain(focus[answer]);
      options.forEach(b=>b.disabled=true);
      answer=null;
    });

    const result=q(".ipa-answer");
    function clear(){
      for(const btn of tokens){delete btn.dataset.match;btn.querySelector("small").textContent=""}
      result.hidden=true;result.replaceChildren();
    }
    function compare(heard,source){
      const comparison=compareWords(text,heard);
      for(const [i,op] of comparison.words.entries()){
        tokens[i].dataset.match=op.type;
        tokens[i].querySelector("small").textContent=op.type==="match"?"Khớp":op.type==="delete"?"Thiếu":"Khác";
      }
      const first=comparison.words.findIndex(w=>w.type!=="match");
      if(first>=0)explain(first);
      result.hidden=false;
      result.innerHTML=`<b>${comparison.hits}/${comparison.total} từ khớp · ${source}</b>
        <p lang="en">${esc(heard)}</p>${comparison.extra.length?"Từ thừa · "+esc(comparison.extra.join(", ")):""}
        <small>Chỉ so khớp lời với câu mẫu. Chọn từ để nghe và sửa cách đọc.</small>`;
      result.scrollIntoView({block:"nearest"});
    }
    disposeAudio=recordPanel(q(".ipa-record"),{member,compare,clear});
    if(!member){
      q(".ipa-save").innerHTML=`<button class="ipa-primary" id="done">Đã tự luyện · Hoàn thành lượt</button>`;
      return;
    }
    function footer(){
      const s=state(item);
      q(".ipa-save").innerHTML=`<div class="ipa-line">${s.today?`<b>Đã luyện hôm nay · Ôn ngày ${s.next.split("-").reverse().join("/")}</b>`:
        `<button data-save="again">Cần ôn thêm</button><button class="ipa-primary" data-save="ok">Đã luyện xong</button>`}
        ${current<all.length-1?'<button data-forward>Câu tiếp →</button>':""}</div><small role="status"></small>`;
      const next=q("[data-forward]");
      if(next)next.onclick=()=>move(current+1);
      const buttons=root.querySelectorAll("[data-save]");
      buttons.forEach(btn=>btn.onclick=async()=>{
        if(saving)return;
        saving=true;buttons.forEach(b=>b.disabled=true);
        try{
          await save(item.id,btn.dataset.save==="again");
          if(!disposed){overview();footer()}
        }catch(e){
          q(".ipa-save small").textContent=e.message||"Chưa lưu được. Vui lòng thử lại.";
          buttons.forEach(b=>b.disabled=false);
        }finally{saving=false}
      });
    }
    footer();
  }
  draw();
  function dispose(){
    disposed=true;disposeAudio?.();stop();window.removeEventListener("pagehide",dispose);
  }
  window.addEventListener("pagehide",dispose);
  return dispose;
}
