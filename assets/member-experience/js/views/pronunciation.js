/* LinguaFlow — pronunciation: IPA map, 3 speeds, record & compare */
LF.views = LF.views || {};

LF.views.pronunciation = (function () {
  const { esc } = LF.util;
  let active = null;
  let completed = [];
  let recWord = null;
  let recBusy = false;
  let recording = null;
  let recResult = null;
  let rootEl = null;

  function libraryHTML() {
    return `
      <div class="dash">
        <section class="card card-pad">
          <div class="section-head">
            <div>
              <a class="btn btn-primary" href="student-pronunciation.html">Luyện 44 âm IPA →</a>
              <h3 class="section-title mt-16" tabindex="-1" data-landing>Bảng âm cần luyện</h3>
              <p class="section-sub">Chọn một âm, nghe mẫu ở 3 tốc độ rồi ghi âm để so sánh.</p>
            </div>
            <span class="pill pill-primary pill-sm">${LF.icon("volume")} IPA</span>
          </div>
          <label class="small">Tìm âm hoặc từ mẫu
            <input class="input" data-find-sound type="search" placeholder="ship, sheep, /ɪ/…" />
          </label>
          <p role="status" data-empty-sound hidden>Chưa có âm phù hợp. <button class="btn btn-ghost" data-clear-sound>Xóa lọc</button></p>
          <div class="ipa-grid mt-16">
            ${LF.data.pronunciationGroups.map(g => `
              <button class="ipa-card" data-sound="${g.id}" data-vocab="${esc(g.words.map(w=>w.word).join(" "))}">
                <span class="tiny">${esc(g.group)}</span>
                <b>${esc(g.ipa)}</b>
                <span>${esc(g.title)}</span>
              </button>`).join("")}
          </div>
        </section>
        <section class="card card-pad">
          <div class="flex items-center gap-12 wrap">
            <span class="icon-tile sun">${LF.icon("lightbulb")}</span>
            <div class="grow">
              <b class="small">Mẹo nghe trước khi nói</b>
              <p class="tiny muted">Nghe một từ 3 lần ở tốc độ chậm, vừa, nhanh. Bắt chước ngữ điệu thay vì đọc từng chữ.</p>
            </div>
            <a class="btn btn-outline btn-sm" href="#/speak">${LF.icon("mic")} Luyện câu dài</a>
          </div>
        </section>
      </div>`;
  }

  function mouthSVG(group) {
    return `
      <svg viewBox="0 0 200 150" fill="none" aria-hidden="true">
        <ellipse cx="100" cy="78" rx="72" ry="58" fill="var(--bg-soft)" stroke="var(--line-strong)" stroke-width="1.5"/>
        <rect x="62" y="40" width="76" height="16" rx="5" fill="var(--card)" stroke="var(--line-strong)"/>
        <path d="M70 52h60" stroke="var(--line-strong)" stroke-width="5" stroke-linecap="round"/>
        <rect x="60" y="104" width="80" height="14" rx="6" fill="var(--card)" stroke="var(--line-strong)"/>
        <path d="M72 104h56" stroke="var(--line-strong)" stroke-width="5" stroke-linecap="round"/>
        <path d="M100 76c-16 0-26 10-24 20 10 6 34 6 46-2 2-10-6-18-22-18Z" fill="var(--primary-soft)" stroke="var(--primary)" stroke-width="2"/>
        <circle cx="100" cy="88" r="3" fill="var(--primary)"/>
        <text x="100" y="140" text-anchor="middle" font-size="10" font-weight="700" fill="var(--faint)">${esc(group)}</text>
      </svg>`;
  }

  function detailHTML(g) {
    const done = completed.includes(g.id);
    return `
      <div class="dash">
        <button class="btn btn-ghost btn-sm" data-pron-back style="align-self:flex-start">${LF.icon("arrow-left")} Bảng âm</button>
        <section class="sound-detail">
          <div class="sound-main">
            <div class="sound-head">
              <span class="icon-tile">${LF.icon("volume")}</span>
              <div class="grow">
                <span class="eyebrow" style="margin-bottom:3px">${esc(g.group)}</span>
                <h3 tabindex="-1" data-landing>${esc(g.title)}</h3>
                <span class="ipa-big">${esc(g.ipa)}</span>
              </div>
              ${done ? `<span class="pill pill-success pill-sm">${LF.icon("check")} Đã luyện</span>` : ""}
            </div>
            <p class="sound-explain">${esc(g.mouth)}</p>
            <div class="sound-warn">${LF.icon("alert")}<span>${esc(g.viHint)}</span></div>
            <div class="word-pron-list">
              ${g.words.map((w, i) => `
                <div class="word-pron-row">
                  <div class="w">
                    <b>${esc(w.word)}</b>
                    <span>${esc(w.ipa)} · ${esc(w.vi)}</span>
                  </div>
                  <div class="speed-btns" role="group" aria-label="Tốc độ đọc">
                    <button data-say="${esc(w.word)}" data-rate="0.6" title="Chậm">0,6×</button>
                    <button data-say="${esc(w.word)}" data-rate="0.85" title="Vừa">0,85×</button>
                    <button data-say="${esc(w.word)}" data-rate="1.1" title="Nhanh">1,1×</button>
                  </div>
                  <button class="btn-icon" data-rec="${esc(w.word)}" aria-label="Ghi âm ${esc(w.word)}">${LF.icon("mic")}</button>
                </div>`).join("")}
            </div>
            <div class="rec-panel">
              <h4>${recWord ? `Đang so sánh: “${esc(recWord)}”` : "Ghi âm và so sánh"}</h4>
              <p>${recWord ? "Bấm micro, đọc to từ trong 2–3 giây." : "Chọn micro ở một từ bên trên để bắt đầu."}</p>
              ${recWord ? `<button class="mic-btn ${recBusy ? "rec" : ""}" data-rec-start aria-label="${recBusy ? "Dừng ghi âm" : "Bắt đầu ghi âm"}">${LF.icon(recBusy ? "pause" : "mic")}</button>` : ""}
              <div class="rec-result" id="recResult">${recResultHTML()}</div>
            </div>
            <div class="flex gap-10 wrap mt-20">
              <button class="btn btn-primary" data-pron-done="${g.id}">${done ? LF.icon("rotate") + " Luyện lại +8 XP" : LF.icon("check") + " Hoàn thành +20 XP"}</button>
              <button class="btn btn-ghost" data-pron-next>${LF.icon("arrow-right")} Âm tiếp theo</button>
            </div>
          </div>
          <aside class="sound-side">
            <div class="mouth-card">
              ${mouthSVG(g.ipa)}
              <b>Khẩu hình miệng</b>
              <span>${esc(g.mouth)}</span>
            </div>
            <div class="confuse-card">
              <h4>${LF.icon("alert")} Lỗi thường gặp</h4>
              <ul>${g.confusions.map(c => `<li>${LF.icon("x")} ${esc(c)}</li>`).join("")}</ul>
            </div>
          </aside>
        </section>
      </div>`;
  }

  function recResultHTML() {
    if (!recResult) return "";
    if (recResult.score == null) return `<p role="status" class="rec-note">${esc(recResult.note)}</p>`;
    const good = recResult.score >= 75;
    return `
      <div class="rec-score" style="color:${good ? "var(--ok-ink)" : "var(--sun-ink)"}">${recResult.score}%</div>
      <div class="rec-bar"><i style="width:${recResult.score}%"></i></div>
      <p class="rec-note">Độ khớp từ · ${esc(recResult.note)}</p>`;
  }

  function body() {
    return active ? detailHTML(active) : libraryHTML();
  }

  function paint() {
    if (!rootEl) return;
    LF.ui.keepFocus(rootEl, () => { rootEl.innerHTML = body(); });
  }

  function nextSound() {
    const list = LF.data.pronunciationGroups;
    const idx = list.findIndex(g => g.id === (active && active.id));
    return list[(idx + 1) % list.length];
  }

  // Rời âm đang luyện thì hủy lượt thu, nếu không kết quả cũ hiện nhầm ở âm mới.
  function resetRec() {
    LF.speech.stopRecognition();
    recording = null;
    recWord = null;
    recResult = null;
    recBusy = false;
  }

  function startRec(word) {
    recWord = word;
    recResult = null;
    recBusy = true;
    paint();
    const fallback = () => {
      recBusy = false;
      recResult = { note: "Chưa nhận được giọng. Hãy nghe mẫu và tự đọc lại. Chưa có điểm." };
      paint();
    };
    if (!LF.speech.recognitionAvailable()) { fallback(); return; }
    const rec = recording = LF.speech.listen({
      onEnd: (text) => {
        recBusy = false;
        if (!text) { recResult = { note: "Chưa nghe thấy giọng. Thử lại gần micro hơn." }; paint(); return; }
        const score = LF.util.similarity(text, word);
        recResult = { score, note: score >= 75 ? `Nghe được “${text}” — rất gần mẫu.` : `Nghe được “${text}”. Thử đọc chậm và rõ âm cuối.` };
        paint();
      },
      onError: () => { fallback(); }
    });
    if (!rec.supported) fallback();
  }

  function render() {
    active = null;
    recWord = null;
    recResult = null;
    recBusy = false;
    return `<div class="pron-root">${body()}</div>`;
  }

  function mount(root) {
    root.addEventListener("input",e=>{
      if(!e.target.matches("[data-find-sound]"))return;
      const value=e.target.value.trim().toLowerCase().replaceAll("/","");
      let count=0;
      for(const b of root.querySelectorAll("[data-sound]")){
        const show=(b.textContent+" "+b.dataset.vocab).toLowerCase().includes(value);
        b.style.display=show?"":"none";
        if(show)count++;
      }
      root.querySelector("[data-empty-sound]").hidden=count>0;
    });
    root.addEventListener("click",e=>{
      if(e.target.closest("[data-clear-sound]")){
        const input=root.querySelector("[data-find-sound]");
        input.value=""; input.dispatchEvent(new Event("input",{bubbles:true}));input.focus();
      }
    });
    rootEl = root;
    root.addEventListener("click", (e) => {
      const t = e.target;
      const sound = t.closest("[data-sound]");
      if (sound) {
        active = LF.data.pronunciationGroups.find(g => g.id === sound.dataset.sound) || null;
        resetRec();
        LF.ui.sfx("tap");
        paint();
        return;
      }
      if (t.closest("[data-pron-back]")) { active = null; resetRec(); paint(); return; }
      if (t.closest("[data-pron-next]")) {
        active = nextSound();
        resetRec();
        LF.ui.sfx("tap");
        paint();
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      const say = t.closest("[data-say]");
      if (say) {
        LF.ui.sfx("tap");
        const btn = say;
        btn.classList.add("playing");
        LF.speech.speak(say.dataset.say, { rate: Number(say.dataset.rate) || 0.9, onend: () => btn.classList.remove("playing") });
        return;
      }
      const rec = t.closest("[data-rec]");
      if (rec) { LF.ui.sfx("tap"); startRec(rec.dataset.rec); return; }
      if (t.closest("[data-rec-start]") && recBusy) { recording?.stop(); return; }
      if (t.closest("[data-rec-start]") && recWord) { LF.ui.sfx("tap"); startRec(recWord); return; }
      const done = t.closest("[data-pron-done]");
      if (done && active) {
        const id = done.dataset.pronDone;
        const first = !completed.includes(id);
        if (first) completed.push(id);
        LF.store.logTool("pron", first ? 20 : 8, first ? 5 : 0);
        LF.ui.sfx(first ? "reward" : "correct");
        if (first) LF.ui.confetti(48);
        LF.ui.toast(first ? "+20 XP — đã luyện xong âm này" : "+8 XP — luyện lại giúp giữ phản xạ", { type: first ? "reward" : "", icon: "volume" });
        paint();
      }
    });
    return {
      unmount() {
        LF.speech.stop();
        LF.speech.stopRecognition();
      }
    };
  }

  return { render, mount };
})();
