/* LinguaFlow — reading practice: personalized article, vocab, comprehension */
LF.views = LF.views || {};

LF.views.reading = (function () {
  const { esc } = LF.util;
  let state = null;

  function init() {
    const profile = LF.store.getProfile();
    state = {
      article: LF.data.articleFor(profile),
      phase: "read", seen: new Set(),
      qi: 0, selected: null, checked: false, correct: 0
    };
  }

  function headerHTML() {
    const a = state.article;
    const topic = LF.data.topicMeta[a.topic] || LF.data.topicMeta.travel;
    return `
      <div class="practice-top">
        <button class="btn-icon" data-exit aria-label="Quay lại lộ trình">${LF.icon("arrow-left")}</button>
        <div class="practice-title">
          <span class="eyebrow"><span class="dot"></span>Luyện đọc · ${a.level} · ${topic.label}</span>
          <h2 role="heading" aria-level="1">Đọc chủ đề bạn thích, nhớ từ lâu hơn</h2>
        </div>
        <div class="practice-top-right">
          <span class="pill pill-primary">${LF.icon("bolt")} +25 XP</span>
          <button class="btn-icon" data-exit aria-label="Thoát bài học">${LF.icon("x")}</button>
        </div>
      </div>`;
  }

  function articleHeadHTML() {
    const a = state.article;
    const topic = LF.data.topicMeta[a.topic] || LF.data.topicMeta.travel;
    return `
      <section class="reading-head card">
        <div class="read-cover ${a.cover ? "" : "plain"}">
          ${a.cover
            ? `<img src="${a.cover}" alt="">`
            : `<span class="icon-tile ${a.tone === "violet" ? "violet" : a.tone === "sun" ? "sun" : ""}">${LF.icon(a.icon || topic.icon)}</span>`}
        </div>
        <div class="read-head-copy">
          <span class="eyebrow"><span class="dot"></span>Bài đọc cá nhân hóa</span>
          <h2 tabindex="-1" data-landing>${esc(a.title)}</h2>
          <p>${esc(a.subtitle)}</p>
          <div class="read-meta">
            <span>${LF.icon("book")} ${a.words} từ</span>
            <span>${LF.icon("clock")} ${a.minutes} phút</span>
            <span>${LF.icon("target")} ${a.level}</span>
            <span>${LF.icon("layers")} ${Object.keys(a.vocab).length} từ mới</span>
          </div>
        </div>
      </section>`;
  }

  function articleHTML() {
    const a = state.article;
    return `
      <div class="practice">
        ${headerHTML()}
        ${articleHeadHTML()}
        <div class="reading-layout">
          <article class="article-card card">
            <div class="article-body">
              ${a.paragraphs.map((p, i) => `
                <p>${p}<button type="button" class="para-listen" data-para="${i}" aria-label="Nghe đoạn ${i + 1}">${LF.icon("volume")}</button></p>`).join("")}
            </div>
            <div class="read-footer">
              <span class="tiny muted">${LF.icon("lightbulb")} Chạm vào từ được gạch chấm để xem nghĩa và nghe phát âm.</span>
              <button class="btn btn-primary" data-start-quiz>${LF.icon("check")} Đã đọc xong · Làm 2 câu hỏi</button>
            </div>
          </article>
          <aside class="reading-aside">
            <div class="aside-card">
              <h4>Sổ tay của bạn <span id="seenCount" class="pill pill-primary pill-sm">${state.seen.size}</span></h4>
              <div class="seen-list" id="seenList">${seenListHTML()}</div>
            </div>
            <div class="aside-card">
              <h4>Vì sao bài này?</h4>
              <p class="seen-empty">Lumi chọn bài theo chủ đề <b>${esc((LF.data.topicMeta[a.topic] || {}).label || "Du lịch")}</b> và trình độ ${a.level} của bạn.</p>
            </div>
            <div class="aside-card">
              <h4>Luyện tiếp</h4>
              <ul>
                <li>${LF.icon("headphones")} <a class="link" href="#/listen">Nghe chủ đề tương tự</a></li>
                <li>${LF.icon("pen")} <a class="link" href="#/write">Viết về điều bạn đọc</a></li>
              </ul>
            </div>
          </aside>
        </div>
      </div>`;
  }

  function seenListHTML() {
    const a = state.article;
    if (!state.seen.size) return `<p class="seen-empty">Chưa có từ nào. Chạm vào từ mới trong bài để lưu vào sổ tay.</p>`;
    return Array.from(state.seen).map(k => {
      const v = a.vocab[k];
      return `<div class="seen-word"><b>${esc(v.word)}</b><span>${esc(v.vi)}</span></div>`;
    }).join("");
  }

  function quizHTML() {
    const a = state.article;
    const q = a.questions[state.qi];
    const idx = state.qi;
    return `
      <div class="practice">
        ${headerHTML()}
        <div class="practice-progress">
          <span class="tiny bold nowrap">Câu hỏi ${idx + 1}/${a.questions.length}</span>
          <div class="progress sm"><span style="width:${Math.round((idx / a.questions.length) * 100)}%"></span></div>
          <span class="pill pill-ghost pill-sm">${LF.icon("book")} Đọc hiểu</span>
        </div>
        <div class="practice-stage">
          <div class="practice-card card">
            <div class="practice-card-top">
              <span class="pill pill-primary pill-sm">${LF.icon("book")} ${esc(a.title)}</span>
              <button class="btn btn-ghost btn-sm" data-back-read>${LF.icon("arrow-left")} Đọc lại</button>
            </div>
            <p class="pl-prompt" ${state.checked ? "" : 'tabindex="-1" data-landing'}>${esc(q.q)}</p>
            <div class="pl-options">
              ${q.options.map((o, i) => {
                const right = i === q.answer;
                const cls = state.checked ? (right ? "right" : state.selected === i ? "wrong" : "") : state.selected === i ? "sel" : "";
                return `<button class="pl-option ${cls}" data-opt="${i}" ${state.checked ? "disabled" : ""}>
                  <span class="pl-letter">${String.fromCharCode(65 + i)}</span>${esc(o)}
                  ${state.checked && right ? `<span class="pl-check">${LF.icon("check")}</span>` : ""}
                  ${!state.checked && state.selected === i ? `<span class="pl-check">${LF.icon("check")}</span>` : ""}
                </button>`;
              }).join("")}
            </div>
            ${state.checked ? `
              <div class="fb ${state.selected === q.answer ? "ok" : "bad"}">
                ${LF.icon(state.selected === q.answer ? "check" : "info")}
                <div><b>${state.selected === q.answer ? "Chính xác!" : "Chưa đúng."}</b><div>${esc(q.explain)}</div></div>
              </div>` : ""}
            <div class="practice-foot">
              <button class="btn btn-ghost btn-sm" data-back-read>${LF.icon("book")} Xem lại bài</button>
              ${state.checked
                ? `<button class="btn btn-primary" data-next-q data-landing>${idx + 1 >= a.questions.length ? "Xem kết quả" : "Câu tiếp"} ${LF.icon("arrow-right")}</button>`
                : `<button class="btn btn-primary" data-check>${LF.icon("check")} Kiểm tra</button>`}
            </div>
          </div>
          <aside class="practice-aside">
            <div class="aside-card">
              <h4>Bài đang đọc</h4>
              <p class="small"><b>${esc(a.title)}</b></p>
              <p class="seen-empty mt-4">${esc(a.subtitle)}</p>
            </div>
            <div class="aside-card">
              <h4>Từ mới đã lưu</h4>
              <div class="seen-list" id="seenList">${seenListHTML()}</div>
            </div>
          </aside>
        </div>
      </div>`;
  }

  function resultHTML() {
    const a = state.article;
    const total = a.questions.length;
    const pct = Math.round((state.correct / total) * 100);
    return `
      <div class="practice">
        ${headerHTML()}
        <div class="result-card card">
          ${LF.ui.ring(pct, { size: 128, stroke: 10, label: `${state.correct}/${total}`, sub: "câu đúng" })}
          <span class="eyebrow mt-12"><span class="dot"></span>Hoàn thành bài đọc</span>
          <h2 class="display" tabindex="-1" data-landing>${pct === 100 ? "Bạn hiểu bài rất sâu!" : "Đọc xong — thêm một bước tiến."}</h2>
          <p class="muted small">Bạn đã lưu ${state.seen.size} từ mới từ bài “${esc(a.title)}”. Viết lại 2–3 câu tóm tắt sẽ giúp ghi nhớ lâu hơn.</p>
          <div class="result-stats">
            <div><b>${a.words}</b><span>từ đã đọc</span></div>
            <div><b>${state.seen.size}</b><span>từ mới đã lưu</span></div>
            <div><b>+25</b><span>XP nhận được</span></div>
          </div>
          <div class="result-actions">
            <button class="btn btn-primary" data-go-path>${LF.icon("map")} Tiếp tục lộ trình</button>
            <a class="btn btn-outline" href="#/write">${LF.icon("pen")} Viết tóm tắt</a>
            <button class="btn btn-ghost" data-retry>${LF.icon("rotate")} Đọc lại</button>
          </div>
        </div>
      </div>`;
  }

  function draw(root) {
    LF.ui.keepFocus(root, () => {
      if (state.phase === "quiz") root.innerHTML = quizHTML();
      else if (state.phase === "result") root.innerHTML = resultHTML();
      else root.innerHTML = articleHTML();
    });
  }

  function openVocab(key) {
    const v = state.article.vocab[key];
    if (!v) return;
    state.seen.add(key);
    LF.ui.sfx("tap");
    LF.ui.modal({
      eyebrow: "Từ vựng trong bài",
      title: v.word,
      subtitle: `${v.ipa} · ${v.vi}`,
      body: `
        <div class="vocab-modal">
          <p><b>Nghĩa:</b> ${esc(v.def)}</p>
          <p class="vocab-example">“${esc(v.example)}”</p>
          <div class="flex gap-8 mt-16">
            <button class="btn btn-soft btn-sm" id="rvSpeak">${LF.icon("volume")} Nghe phát âm</button>
            <span class="pill pill-primary pill-sm">${LF.icon("check")} Đã lưu vào sổ tay</span>
          </div>
        </div>`,
      actions: [{ label: "Tiếp tục đọc", class: "btn-primary" }]
    });
    document.getElementById("rvSpeak").addEventListener("click", () => LF.speech.speak(v.word, { rate: 0.85 }));
    const list = document.getElementById("seenList");
    const count = document.getElementById("seenCount");
    if (list) list.innerHTML = seenListHTML();
    if (count) count.textContent = state.seen.size;
    const btn = document.querySelector(`.article-body .vocab[data-v="${CSS.escape(key)}"]`);
    if (btn) btn.classList.add("saved");
  }

  function finish(root) {
    state.phase = "result";
    LF.store.finishActivity("read", 25, 5);
    if (LF.shell) LF.shell.refresh();
    LF.ui.sfx("reward");
    setTimeout(() => LF.ui.confetti(90), 150);
    LF.ui.toast("Hoàn thành bài đọc · +25 XP", { type: "reward", icon: "book" });
    draw(root);
  }

  function render() {
    init();
    return `<div class="practice-wrap"></div>`;
  }

  function mount(root) {
    draw(root);
    root.addEventListener("click", (e) => {
      const t = e.target;
      if (t.closest("[data-exit]")) { LF.speech.stop(); LF.router.nav("path"); return; }
      const v = t.closest(".vocab");
      if (v) { openVocab(v.dataset.v); return; }
      const para = t.closest("[data-para]");
      if (para) {
        const p = state.article.paragraphs[Number(para.dataset.para)] || "";
        LF.speech.speak(p.replace(/<[^>]+>/g, ""), { rate: 0.95 });
        LF.ui.sfx("tap");
        return;
      }
      if (t.closest("[data-start-quiz]")) {
        state.phase = "quiz";
        state.qi = 0;
        state.selected = null;
        state.checked = false;
        state.correct = 0;
        LF.speech.stop();
        draw(root);
        return;
      }
      if (t.closest("[data-back-read]")) { state.phase = "read"; state.checked = false; draw(root); return; }
      const opt = t.closest("[data-opt]");
      if (opt) {
        if (state.checked) return;
        state.selected = Number(opt.dataset.opt);
        LF.ui.sfx("tap");
        draw(root);
        return;
      }
      if (t.closest("[data-check]")) {
        if (state.selected == null) { LF.ui.toast("Hãy chọn một đáp án trước nhé.", { icon: "info" }); return; }
        const q = state.article.questions[state.qi];
        if (state.selected === q.answer) { state.correct++; LF.ui.sfx("correct"); }
        else LF.ui.sfx("wrong");
        state.checked = true;
        draw(root);
        return;
      }
      if (t.closest("[data-next-q]")) {
        if (state.qi + 1 >= state.article.questions.length) { finish(root); return; }
        state.qi += 1;
        state.selected = null;
        state.checked = false;
        draw(root);
        return;
      }
      if (t.closest("[data-retry]")) { init(); draw(root); return; }
      if (t.closest("[data-go-path]")) LF.router.nav("path");
    });
  }

  function unmount() { LF.speech.stop(); }

  return { render, mount, unmount };
})();