/* LinguaFlow — speaking practice: model audio, mic scoring, word diff */
LF.views = LF.views || {};

LF.views.speaking = (function () {
  const { esc, similarity } = LF.util;
  const sentences = LF.data.speakingSentences;
  let state = null;

  function init() {
    state = {
      idx: 0, phase: "ready", transcript: "", interim: "",
      score: 0, results: [], manual: [],
      rec: null
    };
  }

  function stopAll() {
    if (state.rec) { try { state.rec.stop(); } catch (e) {} state.rec = null; }
    LF.speech.stopRecognition();
    LF.speech.stop();
  }

  function headerHTML() {
    return `
      <div class="practice-top">
        <button class="btn-icon" data-exit aria-label="Quay lại lộ trình">${LF.icon("arrow-left")}</button>
        <div class="practice-title">
          <span class="eyebrow"><span class="dot"></span>Luyện nói · Phản xạ</span>
          <h2 role="heading" aria-level="1">Nói to, nhận phản hồi tức thì</h2>
        </div>
        <div class="practice-top-right">
          <span class="pill pill-primary">${LF.icon("bolt")} +20–30 XP</span>
          <button class="btn-icon" data-exit aria-label="Thoát bài học">${LF.icon("x")}</button>
        </div>
      </div>`;
  }

  function progressHTML() {
    const pct = Math.round((state.idx / sentences.length) * 100);
    return `
      <div class="practice-progress">
        ${sentences.map((s, i) => `
          <span class="sp-dot ${i < state.idx ? "done" : ""} ${i === state.idx ? "current" : ""}">${i < state.idx ? LF.icon("check") : i + 1}</span>`).join("")}
        <div class="progress sm"><span style="width:${pct}%"></span></div>
        <span class="pill pill-ghost pill-sm">${LF.icon("mic")} ${state.idx + 1}/${sentences.length}</span>
      </div>`;
  }

  function wordDiffHTML(target) {
    const spoken = new Set(LF.util.plainWords(state.transcript));
    return target.split(/\s+/).map(w => {
      const n = LF.util.plainWords(w)[0];
      return `<span class="${n && spoken.has(n) ? "got" : "miss"}">${esc(w)}</span>`;
    }).join(" ");
  }

  function tipFor(score) {
    if (score >= 90) return { title: "Rất tốt!", text: "Các từ khớp tốt với câu mẫu. Chưa đánh giá được trọng âm." };
    if (score >= 75) return { title: "Khá tốt", text: "Một vài từ chưa khớp. Nghe lại mẫu và nhấn mạnh các từ được tô đậm trong câu." };
    if (score >= 50) return { title: "Cần luyện thêm", text: "Hãy nghe câu mẫu ở tốc độ chậm, chia câu thành 2–3 cụm rồi ghép lại." };
    return { title: "Đừng nản", text: "Thử nghe mẫu 2 lần, đọc nhẩm theo rồi nói to. Micro ở gần miệng sẽ giúp nhận diện tốt hơn." };
  }

  function readyHTML() {
    const s = sentences[state.idx];
    return `
      <div class="practice">
        ${headerHTML()}
        ${progressHTML()}
        <div class="practice-stage">
          <div class="speak-card card">
            <span class="pill pill-violet speak-focus">${LF.icon("target")} ${esc(s.focus)}</span>
            <h2 class="speak-sentence">${esc(s.text)}</h2>
            <div class="speak-ipa">${esc(s.ipa)}</div>
            <div class="speak-vi">${esc(s.vi)}</div>
            <div class="speak-controls">
              <button class="btn btn-outline" data-model>${LF.icon("volume")} Nghe câu mẫu</button>
              <button class="mic-btn" data-mic data-landing aria-label="Bắt đầu nói">${LF.icon("mic")}</button>
              <button class="btn btn-ghost" data-listen-note>${LF.icon("headphones")} Cách chấm điểm</button>
            </div>
            <p class="tiny muted">Micro dùng nhận dạng của trình duyệt, có thể gửi âm thanh đến dịch vụ của trình duyệt. LinguaFlow chỉ so khớp từ.</p>
            <div class="speak-tip">${LF.icon("lightbulb")}<span>${esc(s.tip)}</span></div>
            <button class="btn btn-outline" data-self>Đã tự đọc</button>
            <p class="tiny muted">Tự đọc hoặc gõ lại để luyện từ. Chỉ nhận thưởng thêm khi cả bài có kết quả từ micro.</p>
            <details class="speak-manual">
              <summary>Không dùng được micro? Gõ câu bạn đã nói</summary>
              <div class="speak-fallback">
                <input class="input" id="speakManual" placeholder="Nhập câu bạn vừa nói…" aria-label="Câu bạn vừa nói">
                <button class="btn btn-soft btn-sm" data-score-manual>${LF.icon("check")} So khớp</button>
              </div>
            </details>
          </div>
          ${asideHTML()}
        </div>
      </div>`;
  }

  function recordingHTML() {
    const s = sentences[state.idx];
    return `
      <div class="practice">
        ${headerHTML()}
        ${progressHTML()}
        <div class="practice-stage">
          <div class="speak-card card">
            <span class="pill pill-accent speak-focus">${LF.icon("mic")} Đang ghi âm</span>
            <h2 class="speak-sentence">${esc(s.text)}</h2>
            <div class="speak-ipa">${esc(s.ipa)}</div>
            <div class="speak-controls">
              <button class="mic-btn recording" data-stop data-landing aria-label="Dừng ghi âm">${LF.icon("pause")}</button>
            </div>
            <p class="tiny muted">Nói to, rõ và giữ micro cách miệng khoảng 20 cm.</p>
            <div class="speak-transcript">
              <span class="speak-interim">${esc(state.interim || "Đang nghe bạn nói…")}</span>
            </div>
            <div class="result-actions">
              <button class="btn btn-primary" data-stop>${LF.icon("pause")} Tôi đã nói xong</button>
            </div>
          </div>
          ${asideHTML()}
        </div>
      </div>`;
  }

  function scoredHTML() {
    const s = sentences[state.idx];
    const tip = tipFor(state.score);
    return `
      <div class="practice">
        ${headerHTML()}
        ${progressHTML()}
        <div class="practice-stage">
          <div class="speak-card card">
            <span class="pill ${state.score >= 75 ? "pill-primary" : "pill-sun"} speak-focus">${LF.icon(state.score >= 75 ? "award" : "target")} ${tip.title}</span>
            <h2 class="speak-sentence">${esc(s.text)}</h2>
            <div class="score-hero">
              ${LF.ui.ring(state.score, { size: 108, stroke: 9, label: state.score + "%", sub: "khớp từ" })}
              <div class="grow">
                <b class="small">${state.manual[state.idx]?"Bạn đã gõ":"Máy nghe được"}</b>
                <p class="small muted">${esc(state.transcript || "(không nhận được giọng nói)")}</p>
                <div class="speak-diff">
                  <span class="tiny muted">Từ khớp được tô màu:</span>
                  <div class="word-diff">${wordDiffHTML(s.text)}</div>
                </div>
              </div>
            </div>
            <div class="speak-tip">${LF.icon("lightbulb")}<span><b>${tip.title}:</b> ${tip.text}</span></div>
            <div class="result-actions">
              <button class="btn btn-outline" data-model>${LF.icon("volume")} Nghe mẫu</button>
              <button class="btn btn-ghost" data-again>${LF.icon("rotate")} Nói lại</button>
              <button class="btn btn-primary" data-speak-next data-landing>${state.idx + 1 >= sentences.length ? "Xem kết quả" : "Câu tiếp theo"} ${LF.icon("arrow-right")}</button>
            </div>
          </div>
          ${asideHTML()}
        </div>
      </div>`;
  }

  function asideHTML() {
    return `
      <aside class="practice-aside">
        <div class="aside-card">
          <h4>Buổi luyện gồm</h4>
          <ul>
            <li>${LF.icon("mic")} <span>3 câu theo tình huống thực tế</span></li>
            <li>${LF.icon("chart")} <span>Phản hồi độ khớp từng từ</span></li>
            <li>${LF.icon("award")} <span>XP thưởng khi điểm trung bình cao</span></li>
          </ul>
        </div>
        <div class="aside-card">
          <h4>Điểm của bạn</h4>
          ${state.results.length
            ? state.results.map((r, i) => `
              <div class="seen-word"><b>Câu ${i + 1}</b><span>${r == null ? "Tự đọc" : r + "%"}</span></div>`).join("")
            : `<p class="seen-empty">Chưa có câu nào được chấm.</p>`}
        </div>
        <div class="aside-card">
          <h4>Lưu ý</h4>
          <p class="seen-empty">Bản demo chấm dựa trên độ khớp văn bản từ trình duyệt, không phải điểm phát âm chuyên sâu. Hãy dùng tai nghe để nhận diện tốt hơn.</p>
        </div>
      </aside>`;
  }

  function summarize(scores, manual) {
    const graded=scores.filter((score,i)=>Number.isFinite(score)&&!manual[i]);
    const avg=graded.length?Math.round(graded.reduce((a,b)=>a+b,0)/graded.length):null;
    const complete=graded.length===scores.length&&graded.length>0;
    return {avg, xp:20+(complete?(avg>=85?10:avg>=70?5:0):0)};
  }

  function resultHTML() {
    const {avg,xp}=summarize(state.results,state.manual);
    return `
      <div class="practice">
        ${headerHTML()}
        <div class="result-card card">
          ${avg==null?"":LF.ui.ring(avg, { size: 128, stroke: 10, label: avg + "%", sub: "khớp từ qua mic" })}
          <span class="eyebrow mt-12"><span class="dot"></span>Hoàn thành luyện nói</span>
          <h2 class="display" tabindex="-1" data-landing>${avg >= 85 ? "Câu trả lời khớp rất tốt!" : avg >= 70 ? "Bạn đang tiến bộ đều." : "Đã luyện xong — tiếp tục nào."}</h2>
          <p class="muted small">Mỗi lần nói to là một lần phản xạ được hình thành. Nghe lại câu mẫu ngay sau khi nói giúp bạn chỉnh âm nhanh hơn.</p>
          <div class="result-stats">
            <div><b>${sentences.length}</b><span>câu đã nói</span></div>
            <div><b>${avg==null?"Tự luyện":avg+"%"}</b><span>${avg==null?"chưa đo giọng":"khớp từ qua mic"}</span></div>
            <div><b>+${xp}</b><span>XP nhận được</span></div>
          </div>
          <ul class="result-list">
            ${sentences.map((s, i) => `
              <li class="${state.results[i] >= 70 ? "" : "bad"}">
                ${LF.icon(state.results[i] >= 70 ? "check" : "mic")}
                <span>“${esc(s.text)}” — <b>${state.manual[i]?"Tự luyện":state.results[i]+"%"}</b></span>
              </li>`).join("")}
          </ul>
          <div class="result-actions">
            <button class="btn btn-primary" data-go-path>${LF.icon("map")} Tiếp tục lộ trình</button>
            <button class="btn btn-outline" data-retry>${LF.icon("rotate")} Luyện lại</button>
            <a class="btn btn-ghost" href="#/chat">${LF.icon("message")} Hội thoại cùng AI</a>
          </div>
        </div>
      </div>`;
  }

  function draw(root) {
    LF.ui.keepFocus(root, () => {
      if (state.phase === "result") root.innerHTML = resultHTML();
      else if (state.phase === "recording") root.innerHTML = recordingHTML();
      else if (state.phase === "scored") root.innerHTML = scoredHTML();
      else root.innerHTML = readyHTML();
    });
  }

  function finish(root) {
    if(state.phase!=="scored")return;
    const {xp}=summarize(state.results,state.manual);
    state.phase = "result";
    LF.store.finishActivity("speak", xp, 5);
    if (LF.shell) LF.shell.refresh();
    LF.ui.sfx("reward");
    setTimeout(() => LF.ui.confetti(90), 150);
    LF.ui.toast(`Hoàn thành luyện nói · +${xp} XP`, { type: "reward", icon: "mic" });
    draw(root);
  }

  function scoreSentence(root, text, typed=false) {
    if (typed && !String(text || "").trim()) {
      // Giữ khung gõ đang mở, vẽ lại sẽ đóng khung và mất con trỏ.
      LF.ui.toast("Hãy gõ câu bạn vừa nói.", { icon: "info" });
      root.querySelector("#speakManual")?.focus();
      return;
    }
    const target = sentences[state.idx].text;
    state.transcript = String(text || "").trim();
    if (!state.transcript) {
      LF.ui.toast("Không nhận được giọng nói. Hãy thử lại hoặc gõ câu bạn đã nói.", { icon: "info" });
      state.phase = "ready";
      draw(root);
      return;
    }
    state.score = similarity(state.transcript, target);
    state.results[state.idx] = state.score;
    state.manual[state.idx]=typed;
    state.phase = "scored";
    LF.ui.sfx(state.score >= 70 ? "correct" : "tap");
    draw(root);
  }

  let stopTimer;
  function startRecording(root) {
    clearTimeout(stopTimer);
    LF.speech.stop();
    if (!LF.speech.recognitionAvailable()) {
      return manual(root, "Thiết bị chưa hỗ trợ nhận giọng. Hãy tự đọc rồi gõ câu vừa nói.");
    }
    state.phase = "recording";
    state.interim = "";
    draw(root);
    state.rec = LF.speech.listen({
      onInterim: (txt) => {
        state.interim = txt;
        const el = root.querySelector(".speak-interim");
        if (el) el.textContent = txt || "Đang nghe bạn nói…";
      },
      onEnd: (finalText) => {
        state.rec = null;
        if (state.phase === "recording") scoreSentence(root, finalText);
      },
      onError: (err) => {
        state.rec = null;
        if (state.phase !== "recording") return;
        manual(root, err === "not-allowed" ? "Chưa được cấp quyền micro. Bạn có thể gõ câu để so khớp." : "Không nhận được giọng. Hãy thử gõ câu.");
      }
    });
    if (!state.rec?.supported && state.phase === "recording") manual(root, "Hãy gõ câu vừa nói.");
  }

  function manual(root,message) {
    state.phase = "ready";
    draw(root);
    root.querySelector(".speak-manual").open=true;
    root.querySelector("#speakManual").focus();
    LF.ui.toast(message, { icon: "mic" });
  }

  function stopRecording(root) {
    if (state.rec) {
      try { state.rec.stop(); } catch (e) {}
      state.rec = null;
      stopTimer = setTimeout(() => { if (state.phase === "recording") scoreSentence(root, state.interim || ""); }, 1500);
    } else if (state.phase === "recording") {
      scoreSentence(root, state.interim || "");
    }
  }

  function render() {
    init();
    return `<div class="practice-wrap"></div>`;
  }

  let onHide;
  function mount(root) {
    onHide=()=>{
      if(!document.hidden)return;
      const active=state.phase==="recording";
      if(active)state.phase="ready";
      stopAll();
      if(active)draw(root);
    };
    document.addEventListener("visibilitychange",onHide);
    draw(root);
    root.addEventListener("click", (e) => {
      if (e.target.closest("[data-exit]")) { stopAll(); LF.router.nav("path"); return; }
      if (e.target.closest("[data-model]")) {
        LF.ui.sfx("tap");
        LF.speech.speak(sentences[state.idx].text, { rate: 0.9 });
        return;
      }
      if (e.target.closest("[data-listen-note]")) {
        LF.ui.modal({
          eyebrow: "Cách chấm điểm",
          title: "Bạn được chấm như thế nào?",
          body: `<div class="small muted" style="line-height:1.7">
            <p>LinguaFlow so khớp câu bạn nói với câu mẫu để tính <b>độ khớp</b> (0–100%). Hệ thống hiển thị những từ chưa khớp để bạn biết cần luyện ở đâu.</p>
            <p class="mt-12">Điểm ≥ 85% nhận thêm <b>+10 XP</b>, từ 70% nhận <b>+5 XP</b>. Đây là bản demo nhận diện giọng nói của trình duyệt, chưa phải chấm ngữ âm chuyên sâu.</p>
          </div>`,
          actions: [{ label: "Đã hiểu", class: "btn-primary" }]
        });
        return;
      }
      if (e.target.closest("[data-mic]")) { startRecording(root); return; }
      if (e.target.closest("[data-stop]")) { stopRecording(root); return; }
      if (e.target.closest("[data-again]")) {
        state.phase = "ready";
        state.transcript = "";
        
        draw(root);
        return;
      }
      if (e.target.closest("[data-score-manual]")) {
        const input = root.querySelector("#speakManual");
        scoreSentence(root, input ? input.value : "",true);
        return;
      }
      if (e.target.closest("[data-self]")) {
        state.results[state.idx]=null;
        state.manual[state.idx]=true;
        state.phase="scored";
      }
      if (e.target.closest("[data-speak-next],[data-self]") && state.phase==="scored") {
        if (state.idx + 1 >= sentences.length) { finish(root); return; }
        state.idx += 1;
        state.phase = "ready";
        state.transcript = "";
        state.interim = "";
        
        LF.speech.stop();
        draw(root);
        return;
      }
      if (e.target.closest("[data-retry]")) {
        init();
        draw(root);
        return;
      }
      if (e.target.closest("[data-go-path]")) LF.router.nav("path");
    });

    root.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.isComposing && e.target.id === "speakManual") {
        e.preventDefault();
        scoreSentence(root, e.target.value,true);
      }
    });
  }

  function unmount() {
    document.removeEventListener("visibilitychange",onHide);
    state.phase="exit";
    stopAll();
  }

  return { render, mount, unmount, summarize };
})();