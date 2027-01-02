/* LinguaFlow — grammar: reference points + mistake notebook with review */
LF.views = LF.views || {};

LF.views.grammar = (function () {
  const { esc } = LF.util;

  const state = {
    tab: "lessons",
    open: "perfect",
    quiz: {},
    solved: [],
    review: null
  };
  const saved=LF.drafts.read("grammar-v1");
  if(saved?.quiz && Array.isArray(saved.solved)) {
    state.quiz=saved.quiz;
    state.solved=LF.data.grammarPoints.filter(g=>saved.solved.includes(g.id)).map(g=>g.id);
    state.open=LF.data.grammarPoints.find(g=>!state.solved.includes(g.id))?.id || "perfect";
  }
  let rootEl = null;

  const kindIcon = { grammar: "check", pron: "mic", vocab: "layers", exam: "graduation" };

  function dueList() {
    const p = LF.store.getProgress();
    const today = LF.util.todayKey();
    return (p.mistakes || []).filter(m => !m.due || m.due <= today);
  }

  function lessonsHTML() {
    return `
      <div class="gram-list">
        ${LF.data.grammarPoints.map(g => {
          const open = state.open === g.id;
          const choice = state.quiz[g.id];
          const done = state.solved.includes(g.id);
          const ok = choice !== undefined && choice === g.quiz.answer;
          return `
            <article class="gram-point ${open ? "open" : ""}">
              <button class="gram-head" data-gp="${g.id}" aria-expanded="${open}">
                <span class="gram-ico ${g.tone}">${LF.icon(g.icon)}</span>
                <span class="grow"><b>${esc(g.title)}</b><span>${esc(g.level)} · ${esc(g.formula)}</span></span>
                ${done ? `<span class="pill pill-success pill-sm">${LF.icon("check")} Đã luyện</span>` : ""}
                ${LF.icon("chevron-right", "chev")}
              </button>
              ${open ? `
                <div class="gram-body">
                  <p class="gram-formula">${LF.icon("lightbulb")} ${esc(g.formula)}</p>
                  <p class="muted small">${esc(g.summary)}</p>
                  <div class="gram-ex">
                    ${g.examples.map(ex => `
                      <div class="gram-ex-row">
                        <div class="grow"><b>${esc(ex.en)}</b><span>${esc(ex.vi)}</span></div>
                        <button class="btn-icon" data-say="${esc(ex.en)}" aria-label="Nghe câu ví dụ">${LF.icon("volume")}</button>
                      </div>`).join("")}
                  </div>
                  <div class="gram-quiz">
                    <p class="tiny muted">Thử nhanh</p>
                    <p class="q">${esc(g.quiz.prompt)}</p>
                    <div class="exam-options compact">
                      ${g.quiz.options.map((opt, i) => {
                        let cls = "";
                        if (choice !== undefined) {
                          if (i === g.quiz.answer) cls = "right";
                          else if (i === choice) cls = "wrong";
                        }
                        return `<button class="quiz-opt ${cls}" data-gq="${g.id}" data-gi="${i}" aria-pressed="${choice===i}" ${done ? "disabled" : ""}><span class="q-letter">${String.fromCharCode(65 + i)}</span>${esc(opt)}</button>`;
                      }).join("")}
                    </div>
                    ${choice !== undefined ? `<div role="status" tabindex="-1" data-landing class="fb ${ok ? "ok" : "bad"}">${LF.icon(ok ? "check" : "alert")}${esc(g.quiz.explain)}</div>` : ""}
                  </div>
                </div>` : ""}
            </article>`;
        }).join("")}
      </div>`;
  }

  function mistakesHTML() {
    if (state.review) return reviewHTML();
    const p = LF.store.getProgress();
    const all = p.mistakes || [];
    const due = dueList();
    if (!all.length) {
      return `
        <div class="card card-pad">
          <div class="dict-empty">
            <span class="icon-tile violet">${LF.icon("alert")}</span>
            <b tabindex="-1" data-landing>Sổ lỗi đang trống</b>
            <p class="tiny muted">Mỗi câu sai trong luyện đề, thẻ từ hoặc phát âm sẽ tự động được ghi vào đây và nhắc lại đúng lúc theo phương pháp lặp ngắt quãng.</p>
            <a class="btn btn-ghost btn-sm" href="#/exams">${LF.icon("graduation")} Làm đề ngay</a>
          </div>
        </div>`;
    }
    return `
      <div class="card card-pad">
        <div class="section-head">
          <div>
            <h3 class="section-title" tabindex="-1" data-landing>Sổ lỗi sai</h3>
            <p class="section-sub">${due.length} lỗi đến hạn ôn · ${all.length} lỗi đang theo dõi</p>
          </div>
          <button class="btn btn-primary btn-sm" data-review-start ${all.length ? "" : "disabled"}>${LF.icon("rotate")} Ôn ${due.length || all.length} lỗi</button>
        </div>
        <div class="mistake-list">
          ${all.map(m => {
            const isDue = !m.due || m.due <= LF.util.todayKey();
            return `
            <div class="mistake-row">
              <span class="mistake-ico">${LF.icon(kindIcon[m.kind] || "alert")}</span>
              <div class="mistake-main">
                <b class="wrong">${esc(m.prompt)}</b>
                <b class="fix">${esc(m.fix)}</b>
                <p>${esc(m.note || "")}</p>
              </div>
              <span class="mistake-due ${isDue ? "" : "ok"}">${isDue ? "Đến hạn" : "Đã hẹn"}</span>
              <div class="mistake-act">
                <button class="btn-icon" data-mistake-route="${esc(m.route || "path")}" aria-label="Luyện dạng này">${LF.icon("arrow-right")}</button>
                <button class="btn-icon" data-mistake-remove="${esc(m.id)}" aria-label="Đánh dấu đã hiểu">${LF.icon("check")}</button>
              </div>
            </div>`;
          }).join("")}
        </div>
      </div>`;
  }

  function reviewHTML() {
    const r = state.review;
    const p = LF.store.getProgress();
    const item = (p.mistakes || []).find(m => m.id === r.queue[r.i]);
    if (!item) { state.review=null; return mistakesHTML(); }
    const total = r.queue.length;
    return `
      <div class="card card-pad">
        <div class="study-head">
          <span class="icon-tile warm">${LF.icon("rotate")}</span>
          <div>
            <b>Ôn lỗi · ${r.i + 1}/${total}</b>
            <span class="tiny muted">Nhìn lại và tự kiểm tra — không tính điểm.</span>
          </div>
          <button class="btn btn-ghost btn-sm" data-review-exit>${LF.icon("x")} Thoát</button>
        </div>
        <div class="progress xs"><span style="width:${Math.round((r.i / total) * 100)}%"></span></div>
        <div class="mistake-review">
          <p class="tiny muted">Câu/ từ chưa đúng</p>
          <b class="mr-prompt" tabindex="-1" data-landing>${esc(item.prompt)}</b>
          ${r.revealed
            ? `<div class="mr-answer"><span class="pill pill-success pill-sm">${LF.icon("check")} Đúng là</span><b>${esc(item.fix)}</b><p class="tiny muted">${esc(item.note || "")}</p></div>`
            : `<button class="btn btn-soft btn-sm" data-review-reveal>${LF.icon("eye")} Xem đáp án đúng</button>`}
        </div>
        <div class="result-actions">
          <button class="btn btn-primary" data-review-know>${LF.icon("check")} Nhớ rồi — gỡ khỏi sổ</button>
          <button class="btn btn-ghost" data-review-next>${LF.icon("clock")} Ôn lại ngày mai</button>
        </div>
      </div>`;
  }

  function body() {
    const p = LF.store.getProgress();
    const due = dueList().length;
    const total = LF.data.grammarPoints.length;
    const next = LF.data.grammarPoints.find(g=>!state.solved.includes(g.id));
    const server = document.querySelector('meta[name="linguaflow-backend"]');
    return `
      <div class="dash gram-workspace">
        <section class="card card-pad gram-map">
          <div class="gram-intro">
            <div><h3 class="section-title">Ôn nhanh · ${state.solved.length}/${total} chủ điểm</h3>
              <progress max="${total}" value="${state.solved.length}" aria-label="Chủ điểm đã luyện"></progress>
              <p class="section-sub">${next ? "Tiếp theo · "+esc(next.title) : "Bạn đã luyện hết các chủ điểm."} · ${p.toolStats.grammar || 0} lượt luyện</p>
            </div>
            <a class="btn btn-primary" href="student-grammar.html${server ? "?view=library" : ""}">${LF.icon("book")} Mở giáo trình</a>
          </div>
          <div class="gram-shortcuts">
            <div class="tab-row">
              <button class="tab-btn ${state.tab === "lessons" ? "active" : ""}" aria-pressed="${state.tab==="lessons"}" data-tab="lessons">Ôn nhanh</button>
              <button class="tab-btn ${state.tab === "mistakes" ? "active" : ""}" aria-pressed="${state.tab==="mistakes"}" data-tab="mistakes">Sổ lỗi sai${due ? `<span class="tab-badge">${due}</span>` : ""}</button>
            </div>
            <a class="btn btn-ghost btn-sm" href="grammar-lab.html">Học qua hoạt cảnh →</a>
          </div>
        </section>
        ${state.review ? reviewHTML() : state.tab === "lessons" ? lessonsHTML() : mistakesHTML()}
      </div>`;
  }

  function paint() {
    if (rootEl) LF.ui.keepFocus(rootEl, () => { rootEl.innerHTML = body(); });
  }

  function advanceReview(done) {
    const r = state.review;
    if (!r) return;
    if (done) LF.store.removeMistake(r.queue[r.i]);
    else LF.store.deferMistake(r.queue[r.i], 1);
    r.i += 1;
    r.revealed = false;
    if (r.i >= r.queue.length) {
      state.review = null;
      LF.store.logTool("grammar", 20, 5);
      LF.ui.sfx("reward");
      LF.ui.confetti(40);
      LF.ui.toast("Đã ôn xong sổ lỗi — +20 XP", { type: "reward", icon: "check" });
    }
    paint();
  }

  function startReview() {
    const p = LF.store.getProgress();
    const all = p.mistakes || [];
    const due = dueList().map(m => m.id);
    const queue = due.length ? due : all.map(m => m.id);
    if (!queue.length) return;
    state.review = { queue, i: 0, revealed: false };
    state.tab = "mistakes";
    LF.ui.sfx("tap");
    paint();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function render() {
    return `<div class="gram-root">${body()}</div>`;
  }

  function mount(root) {
    rootEl = root;
    root.addEventListener("click", (e) => {
      const t = e.target;

      const tab = t.closest("[data-tab]");
      if (tab) { state.tab = tab.dataset.tab; state.review = null; paint(); return; }

      const say = t.closest("[data-say]");
      if (say) {
        LF.ui.sfx("tap");
        LF.speech.speak(say.dataset.say, { rate: 0.9 });
        return;
      }

      const gp = t.closest("[data-gp]");
      if (gp) { state.open = state.open === gp.dataset.gp ? null : gp.dataset.gp; LF.ui.sfx("tap"); paint(); return; }

      const gq = t.closest("[data-gq]");
      if (gq) {
        const id = gq.dataset.gq;
        const point = LF.data.grammarPoints.find(g => g.id === id);
        if (!point) return;
        if(state.solved.includes(id)) return;
        state.quiz[id] = Number(gq.dataset.gi);
        LF.drafts.save("grammar-v1",{quiz:state.quiz,solved:state.solved});
        if (state.quiz[id] === point.quiz.answer) {
          if (!state.solved.includes(id)) {
            state.solved.push(id);
            LF.drafts.save("grammar-v1",{quiz:state.quiz,solved:state.solved});
            LF.store.logTool("grammar", 15, 3);
            LF.ui.sfx("reward");
            LF.ui.toast("Chính xác! +15 XP", { type: "reward", icon: "check" });
          }
        } else {
          LF.store.saveMistake({
            id: "gram-" + id,
            kind: "grammar",
            prompt: point.quiz.prompt,
            fix: point.quiz.options[point.quiz.answer],
            note: point.quiz.explain,
            route: "grammar"
          });
          LF.ui.sfx("wrong");
        }
        paint();
        return;
      }

      const rm = t.closest("[data-mistake-remove]");
      if (rm) { LF.store.removeMistake(rm.dataset.mistakeRemove); LF.ui.sfx("tap"); paint(); return; }

      const mr = t.closest("[data-mistake-route]");
      if (mr) {
        const id=mr.closest(".mistake-row")?.querySelector("[data-mistake-remove]")?.dataset.mistakeRemove;
        if (mr.dataset.mistakeRoute==="grammar"){
          const point=LF.data.grammarPoints.find(g=>"gram-"+g.id===id);
          if(point) state.open=point.id;
          state.tab="lessons";paint();
          rootEl.querySelector(".gram-point.open")?.scrollIntoView({block:"center"});
        } else LF.router.nav(mr.dataset.mistakeRoute);
        return;
      }

      if (t.closest("[data-review-start]")) { startReview(); return; }
      if (t.closest("[data-review-reveal]") && state.review) { state.review.revealed = true; LF.ui.sfx("tap"); paint(); return; }
      if (t.closest("[data-review-know]")) { advanceReview(true); return; }
      if (t.closest("[data-review-next]")) { advanceReview(false); return; }
      if (t.closest("[data-review-exit]")) { state.review = null; paint(); return; }
    });
  }

  return { render, mount };
})();
