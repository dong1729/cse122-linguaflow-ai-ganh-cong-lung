/* LinguaFlow — listening practice: audio MCQ + dictation */
LF.views = LF.views || {};

LF.views.listening = (function () {
  const { esc, similarity } = LF.util;
  const lesson = LF.data.listeningLesson;
  let state = null;

  function init() {
    state = { idx: 0, selected: null, checked: false, input: "", correct: 0, results: [], heard: [], rate: 1, read: false, phase: "lesson", score: 0, hint: false };
  }

  const wordCount = () => state.input.trim().split(/\s+/).filter(Boolean).length;

  function headerHTML() {
    return `
      <div class="practice-top">
        <button class="btn-icon" data-exit aria-label="Quay lại lộ trình">${LF.icon("arrow-left")}</button>
        <div class="practice-title">
          <span class="eyebrow"><span class="dot"></span>Luyện nghe · ${lesson.level}</span>
          <h2 role="heading" aria-level="1">${esc(lesson.title)}</h2>
        </div>
        <div class="practice-top-right">
          <span class="pill pill-primary">${LF.icon("bolt")} +${lesson.xp} XP</span>
          <button class="btn-icon" data-exit aria-label="Thoát bài học">${LF.icon("x")}</button>
        </div>
      </div>`;
  }

  function audioHTML(step) {
    return `
      <div class="audio-player">
        <button class="audio-play" data-audio aria-label="Phát đoạn ghi âm">${LF.icon("play")}</button>
        <div class="audio-wave" aria-hidden="true">
          ${Array.from({ length: 24 }, (_, i) => `<i style="--i:${i}"></i>`).join("")}
        </div>
        <div class="audio-meta">
          <b>${step.kind === "dictation" ? "Câu cần nghe" : "Đoạn hội thoại"}</b>
          <span>${state.heard[state.idx]?"Đã nghe trọn đoạn":"Cần nghe hết để tính lượt"}</span>
        </div>
      </div>
      <div class="flex items-center gap-12 wrap">
        <label>Tốc độ <select class="input" data-rate>${[.75,.9,1,1.1].map(r=>`<option ${r===state.rate?"selected":""} value="${r}">${r}×</option>`).join("")}</select></label>
        <button class="btn btn-ghost" data-read>${state.read?"Ẩn bản chữ":"Chỉ đọc · không tính lượt nghe"}</button>
      </div>
      ${state.read?`<p class="transcript-box">${esc(step.audio)}</p>`:""}`;
  }

  function stepHTML() {
    const step = lesson.steps[state.idx];
    const total = lesson.steps.length;
    const isMcq = step.kind === "mcq";
    const pct = Math.round((state.idx / total) * 100);

    const opts = isMcq ? `
      <div class="pl-options">
        ${step.options.map((o, i) => {
          const letter = String.fromCharCode(65 + i);
          const isRight = i === step.answer;
          const cls = state.checked
            ? (isRight ? "right" : state.selected === i ? "wrong" : "")
            : (state.selected === i ? "sel" : "");
          return `<button class="pl-option ${cls}" data-opt="${i}" ${state.checked ? "disabled" : ""}>
            <span class="pl-letter">${letter}</span>${esc(o)}
            ${state.checked && isRight ? `<span class="pl-check">${LF.icon("check")}</span>` : ""}
            ${!state.checked && state.selected === i ? `<span class="pl-check">${LF.icon("check")}</span>` : ""}
          </button>`;
        }).join("")}
      </div>` : `
      <div class="dictation">
        <textarea class="textarea" id="dictInput" placeholder="Gõ lại câu bạn nghe được…" aria-label="Câu bạn nghe được" ${state.checked ? "disabled" : ""}>${esc(state.input)}</textarea>
        <div class="dictation-meta">
          <span>${state.checked ? "Đã kiểm tra" : "Không cần gõ dấu câu hoàn hảo"}</span>
          <span data-word-count>${wordCount()} từ</span>
        </div>
      </div>`;

    const feedback = state.checked ? feedbackHTML(step) : "";

    return `
      <div class="practice">
        ${headerHTML()}
        <div class="practice-progress">
          <span class="tiny bold nowrap">Câu ${state.idx + 1}/${total}</span>
          <div class="progress sm"><span style="width:${pct}%"></span></div>
          <span class="pill pill-ghost pill-sm">${LF.icon("headphones")} Nghe hiểu</span>
        </div>
        <div class="practice-stage">
          <div class="practice-card card">
            <div class="practice-card-top">
              <span class="pill pill-primary pill-sm">${esc(step.chip)}</span>
              <span class="tiny muted">${state.idx + 1} / ${total}</span>
            </div>
            <p class="practice-instruction" ${state.checked ? "" : 'tabindex="-1" data-landing'}>${esc(step.instruction)}</p>
            ${audioHTML(step)}
            ${isMcq
              ? `<p class="pl-prompt">${esc(step.question)}</p>`
              : `<p class="tiny muted mb-8">Nghe và viết lại chính xác câu bạn nghe được:</p>`}
            ${opts}
            ${feedback}
            <div class="practice-foot">
              <button class="btn btn-ghost btn-sm" data-hint>${LF.icon("lightbulb")} Gợi ý</button>
              ${state.checked
                ? `<button class="btn btn-primary" data-next data-landing>${state.idx + 1 >= total ? "Xem kết quả" : "Câu tiếp theo"} ${LF.icon("arrow-right")}</button>`
                : `<button class="btn btn-primary" data-check data-label="Kiểm tra">${LF.icon("check")} Kiểm tra</button>`}
            </div>
            ${state.hint ? `<p class="hint-box">${LF.icon("info")} ${esc(step.hint)}</p>` : ""}
          </div>
          ${asideHTML(step, total)}
        </div>
      </div>`;
  }

  function feedbackHTML(step) {
    if (step.kind === "mcq") {
      const right = state.selected === step.answer;
      const correctText = step.options[step.answer];
      return `
        <div class="fb ${right ? "ok" : "bad"}">
          ${LF.icon(right ? "check" : "info")}
          <div>
            <b>${right ? "Chính xác!" : "Chưa đúng — đáp án là “" + esc(correctText) + "”."}</b>
            <div>${esc(step.explain)}</div>
          </div>
        </div>`;
    }
    const pass = state.score >= 80;
    return `
      <div class="fb ${pass ? "ok" : "bad"}">
        ${LF.icon(pass ? "check" : "info")}
        <div>
          <b>Độ khớp ${state.score}% ${pass ? "— tốt lắm!" : "— nghe lại một lần nhé."}</b>
          <div><span class="muted">Đáp án: </span>“${esc(step.answer)}”</div>
          <div class="mt-4">${esc(step.explain)}</div>
        </div>
      </div>`;
  }

  function asideHTML(step, total) {
    const isMcq = step.kind === "mcq";
    return `
      <aside class="practice-aside">
        <div class="aside-card">
          <h4>Bài học hôm nay</h4>
          <ul>
            <li>${LF.icon("headphones")} <span>${total} câu nghe theo ngữ cảnh thật</span></li>
            <li>${LF.icon("target")} <span>Trình độ ${lesson.level} · ${lesson.xp} XP</span></li>
            <li>${LF.icon("rotate")} <span>Nghe lại không giới hạn số lần</span></li>
          </ul>
        </div>
        <div class="aside-card">
          <h4>Mẹo nghe hiệu quả</h4>
          <ul>
            <li>${LF.icon("volume")} <span>Nghe cả câu trước, đừng dừng ở từng từ.</span></li>
            <li>${LF.icon("message")} <span>Chú ý từ nối: “and”, “but”, “so”.</span></li>
            <li>${LF.icon("translate")} <span>Nghe lại lần hai để bắt chi tiết số liệu.</span></li>
          </ul>
        </div>
        <div class="aside-card">
          <h4>Lời thoại</h4>
          ${state.checked||state.hint||state.read
            ? `<div class="transcript-box">${esc(step.audio)}</div>`
            : `<div class="transcript-locked">${LF.icon("lock")} Mở sau khi bạn kiểm tra đáp án</div>`}
        </div>
      </aside>`;
  }

  function resultHTML() {
    const total = lesson.steps.length;
    const pct = Math.round((state.correct / total) * 100);
    return `
      <div class="practice">
        ${headerHTML()}
        <div class="result-card card">
          ${LF.ui.ring(pct, { size: 128, stroke: 10, label: `${state.correct}/${total}`, sub: "câu đúng" })}
          <span class="eyebrow mt-12"><span class="dot"></span>${state.saved?"Hoàn thành bài nghe":"Luyện với bản chữ"}</span>
          <h2 class="display" tabindex="-1" data-landing>${pct === 100 ? "Tuyệt vời — bạn nghe rất tốt!" : pct >= 66 ? "Bạn đã bắt được ý chính." : "Cần thêm một lượt luyện nữa."}</h2>
          <p class="muted small">${state.saved?"Đã ghi lượt nghe trên máy.":"Bạn cần nghe hết từng đoạn để ghi lượt nghe. Bạn vẫn có thể ôn các câu bên dưới."}</p>
          <div class="result-stats">
            <div><b>${state.correct}/${total}</b><span>câu đúng</span></div>
            <div><b>+${state.saved?lesson.xp:0}</b><span>XP luyện tập</span></div>
            <div><b>80%</b><span>ngưỡng chép đúng</span></div>
          </div>
          <ul class="result-list">
            ${lesson.steps.map((s, i) => `
              <li class="${state.results[i] ? "" : "bad"}">
                ${LF.icon(state.results[i] ? "check" : "rotate")}
                <span>${esc(s.chip)} — ${esc(s.kind === "mcq" ? s.question : "Chép chính tả")}</span>
                <button class="btn btn-ghost" data-replay="${i}">Nghe lại</button>
              </li>`).join("")}
          </ul>
          <div class="result-actions">
            <button class="btn btn-primary" data-go-path>${LF.icon("map")} Tiếp tục lộ trình</button>
            <button class="btn btn-outline" data-retry>${LF.icon("rotate")} Luyện lại</button>
            <a class="btn btn-ghost" href="#/speak">${LF.icon("mic")} Chuyển sang luyện nói</a>
          </div>
        </div>
      </div>`;
  }

  function draw(root) {
    LF.ui.keepFocus(root, () => { root.innerHTML = state.phase === "result" ? resultHTML() : stepHTML(); });
  }

  function finish(root) {
    if(state.phase!=="lesson"||!state.checked)return;
    LF.speech.stop();
    state.phase = "result";
    state.saved=lesson.steps.every((_,i)=>state.heard[i])&&Boolean(LF.store.finishActivity("listen", lesson.xp, 5));
    if(!state.saved){draw(root);return}
    if (LF.shell) LF.shell.refresh();
    LF.ui.sfx("reward");
    setTimeout(() => LF.ui.confetti(90), 150);
    LF.ui.toast(`Hoàn thành bài nghe · +${lesson.xp} XP`, { type: "reward", icon: "headphones" });
    draw(root);
  }

  function render() {
    init();
    return `<div class="practice-wrap"></div>`;
  }

  function mount(root) {
    draw(root);

    root.addEventListener("change",e=>{
      if(!e.target.matches("[data-rate]"))return;
      state.rate=Number(e.target.value);LF.speech.stop();
      root.querySelector(".audio-player")?.classList.remove("playing");
    });
    root.addEventListener("input", (e) => {
      if (e.target?.id !== "dictInput") return;
      state.input = e.target.value;
      root.querySelector("[data-word-count]").textContent = wordCount() + " từ";
    });

    root.addEventListener("click", (e) => {
      const t = e.target;
      if (t.closest("[data-exit]")) {
        LF.speech.stop();
        LF.router.nav("path");
        return;
      }
      const replay=t.closest("[data-replay]");
      if(replay){LF.speech.speak(lesson.steps[Number(replay.dataset.replay)].audio,{rate:state.rate});return}
      if(t.closest("[data-read]")){state.read=!state.read;draw(root);return}
      if (t.closest("[data-audio]")) {
        const step = lesson.steps[state.idx];
        const player = root.querySelector(".audio-player");
        if (player) player.classList.add("playing");
        LF.ui.sfx("tap");
        LF.speech.speak(step.audio, {
          rate: state.rate,
          onend: (played) => {
            if(lesson.steps[state.idx]!==step||state.phase!=="lesson")return;
            if(played)state.heard[state.idx]=true;
            root.querySelector(".audio-player")?.classList.remove("playing");
            const note=root.querySelector(".audio-meta span");
            if(note)note.textContent=played?"Đã nghe trọn đoạn":"Chưa phát được. Bạn có thể chọn Chỉ đọc.";
          }
        });
        return;
      }
      if (t.closest("[data-hint]")) {
        state.hint = !state.hint;
        draw(root);
        return;
      }
      const opt = t.closest("[data-opt]");
      if (opt) {
        if (state.checked) return;
        state.selected = Number(opt.dataset.opt);
        LF.ui.sfx("tap");
        draw(root);
        return;
      }
      if (t.closest("[data-check]") && !state.checked) {
        const step = lesson.steps[state.idx];
        let ok = false;
        if (step.kind === "mcq") {
          if (state.selected == null) { LF.ui.toast("Hãy chọn một đáp án trước nhé.", { icon: "info" }); return; }
          ok = state.selected === step.answer;
        } else {
          const input = state.input.trim();
          if (!input) { LF.ui.toast("Hãy nghe và gõ lại câu bạn nghe được.", { icon: "info" }); return; }
          state.score = similarity(input, step.answer);
          ok = state.score >= 80;
        }
        state.results[state.idx] = ok;
        if (ok) { state.correct++; LF.ui.sfx("correct"); }
        else LF.ui.sfx("wrong");
        state.checked = true;
        draw(root);
        return;
      }
      if (t.closest("[data-next]") && state.checked) {
        if (state.idx + 1 >= lesson.steps.length) { finish(root); return; }
        state.idx += 1;
        state.selected = null;
        state.checked = false;
        state.input = "";
        state.score = 0;
        state.read=false;
        state.hint = false;
        LF.speech.stop();
        draw(root);
        return;
      }
      if (t.closest("[data-retry]")) {
        init();
        draw(root);
        return;
      }
      if (t.closest("[data-go-path]")) LF.router.nav("path");
    });
  }

  function unmount() {
    LF.speech.stop();
    LF.speech.stopRecognition();
  }

  return { render, mount, unmount };
})();