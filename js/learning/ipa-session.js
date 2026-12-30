import {icon,esc} from "../ui.js";
import {dayOf} from "../domain/reward-engine.js";
import {course} from "../domain/ipa-course.js";
import {sampleList,newAttempt,validDraft,measureText,average,heard,resultOf,courseStats,logId,trialIds} from "../domain/ipa-path.js";
import {dashboard,heading,lessonView,practiceView,listenView,readView,resultView,badge} from "./ipa-view.js";
import {samplePlayer} from "./ipa-play.js";
import {recordPanel} from "./pronunciation-audio.js";
import {pronunciationLab} from "./pronunciation-lab.js";
import {request,sharedBackend} from "../services/shared-backend.js";

export function ipaSession(host,{student,logs=()=>[],save,trial,onFinish,bank,onLeaveBank}){
  const guest=trial!==undefined;
  const key=`lf.ipa.1.${sharedBackend?"shared":"local"}.${guest?"trial-"+trial:student}`;
  const player=samplePlayer();
  const q=s=>host.querySelector(s);
  const on=(selector,fn)=>host.querySelectorAll(selector).forEach(btn=>btn.onclick=()=>fn(btn));
  const stats=()=>courseStats(logs(),dayOf(new Date()));
  let attempt,unit,release,restoreCover,revision=0,previewing=false,disposed=false;
  function readDraft(){
    try{
      const value=JSON.parse(localStorage.getItem(key));
      if(validDraft(value)&&(!guest||value.id===trialIds[trial]))return value;
    }catch{/* Keep the lesson usable with restricted storage. */}
  }
  function remember(){
    try{
      if(attempt?.step===3)localStorage.removeItem(key);
      else if(attempt)localStorage.setItem(key,JSON.stringify(attempt));
    }catch{q("[data-notice]").textContent="Không thể lưu vị trí trên trình duyệt này."}
  }
  function reset(){
    revision++;
    release?.();release=null;restoreCover=null;
    player.pause();previewing=false;
  }
  function mount(html,home=false,scroll=true){
    reset();
    if(bank){
      if(!home&&!bank.hidden)onLeaveBank?.();
      bank.hidden=!home;
    }
    host.innerHTML=html+'<div class="ipa-notice" data-notice role="status"></div>';
    on("[data-home]",()=>overview());
    if(scroll){
      const h=q("h1")||q("h2");
      h?.setAttribute("tabindex","-1");
      h?.focus({preventScroll:true});
      host.scrollIntoView({block:"start"});
    }
  }
  async function play(indices,rate=1,highlight){
    if(q(".is-live"))return;
    // The embedded video must stop before listening to a word.
    restoreCover?.();
    const message=q("[data-notice]");
    message.textContent="";
    const result=await player.play(unit,indices,rate,highlight);
    if(result===false)message.textContent="Chưa phát được. Hãy thử lại hoặc bật giọng tiếng Anh của thiết bị.";
    return result;
  }
  function overview(scroll=true){
    attempt=readDraft();
    const data=stats();
    unit=course.find(u=>u.id===attempt?.id) || data.due[0]?.unit ||
      (!data.stats[2].done?course[2]:data.stats.find(s=>!s.passed)?.unit)||course[2];
    mount(dashboard(data,unit,!!attempt),true,scroll);
    on("[data-continue]",()=>begin(unit.id));
    on("[data-preview]",()=>play([0,1,2]));
    on("[data-pairs]",pairs);
    on("[data-bonus]",b=>bonus(Number(b.dataset.bonus)));
    const connect=()=>on("[data-unit]",b=>begin(Number(b.dataset.unit)));
    connect();
    q("[data-filter]").oninput=e=>{
      const term=e.target.value.toLowerCase().replaceAll("/","").trim();
      const list=q("[data-filter-list]");
      list.hidden=!term;
      q(".ipa-tiles").hidden=!!term;
      const matches=data.stats.filter(s=>s.unit.sound.includes(term)||
        s.unit.words.some(([word])=>word.toLowerCase().includes(term)));
      list.innerHTML=matches.map(s=>badge(s.unit,s.passed)).join("")||"Chưa thấy âm này. Thử tìm bằng từ khác.";
      connect();
    };
    on("[data-ai]",async button=>{
      const u=course.find(v=>v.id===Number(button.dataset.ai)),answer=q("[data-suggestion]");
      const text=`/${u.sound}/ · ${u.words.slice(0,3).map(w=>w[0]).join(", ")}`;
      button.disabled=true;answer.textContent="Đang chuẩn bị gợi ý…";
      try{
        const r=await request("coach",{task:"pronunciation",text,accepted:true});
        answer.textContent=r.tip+" · "+r.practice;
      }catch(error){answer.textContent=error.message||"Hãy dùng hướng dẫn có sẵn."}
      finally{button.disabled=false}
    });
  }
  function pairs(){
    mount(`<div class="ipa-crumb"><button data-home>Phát âm</button> › Luyện theo câu</div>
      <h1>Các cặp âm dễ nhầm</h1><div class="ipa-lab"></div>`);
    release=pronunciationLab(q(".ipa-lab"),{logs,save:(id,practiceAgain)=>save({resourceId:id,practiceAgain})});
  }
  function bonus(index){
    const stress=index===6;
    unit=course[2];
    const texts=stress?[["aBOUT","ABOUT"],["TEAcher","TEACHER"],["baNAna","BANANA"]]:
      [["Is‿it‿in the city? ↗","Is it in the city?"],["Sit with Kim. ↘","Sit with Kim."],["This fish‿is big. ↘","This fish is big."]];
    mount(`<div class="ipa-crumb"><button data-home>Phát âm</button> › S${index}</div>
      <article class="ipa-card"><h1>${stress?"Trọng âm từ":"Ngữ điệu và nối âm"}</h1>
      <p>${stress?"Nhấn rõ âm tiết viết hoa và đọc lướt các âm tiết còn lại.":"Thử lên giọng ở câu hỏi, hạ giọng ở câu kể. Nối phụ âm cuối với nguyên âm đầu của từ tiếp theo."}</p>
      <div class="ipa-chips">${texts.map(([label],i)=>`<button data-line="${i}">${icon("volume")} ${label}</button>`).join("")}</div>
      <div class="ipa-lab"><div class="ipa-record"></div><p role="status" data-extra></p></div></article>`);
    let current=0;
    const output=q("[data-extra]");
    on("[data-line]",btn=>{
      if(q(".is-live"))return;
      current=Number(btn.dataset.line);
      unit=stress?course[6]:course[2];
      play([stress?[0,5,4][current]:[14,12,13][current]]);
      output.textContent="Thử đọc · "+texts[current][0];
    });
    release=recordPanel(q(".ipa-record"),{member:true,stopSample:player.pause,clear:()=>{output.textContent=""},compare:heard=>{
      const m=measureText(texts[current][1],heard);
      output.textContent=m.hits+"/"+m.total+" từ khớp. Hãy tự so sánh nhịp với giọng mẫu.";
    }});
  }
  function begin(id,restart=false,scroll=true){
    unit=course.find(u=>u.id===id);
    if(!unit||(guest&&unit.id!==trialIds[trial]))return;
    const draft=readDraft();
    attempt=!restart&&draft?.id===id?draft:newAttempt(id);
    render(scroll);
  }
  function wireSamples(){
    on("[data-sample]",btn=>play([Number(btn.dataset.sample)],btn.hasAttribute("data-slow")?.72:1));
    on("[data-video]",btn=>{
      player.pause();
      const frame=btn.parentElement;
      restoreCover=()=>{frame.replaceChildren(btn);restoreCover=null};
      frame.innerHTML=`<iframe title="BBC Learning English · /${unit.sound}/" src="https://www.youtube-nocookie.com/embed/${unit.video}?autoplay=1&rel=0" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
    });
    const cover=q(".ipa-movie img");
    if(cover)cover.onerror=()=>cover.hidden=true;
    on("[data-all]",async btn=>{
      const words=[...host.querySelectorAll(".ipa-chips [data-sample]")];
      if(previewing){player.pause();return}
      previewing=true;btn.textContent="Dừng nghe";
      await play(unit.words.map((_,i)=>i),1,i=>words.forEach((b,n)=>b.classList.toggle("ok",n===i)));
      words.forEach(b=>b.classList.remove("ok"));
      btn.textContent="Nghe tất cả";previewing=false;
    });
  }
  function render(scroll=true){
    const a=attempt,listening=a.part==="listen";
    const content=a.step===1?lessonView(unit):practiceView(unit,a,listening?listenView(unit,a):readView(unit,a));
    mount(heading(unit,a.step,guest)+content,false,scroll);
    remember();
    wireSamples();
    on("[data-start]",()=>{a.step=2;render()});
    if(a.step===1)return;
    on("[data-part]",btn=>{if(btn.dataset.part!==a.part){a.part=btn.dataset.part;render()}});
    on("[data-jump]",btn=>{a.part="read";a.index=Number(btn.dataset.jump);render()});
    if(listening)wireListening(a);else wireReading(a);
  }
  function wireListening(a){
    const i=a.position;
    on("[data-quiz-play]",async btn=>{
      btn.disabled=true;
      const ok=await play([a.targets[i]===0?unit.indices[i]:8+i]);
      btn.disabled=false;
      if(!btn.isConnected||!ok||a.choices[i]!==undefined)return;
      host.querySelectorAll("[data-pick]").forEach(b=>b.disabled=false);
      q("[data-listen-note]").textContent="Chọn từ vừa nghe.";
    });
    on("[data-pick]",btn=>{
      if(a.choices[i]!==undefined)return;
      a.choices[i]=Number(btn.dataset.pick);render(false);
    });
    const advance=()=>{
      if(i<3)a.position++;
      else if(heard(a)>=3&&a.choices.length===4)a.part="read";
      else {const retry=newAttempt(unit.id);a.position=0;a.choices=[];a.targets=retry.targets}
      render(false);
    };
    on("[data-forward]",advance);
    on("[data-back]",()=>{if(i>0)a.position--;else a.step=1;render()});
    on("[data-skip]",()=>{a.choices[i]=-1;advance()});
  }
  function wireReading(a){
    const i=a.index,value=sampleList(unit)[i][0],answer=q(".ipa-answer");
    function refresh(){
      const done=a.marks.filter(Boolean),m=a.marks[i],complete=done.length===11;
      q("[data-mean]").textContent=done.length?average(done.map(v=>v.score))+" / 100 · "+done.length+" mục":"Chưa chấm mục nào.";
      q("[data-marked]").textContent=m?`${({typed:"Gõ lại",self:"Tự đánh giá",skip:"Bỏ qua",whisper:"Khớp lời qua nhận dạng"})[m.method]} · ${m.score}/100`:"";
      q("[data-forward]").disabled=!m;
      q("[data-forward]").textContent=complete?"Xem kết quả →":"Mục tiếp theo →";
      q("[data-skip]").hidden=!!m;
      q(".ipa-numbers").previousElementSibling.lastChild.textContent=done.length+"/11 xong";
      host.querySelectorAll("[data-jump]").forEach((b,n)=>{
        const mark=a.marks[n];b.className=mark?mark.score>=70?"ok":"redo":"";
        b.setAttribute("aria-label","Mục "+(n+1)+(mark?", "+mark.score+" điểm":""));
      });
    }
    const mark=(score,method)=>{
      a.marks[i]={score,method};
      remember();refresh();
    };
    refresh();
    const clear=()=>{answer.hidden=true;answer.replaceChildren()};
    const compare=(text,source)=>{
      const r=measureText(value,text);
      answer.hidden=false;
      answer.innerHTML=`<b>${source} · ${r.hits}/${r.total} từ khớp</b>
        <p lang="en">${esc(text)}</p><div class="ipa-chips">
        ${r.words.map(w=>`<span class="${w.type==="match"?"ok":"redo"}">${esc(w.expected)} · ${w.type==="match"?"✓":w.type==="delete"?"thiếu":"khác"}</span>`).join("")}</div>
        ${r.extra.length?"Từ thừa · "+esc(r.extra.join(", ")):""}
        <small>Chỉ đối chiếu từ trong câu. Hãy nghe lại nếu kết quả chưa khớp với giọng của bạn.</small>
        <div class="ipa-row"><button data-accept>Ghi nhận ${r.score} điểm</button><button data-reject>Bỏ kết quả này</button></div>`;
      on("[data-accept]",()=>{mark(r.score,source==="Bạn tự gõ"?"typed":"whisper");clear()});
      on("[data-reject]",clear);
      answer.scrollIntoView({block:"nearest"});
    };
    release=recordPanel(q(".ipa-record"),{member:!guest,compare,clear,stopSample:player.pause});
    on("[data-self]",btn=>{clear();mark(Number(btn.dataset.self),"self")});
    on("[data-back]",()=>{if(i>0)a.index--;else a.part="listen";render()});
    const forward=()=>{
      if(a.marks.every(Boolean))return finish();
      a.index=i<10?i+1:a.marks.findIndex(v=>!v);
      render();
    };
    on("[data-skip]",()=>{mark(0,"skip");forward()});
    on("[data-forward]",forward);
  }

  async function finish(){
    const a=attempt,r=resultOf(a);
    if(!r.complete||a.step!==2)return;
    const id=unit.id,next=course[id],date=dayOf(new Date());
    const eventId="ipa:"+id+":"+crypto.randomUUID();
    a.step=3;
    mount(heading(unit,3,guest)+resultView(unit,a,r,next,guest,null));
    const state=q("[data-result-state]");
    function wireResult(){
      on("[data-restart]",()=>begin(id,true));
      on("[data-revisit]",()=>{a.index=r.weak[0];a.step=2;render()});
      on("[data-next-lesson]",()=>{if(r.pass&&next)begin(next.id)});
      on("#done",async btn=>{
        btn.disabled=true;
        try{await onFinish();remember();dispose()}
        catch(e){btn.disabled=false;state.textContent=e.message}
      });
    }
    if(guest){wireResult();return}
    const saving=async()=>{
      const serial=revision;
      host.querySelectorAll("button").forEach(b=>b.disabled=true);
      state.textContent="Đang lưu kết quả…";
      try{
        // Only numeric choices and marks leave the browser. The server recomputes the summary.
        const ipa=sharedBackend?{targets:a.targets,choices:a.choices,marks:a.marks}:r;
        await save({resourceId:logId(id),practiceAgain:!r.pass,eventId,ipa,minutes:0});
        if(disposed||revision!==serial)return;
        remember();
        const review=stats().stats[id-1].next;
        mount(heading(unit,3,false)+resultView(unit,a,r,next,false,review),false,false);
        q("[data-result-state]").textContent="Đã lưu ngày "+date.split("-").reverse().join("/");
        wireResult();
      }catch(e){
        state.textContent=e.message||"Chưa lưu được.";
        const btn=document.createElement("button");btn.textContent="Thử lưu lại";btn.onclick=saving;state.append(btn);
        host.querySelectorAll("[data-home]").forEach(b=>b.disabled=false);
      }
    };
    await saving();
  }
  function dispose(){disposed=true;reset();player.dispose();window.removeEventListener("pagehide",leave);window.removeEventListener("pageshow",resume)}
  // Browsers can restore a frozen document without running its modules again.
  function leave(event){if(event.persisted)reset();else dispose()}
  function resume(event){
    if(!event.persisted||disposed)return;
    if(q(".ipa-result"))return;
    if(q(".ipa-record")&&attempt?.step===2&&q(".ipa-steps"))render(false);
    else if(q(".ipa-record")&&!guest)overview(false);
  }
  window.addEventListener("pagehide",leave);
  window.addEventListener("pageshow",resume);
  if(guest)begin(trialIds[trial],false,false);else overview(false);
  return dispose;
}
