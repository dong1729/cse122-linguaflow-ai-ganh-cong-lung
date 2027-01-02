/* LinguaFlow · server-timed practice, with a device-only static preview. */
LF.views = LF.views || {};
LF.views.exams = (function () {
  const {esc} = LF.util;
  const online = !!document.querySelector('meta[name="linguaflow-backend"]');
  const student = Number(window.LF_MEMBER_USER_ID);
  const pending = "exam-unsent";
  const localTime=stamp=>new Date(stamp).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"});
  const savedLabel=stamp=>"Đã lưu trên máy chủ · "+localTime(stamp)+" (giờ Việt Nam)";
  // Local storage is shared by tabs. Only clear the backup that this tab wrote.
  function clearBackup(a){
    const draft=LF.drafts.read(pending);
    if(draft?.attempt===a.attempt && draft.writeId===a.writeId)LF.drafts.save(pending,null);
  }
  let rootEl, state, timerId, dialog, catalog=[], history=[], count=0, anchor;
  const fmtTime=sec=>[Math.floor(sec/60),Math.floor(sec%60)].map(n=>String(n).padStart(2,"0")).join(":");
  const left=()=>Math.max(0,Math.ceil((state.deadline-(online?anchor+performance.now():Date.now()))/1000));
  function listHTML() {
    return `<div class="dash">
      <section class="card card-pad">
        <h3 class="section-title">Phòng luyện đề</h3>
        <p class="section-sub">Đề rút gọn · Mỗi câu đúng được 1 điểm, bỏ trống tính sai. Trả lời đủ để nhận XP. Không quy đổi thành chứng chỉ.</p>
        <div class="flex items-center gap-8 wrap mt-16">
          <span class="pill pill-primary">${LF.icon("check")} ${count} lượt đã nộp</span>
          <button class="btn btn-ghost btn-sm" data-test-sound>${LF.icon("volume")} Kiểm tra âm thanh</button>
          <small role="status" data-sound-note>${online?"Lưu vào tài khoản theo giờ máy chủ":"Bản thử · Lưu riêng trên thiết bị"}</small>
        </div>
      </section>
      <div class="exam-grid">
        ${catalog.map(set=>`<article class="exam-card">
          <div class="exam-card-top"><span class="exam-tag ${set.tag==="TOEIC"?"sun":set.tag==="CEFR"?"violet":""}">${esc(set.tag)}</span>
          <span class="tiny muted">${esc(set.level)}</span></div>
          <h3>${esc(set.title)}</h3><p>${esc(set.desc)}</p>
          <div class="exam-meta"><span>${LF.icon("clock")} ${set.minutes} phút</span>
            <span>${LF.icon("layers")} ${set.parts.reduce((n,p)=>n+(p.count??p.questions.length),0)} câu</span>
          </div>
          <small>${set.parts.map(p=>esc(p.name)).join("<br>")}</small>
          <button class="btn btn-primary btn-sm" data-exam="${esc(set.id)}">${LF.icon("play")} Làm bài</button>
        </article>`).join("")}
      </div>
      ${history.length?`<section class="card card-pad">
        <h3 class="section-title">Xem lại bài đã nộp</h3>
        ${history.map(h=>`<div class="flex gap-8 wrap mt-16"><div><b>${esc(h.title)} · ${h.correct}/${h.total}</b>
          <p class="tiny muted">${localTime(h.finished)} · giờ Việt Nam</p></div>
          <button class="btn btn-soft btn-sm" data-review="${esc(h.attempt)}">Đáp án và lời giải</button></div>`).join("")}
      </section>`:""}
    </div>`;
  }

  function sessionHTML() {
    const q = state.questions[state.idx];
    const total = state.questions.length;
    const answeredCount = Object.keys(state.answers).length;
    return `
      <div class="dash">
        <div class="study-head" style="flex-wrap:wrap">
          <span class="icon-tile">${LF.icon(state.set.icon)}</span>
          <div>
            <b style="display:block">${esc(state.set.title)}</b>
            <span class="tiny muted">${esc(state.set.tag)} · ${total} câu · tự động lưu</span>
          </div>
          <small data-save-status role="status">${esc(state.status||"")}</small>
          ${state.error?'<button class="btn btn-soft btn-sm" data-retry-save>Thử lại</button>':""}
          ${state.conflict?'<button class="btn btn-soft btn-sm" data-reload>Tải bài đã lưu</button>':""}
          <div class="flex gap-8" style="margin-left:auto">
            <button class="btn btn-ghost btn-sm" style="width:auto" data-mark aria-pressed="${!!state.flags[state.idx]}">⚑ ${state.flags[state.idx]?"Bỏ cờ":"Đánh dấu"}</button>
            <button class="btn btn-ghost btn-sm" style="width:auto" data-exam-exit>${LF.icon("x")} Thoát</button>
          </div>
        </div>
        <div class="exam-layout">
          <section class="exam-stage" style="scroll-margin-top:90px" tabindex="-1">
            <div class="exam-bar">
              <span class="exam-part">${esc(q.part)}</span>
              <span class="exam-timer ${state.timeLeft > 60 ? "ok" : ""}" id="examTimer">${LF.icon("clock")} ${fmtTime(state.timeLeft)}</span>
              <span class="tiny muted" style="margin-left:auto">${answeredCount}/${total} đã trả lời</span>
            </div>
            <div class="progress sm"><span style="width:${Math.round((answeredCount / total) * 100)}%"></span></div>
            ${q.audio?`<div class="flex wrap gap-8 mt-16"><button class="btn btn-soft btn-sm" data-play>${LF.icon("volume")} Nghe lời nhắn</button> <small data-sound-note role="status"></small></div>
              <details class="exam-passage"><summary>Xem lời nhắn bằng chữ</summary><p lang="en">${esc(q.passage)}</p></details>`:
              q.passage?`<div class="exam-passage" lang="en">${esc(q.passage)}</div>`:""}
            <p class="exam-q">${esc(q.prompt)}</p>
            <div class="exam-options">
              ${q.options.map((opt, i) => `
                <button class="quiz-opt ${state.answers[state.idx] === i ? "on" : ""}" data-answer="${i}" aria-pressed="${state.answers[state.idx]===i}">
                  <span class="q-letter">${String.fromCharCode(65 + i)}</span>${esc(opt)}
                </button>`).join("")}
            </div>
            <div class="exam-foot">
              <button class="btn btn-ghost btn-sm" data-prev ${state.idx === 0 ? "disabled" : ""}>${LF.icon("arrow-left")} Câu trước</button>
              <span class="tiny muted">Câu ${state.idx + 1} / ${total}</span>
              ${state.idx < total - 1
                ? `<button class="btn btn-primary btn-sm" data-next-q>Câu tiếp ${LF.icon("arrow-right")}</button>`
                : `<button class="btn btn-primary btn-sm" data-submit>${LF.icon("check")} Nộp bài</button>`}
            </div>
          </section>
          <aside class="exam-side">
            <div class="qnav-card">
              <h4>${LF.icon("grid")} Bảng câu hỏi</h4>
              <div class="qnav-grid">
                ${state.questions.map((_, i) => `<button class="${i === state.idx ? "current" : ""} ${state.answers[i] !== undefined ? "answered" : ""}" data-goto="${i}" ${i === state.idx ? 'aria-current="true"' : ""} aria-label="Câu ${i + 1}${state.answers[i] !== undefined ? ", đã trả lời" : ", chưa trả lời"}${state.flags[i] ? ", đã đánh dấu" : ""}">${state.flags[i]?"⚑":""}${i + 1}</button>`).join("")}
              </div>
              <p class="qnav-foot">Bấm số để chuyển câu. Hết giờ, hệ thống chấm các câu đã lưu.</p><button class="btn btn-soft btn-sm mt-16" data-submit>Nộp sớm</button>
            </div>
            <div class="qnav-card">
              <h4>${LF.icon("info")} Quy ước</h4>
              <p class="qnav-foot" style="margin-top:0">Mỗi câu đúng được 1 điểm. Câu trống tính sai. Đáp án và lời giải mở sau khi nộp.</p>
            </div>
          </aside>
        </div>
      </div>`;
  }


  function resultHTML() {
    const {total,correct,xp,repeats,expired}=state.result;
    const pct=Math.round(correct*100/total);
    const parts=new Map();
    const answers=state.questions.map((q,i)=>{
      const ok=state.answers[i]===q.answer;
      const part=parts.get(q.part)||{ok:0,total:0};
      part.total++;
      if(ok)part.ok++;
      parts.set(q.part,part);
      return {q,i,ok};
    });
    return `<div class="dash">
      <section class="exam-result">
        <div class="flex" style="justify-content:center">${LF.ui.ring(pct,{size:112,stroke:9,label:pct+"%",sub:"chính xác"})}</div>
        <h2>${esc(state.set.title)}</h2>
        <p class="tiny muted">${expired?"Đã hết giờ · ":""}Kết quả luyện tập, không quy đổi điểm chính thức.</p>
        ${online?`<p class="tiny muted" data-receipt>Máy chủ đã ghi nhận · ${localTime(state.finished)} (giờ Việt Nam) · Mã lượt ${esc(state.attempt.slice(0,8))}</p>`:""}
        <div class="result-stats">
          <div><b>${correct}/${total}</b><span>câu đúng</span></div>
          <div><b>${fmtTime(Math.max(0,state.finished-state.started)/1000)}</b><span>thời gian làm</span></div>
          <div><b>+${xp}</b><span>XP của lượt này</span></div>
        </div>
        <div class="flex gap-8 wrap mt-16" style="justify-content:center">${[...parts].map(([part,v])=>`<span class="pill pill-ghost">${esc(part)} · ${v.ok}/${v.total}</span>`).join("")}</div>
        <div class="result-actions">
          <button class="btn btn-primary" data-exam-retry>${LF.icon("rotate")} Làm lại</button>
          <button class="btn btn-ghost" data-exam-list>${LF.icon("arrow-left")} Danh sách đề</button>
          ${correct<total?'<a class="btn btn-soft" href="#/grammar">Ôn lỗi trong sổ</a>':""}
        </div>
      </section>
      <section class="card card-pad">
        <h3 class="section-title">Đáp án và lời giải</h3>
        <p class="section-sub">${total-correct} câu cần xem lại · Thời gian từng câu gồm cả lúc rời trang.</p>
        ${correct<total?`<button class="btn btn-soft btn-sm mt-16" data-only-errors aria-pressed="${!!state.onlyErrors}">${state.onlyErrors?"Hiện tất cả":"Chỉ xem câu sai"}</button>`:""}
        <div class="exam-review">
        ${answers.filter(x=>!state.onlyErrors||!x.ok).map(({q,i,ok})=>`<article class="row ${ok?"":"bad"}">
          <small>${ok?"Đúng":"Cần ôn"} · Câu ${i+1} · ${fmtTime(state.spent[i]/1000)}
          ${!ok&&repeats[i]?" · Đã sai ở "+repeats[i]+" lượt trước":""}</small>
          <p><b>${esc(q.prompt)}</b></p>
          ${q.passage?`<details><summary>Xem đoạn gốc</summary><p>${esc(q.passage)}</p></details>`:""}
          <p>Bạn chọn <b>${esc(q.options[state.answers[i]]||"Bỏ trống")}</b></p>
          ${ok?"":`<p>Đáp án đúng <b>${esc(q.options[q.answer])}</b></p>`}
          <p class="muted">${esc(q.explain)}</p>
        </article>`).join("")}
        </div>
      </section>
    </div>`;
  }

  function stop() {
    clearInterval(timerId);
    dialog?.close(); dialog=null;
    LF.speech.stop();
  }
  function paint(){
    if(!rootEl)return;
    if(state.screen==="session"){
      state.timeLeft=left();
      rootEl.innerHTML=sessionHTML();
      if(state.conflict || state.submitting || !state.timeLeft){
        rootEl.querySelectorAll("button:not([data-reload],[data-retry-save],[data-exam-exit])").forEach(b=>b.disabled=true);
      }
    }else if(state.screen==="list")rootEl.innerHTML=listHTML();
    else if(state.screen==="result")rootEl.innerHTML=resultHTML();
    else rootEl.innerHTML=`<section class="card card-pad"><p role="status">${esc(state.status||"Đang mở phòng luyện đề…")}</p>
      ${state.error?'<button class="btn btn-soft" data-reload>Thử lại</button>':""}</section>`;
  }
  function showResult(a,review=false){
    stop();
    state={...a,screen:"result"};
    if(!LF.drafts.read("exam-reviewed-"+a.attempt)){
      a.questions.forEach((q,i)=>{
        if(a.answers[i]!==q.answer)LF.store.saveMistake({
          id:"exam-"+a.set.id+"-"+i,kind:"exam",prompt:q.prompt,fix:q.options[q.answer],note:q.explain,route:"exams"
        });
      });
      LF.drafts.save("exam-reviewed-"+a.attempt,true);
    }
    if(!review && online){
      import("../../../../js/learning/member-progress.js").then(m=>m.publishOfficialMetrics(true)).catch(()=>{});
    }
    paint();
    window.scrollTo({top:0});
  }
  function tick() {
    if(state.screen!=="session" || state.conflict || state.submitting)return;
    const seconds=left();
    if(state.timeLeft!==seconds){
      state.timeLeft=seconds;
      const el=rootEl.querySelector("#examTimer");
      if(el){
        el.innerHTML=LF.icon("clock")+" "+fmtTime(seconds);
        el.classList.toggle("ok",seconds>60);
      }
    }
    if(!seconds)submitNow();
  }
  function begin(a){
    stop();
    state={...a,screen:"session",status:online?savedLabel(a.changed):"Đã lưu trên máy"};
    timerId=setInterval(tick,250);
    paint();
    tick();
  }

  // The preview has no account server. Keep its draft and grading local.
  function saveLocal(a){
    const now=Math.min(a.deadline,Date.now());
    a.spent[a.lastIndex]+=Math.max(0,now-a.changed);
    a.changed=now;
    a.lastIndex=a.idx;
    const saved=LF.drafts.save("exam",a);
    a.status=saved?"Đã lưu trên máy":"Chưa lưu được trên máy";
    paint();
  }
  function gradeLocal(a){
    const latest=LF.drafts.read("exam");
    if(latest?.attempt===a.attempt)a.answers=latest.answers;
    const finished=Math.min(Date.now(),a.deadline);
    a.spent[a.lastIndex]+=Math.max(0,finished-a.changed);
    const total=a.questions.length, correct=a.questions.filter((q,i)=>a.answers[i]===q.answer).length;
    const xp=Object.keys(a.answers).length===total?(a.set.tag==="IELTS"?40:30):0;
    const previous=LF.drafts.read("exam-history")||[];
    const repeats=a.questions.map(q=>previous.filter(h=>h.questions.some((old,i)=>old.prompt===q.prompt&&h.answers[i]!==old.answer)).length);
    const old=previous.find(h=>h.attempt===a.attempt);
    if(old)return showResult(old,true);
    const row={...a,finished,result:{correct,total,xp,repeats,expired:finished===a.deadline},title:a.set.title,total,correct};
    if(latest?.attempt===a.attempt)LF.drafts.save("exam",null);
    LF.drafts.save("exam-history",[row,...previous].slice(0,10));
    if(LF.drafts.read("exam-done")!==a.attempt){
      LF.drafts.save("exam-done",a.attempt);
      if(Object.keys(a.answers).length)LF.store.logTool("exam",xp,0);
    }
    showResult(row);
  }
  async function loadLocal(){
    const {examSets}=await import("../../../../js/domain/exam-bank.js");
    const d=LF.drafts.read("exam");
    const set=d?.set||examSets.find(s=>s.id===d?.id);
    const history=LF.drafts.read("exam-history")||[];
    return {catalog:examSets,history,count:Math.max(history.length,LF.store.getProgress()?.stats?.exam||0),
      attempt:set&&Number.isFinite(d.deadline)&&d.questions?.[d.idx]?{
        ...d,set,started:d.started||d.deadline-set.minutes*60000,changed:d.changed||Date.now(),flags:d.flags||{},
        spent:d.spent||d.questions.map(()=>0),lastIndex:d.idx
      }:null};
  }


  async function remote(data){
    const r=await fetch("/api/exams",{
      cache:"no-store",signal:AbortSignal.timeout(12000),
      ...(data?{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({...data,student}),keepalive:true}:{})
    });
    const res=await r.json();
    if(!r.ok||res.student!==student)throw Object.assign(new Error(res.error||"Tài khoản đã thay đổi. Hãy tải lại trang."),{status:r.ok?403:r.status});
    return res;
  }
  function sync(res){
    if(online)anchor=res.now-performance.now();
    if(res.catalog){
      catalog=res.catalog;
      LF.data.examSets=catalog;
      history=res.history;
      count=res.count;
    }
  }
  async function load(action){
    stop();
    const ref=state={screen:"loading"};
    paint();
    try{
      const res=online?await remote(action):await loadLocal();
      if(state!==ref||!rootEl)return;
      sync(res);
      const a=res.attempt;
      if(!a){
        // A successful submission can outlive its connection. On reload recover its receipt.
        const draft=online&&LF.drafts.read(pending);
        if(!action&&draft?.action==="submit"&&history.some(row=>row.attempt===draft.attempt)){
          return load({action:"review",attempt:draft.attempt});
        }
        state={screen:"list"};
        paint();
        return;
      }
      if(a.finished!=null){
        if(online&&LF.drafts.read(pending)?.attempt===a.attempt)LF.drafts.save(pending,null);
        return showResult(a,action?.action==="review");
      }
      begin(a);
      if(online){
        const d=LF.drafts.read(pending);
        // After a lost response only advance a local draft if its exact preceding
        // save matches the server. A different tab's edit must still win.
        const received=d?.previous&&d.revision+1===a.revision&&sameAnswers(d.previous,a);
        if(d?.attempt===a.attempt&&(d.revision===a.revision||received)&&left()&&a.questions[d.idx]&&d.answers&&d.flags){
          Object.assign(state,{idx:d.idx,flags:d.flags,answers:d.answers});
          queue(d.action==="submit");
        }
      }
    }catch(e){
      if(state!==ref||!rootEl)return;
      state={screen:"error",error:true,status:e.status?e.message:"Chưa mở được đề. Kiểm tra kết nối và thử lại."};
      paint();
    }
  }
  function start(set){
    if(online)return load({action:"start",setId:set.id});
    const questions=set.parts.flatMap(part=>part.questions.map(q=>({
      ...q,part:part.name,passage:q.passage||part.passage||"",audio:!!part.audio
    })));
    const now=Date.now();
    begin({attempt:crypto.randomUUID(),id:set.id,set,questions,idx:0,flags:{},answers:{},spent:questions.map(()=>0),
      started:now,deadline:now+set.minutes*60000,changed:now,lastIndex:0,finished:null});
    saveLocal(state);
  }
  const packet=a=>({action:a.submitting?"submit":"save",attempt:a.attempt,
    revision:a.revision,idx:a.idx,flags:a.flags,answers:a.answers});
  const sameAnswers=(x,y)=>x.idx===y.idx&&JSON.stringify(x.answers)===JSON.stringify(y.answers)
    && JSON.stringify(x.flags)===JSON.stringify(y.flags);
  const backup=a=>LF.drafts.save(pending,{...packet(a),writeId:a.writeId,previous:a.previous});
  function queue(submit=false){
    const a=state;
    if(!online)return submit?gradeLocal(a):saveLocal(a);
    a.submitting ||= submit;
    a.error=false;
    a.status=a.submitting?"Đang nộp bài…":"Đang lưu…";
    a.queued=true;
    a.writeId=crypto.randomUUID();
    a.localBackup=backup(a);
    paint();
    flush(a);
  }
  // Serialize autosaves, keeping the most recent edit while a request is in flight.
  async function flush(a){
    if(a.saving)return;
    a.saving=true;
    try{
      while(a.queued){
        a.queued=false;
        // A failed request may have reached SQLite. Replay its immutable payload
        // before sending newer answers based on the returned revision.
        const next=packet(a);
        if(a.previous && (a.previous.action!==next.action||!sameAnswers(a.previous,next)))a.queued=true;
        a.previous ||= structuredClone(next);
        const res=await remote(a.previous);
        a.previous=null;
        if(a!==state||!rootEl)return;
        sync(res);
        a.revision=res.attempt.revision;
        if(res.attempt.finished!=null){
          clearBackup(a);
          return showResult(res.attempt);
        }
        if(a.queued)a.localBackup=backup(a);
        else{
          clearBackup(a);
          a.status=savedLabel(res.attempt.changed);
          rootEl.querySelector("[data-save-status]").textContent=a.status;
        }
      }
    }catch(e){
      if(a!==state||!rootEl)return;
      a.conflict=[400,401,403,404,409].includes(e.status);
      a.discardOnReload=e.status===409||e.status===400;
      a.error=!a.conflict;
      a.status=e.status?e.message:(a.submitting?"Chưa xác nhận nộp bài. ":"Chưa đồng bộ. ")+
        (a.localBackup?"Đã giữ bản nháp trên máy. ":"Không lưu được bản nháp. Đừng đóng trang. ")+
        "Kết nối lại trước khi hết giờ.";
      paint();
    }finally{a.saving=false}
  }
  function submitNow(){
    if(state?.screen!=="session"||state.submitting||state.conflict)return;
    dialog?.close();dialog=null;
    queue(true);
  }
  function click(e){
    const t=e.target.closest("button");
    if(!t||t.disabled)return;
    const d=t.dataset;
    if("reload" in d){
      // Expiry or a session change is not consent to erase the original student's answers.
      if(state.discardOnReload)clearBackup(state);
      return load();
    }
    if("testSound" in d||"play" in d){
      const note=rootEl.querySelector("[data-sound-note]");
      note.textContent="Đang phát…";
      const text="play" in d?state.questions[state.idx].passage:"Can you hear this message clearly?";
      return LF.speech.speak(text,{onend:ok=>note.textContent=ok?"Đã phát xong.":"Chưa phát được. Kiểm tra loa và thử lại."});
    }
    if(state.screen==="list"){
      if("exam" in d)return start(catalog.find(s=>s.id===d.exam));
      if("review" in d)return online?load({action:"review",attempt:d.review}):showResult(history.find(h=>h.attempt===d.review),true);
    }
    if(state.screen==="result"){
      if("examList" in d)return load();
      if("examRetry" in d)return start(state.set);
      if("onlyErrors" in d){state.onlyErrors=!state.onlyErrors;paint()}
      return;
    }
    if(state.screen!=="session")return;
    if("examExit" in d){
      dialog=LF.ui.modal({title:"Rời phòng luyện đề?",subtitle:"Đồng hồ vẫn chạy. Mở lại Luyện đề để làm tiếp trước khi hết giờ.",
        actions:[{label:"Làm tiếp"},{label:"Thoát",class:"btn-primary",onClick:()=>LF.router.nav("dashboard")}]});
      return;
    }
    if("retrySave" in d)return queue(state.submitting);
    if(state.submitting||state.conflict)return;
    if(!left())return submitNow();
    if("submit" in d){
      const unanswered=state.questions.length-Object.keys(state.answers).length;
      const flagged=Object.values(state.flags).filter(Boolean).length;
      dialog=LF.ui.modal({title:"Nộp bài để xem kết quả?",
        subtitle:`Còn ${unanswered} câu trống và ${flagged} câu đánh dấu. Sau khi nộp, bạn không thể sửa đáp án.`,
        actions:[{label:"Làm tiếp"},{label:"Nộp bài",class:"btn-primary",onClick:submitNow}]});
      return;
    }
    if("mark" in d)state.flags[state.idx]=!state.flags[state.idx];
    else if("answer" in d)state.answers[state.idx]=Number(d.answer);
    else if("goto" in d)state.idx=Number(d.goto);
    else if("prev" in d)state.idx--;
    else if("nextQ" in d)state.idx++;
    else return;
    LF.speech.stop();
    queue();
    if("answer" in d||"mark" in d){
      const selector="answer" in d?`[data-answer="${d.answer}"]`:"[data-mark]";
      rootEl.querySelector(selector)?.focus({preventScroll:true});
    }else{
      const stage=rootEl.querySelector(".exam-stage");
      stage.focus({preventScroll:true});
      if(stage.getBoundingClientRect().top<60)stage.scrollIntoView({block:"start"});
    }
  }
  function render(){
    return '<p role="status">Đang mở phòng luyện đề…</p>';
  }
  function mount(root){
    rootEl=root;
    load();
    const reconnect=()=>{if(state?.screen==="session"&&state.error&&!state.conflict)queue(state.submitting)};
    window.addEventListener("online",reconnect);
    root.addEventListener("click",click);
    return {unmount(){
      stop();
      state=null;
      rootEl=null;
      root.removeEventListener("click",click);
      window.removeEventListener("online",reconnect);
    }};
  }
  return {render,mount};
})();

