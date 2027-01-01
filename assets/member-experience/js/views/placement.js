/* LinguaFlow — placement test (intro → quiz → CEFR result) */
LF.views = LF.views || {};

LF.views.placement = (function () {
  let timer = null;
  let state = null;
  let dialog = null;

  const fmtTime = (s) => String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");

  const clearTimer = () => { if (timer) { clearInterval(timer); timer = null; } };

  function computeResults() {
    const qs = LF.data.placement.questions;
    let score = 0;
    const bySkill = {};
    qs.forEach((q, i) => {
      if (!bySkill[q.skill]) bySkill[q.skill] = { total: 0, correct: 0 };
      bySkill[q.skill].total++;
      if (state.answers[i] === q.answer) { score++; bySkill[q.skill].correct++; }
    });
    const level = LF.data.placement.levelFor(score);
    const skills = {};
    Object.keys(bySkill).forEach(k => {
      skills[k] = Math.round((bySkill[k].correct / bySkill[k].total) * 100);
    });
    return { score, level, skills, total: qs.length };
  }

  function startTimer(root) {
    clearTimer();
    timer = setInterval(() => {
      state.remaining = LF.drafts.left(state.deadline);
      if (state.remaining <= 0) {
        state.remaining = 0;
        submit(root, true);
        return;
      }
      const el = root.querySelector("#plTimer");
      if (el) {
        el.innerHTML = `${LF.icon("clock")} ${fmtTime(state.remaining)}`;
        el.classList.toggle("low", state.remaining <= 30);
      }
    }, 1000);
  }

  function submit(root, auto) {
    if (state.phase !== "quiz") return;
    // Hết giờ khi đang hỏi "Thoát?": đóng hộp thoại để không lỡ tay bỏ mất kết quả.
    dialog?.close(); dialog = null;
    clearTimer();
    LF.speech.stop();
    state.phase = "result";
    const r = computeResults();
    state.result = r;
    LF.drafts.save("placement", null);
    LF.ui.sfx("reward");
    if (auto) LF.ui.toast("Hết giờ — bài đã được nộp tự động", { icon: "clock" });
    setTimeout(() => LF.ui.confetti(110), 180);
    renderInto(root);
  }

  function header(extra) {
    const profile = LF.store.getProfile();
    return `<header class="pl-top">
      <a class="brand" href="#/">
        <span class="brand-mark">${LF.logoMark()}</span>
        <span>LinguaFlow<small>PLACEMENT</small></span>
      </a>
      ${extra || ""}
      <div class="pl-top-right">
        <span class="pill pill-primary">${LF.icon("target")} Kiểm tra đầu vào</span>
        ${profile ? `<span class="pl-user">${LF.ui.avatar(profile.name, "sm")} <b>${LF.util.esc(profile.name)}</b></span>` : ""}
      </div>
    </header>`;
  }

  function introHTML() {
    const profile = LF.store.getProfile();
    const level = profile.level || "A2";
    const info = LF.data.levelInfo[level] || LF.data.levelInfo.A2;
    const topic = LF.data.topicMeta[LF.data.topicFor(profile)];
    return `<div class="placement">
      ${header()}
      <div class="pl-stage">
        <div class="pl-intro card">
          <div class="pl-intro-copy">
            <span class="eyebrow"><span class="dot"></span>Đánh giá 3 phút</span>
            <h1 class="display">Biết mình đang ở đâu<br>trước khi bắt đầu.</h1>
            <p class="lede">10 câu hỏi ngắn về nghe, đọc, ngữ pháp và từ vựng. Kết quả giúp Lumi đặt đúng điểm xuất phát — không cao hơn, không thấp hơn.</p>
            <div class="pl-stats">
              <div><b>10</b><span>câu hỏi</span></div>
              <div><b>3</b><span>phút tối đa</span></div>
              <div><b>4</b><span>kỹ năng</span></div>
            </div>
            <div class="pl-target">
              <span class="icon-tile violet">${LF.icon("sparkles")}</span>
              <div>
                <b>Gợi ý từ hồ sơ của bạn</b>
                <span>${info.label} · Chủ đề ${topic ? topic.label : "Du lịch"}</span>
              </div>
            </div>
            <div class="pl-actions">
              <button class="btn btn-primary btn-lg" data-act="start">${LF.icon("play")} Bắt đầu bài test</button>
              <button class="btn btn-ghost" data-act="skip">Bỏ qua, dùng trình độ tự chọn</button>
            </div>
            <p class="tiny muted mt-12">${LF.icon("volume")} Câu bỏ trống tính sai. Bài nghe sử dụng giọng đọc của trình duyệt. Hãy bật âm lượng.</p>
          </div>
          <div class="pl-intro-art">
            <div class="pl-ring-bg"></div>
            <img src="../assets/member-experience/img/lumi.jpg" alt="Lumi">
            <div class="float-card pl-chip-a"><span class="float-ico peach">${LF.icon("headphones")}</span><div><b>Listening</b><span>Theo ngữ cảnh</span></div></div>
            <div class="float-card pl-chip-b"><span class="float-ico violet">${LF.icon("book")}</span><div><b>Reading</b><span>Hiểu ý chính</span></div></div>
            <div class="float-card pl-chip-c"><span class="float-ico warm">${LF.icon("target")}</span><div><b>CEFR</b><span>A1 → C2</span></div></div>
          </div>
        </div>
      </div>
    </div>`;
  }

  function quizHTML() {
    const qs = LF.data.placement.questions;
    const q = qs[state.index];
    const answered = state.answers.filter(a => a !== null).length;
    const selected = state.answers[state.index];
    const pct = (answered / qs.length) * 100;
    const letters = ["A", "B", "C", "D"];
    return `<div class="placement">
      ${header(`<div class="pl-timer ${state.remaining <= 30 ? "low" : ""}" id="plTimer">${LF.icon("clock")} ${fmtTime(state.remaining)}</div>`)}
      <div class="pl-stage">
        <div class="pl-quiz-head">
          <div class="flex items-center justify-between gap-12">
            <div>
              <span class="pill pill-primary">${LF.data.placement.skillLabels[q.skill]}</span>
              <span class="tiny muted" style="margin-left:8px">Câu ${state.index + 1} / ${qs.length}</span>
            </div>
            <button class="btn btn-ghost btn-sm" data-act="flag" aria-pressed="${!!state.flags[state.index]}">⚑ ${state.flags[state.index]?"Bỏ cờ":"Đánh dấu"}</button><button class="btn btn-ghost btn-sm" data-act="quit">${LF.icon("x")} Thoát</button>
          </div>
          <div class="progress mt-12"><span style="width:${pct}%"></span></div>
          <div class="pl-dots" role="group" aria-label="Danh sách câu hỏi">
            ${qs.map((item, i) => `
              <button class="pl-dot ${state.answers[i] !== null ? "answered" : ""} ${i === state.index ? "current" : ""}"
                data-act="go" data-i="${i}" ${i === state.index ? 'aria-current="true"' : ""} aria-label="Câu ${i + 1}${state.answers[i] !== null ? ", đã trả lời" : ", chưa trả lời"}${state.flags[i] ? ", đã đánh dấu" : ""}">${state.flags[i]?"⚑":""}${i + 1}</button>`).join("")}
          </div>
        </div>

        <div class="card pl-question">
          <div class="pl-q-top">
            <span class="pill pill-sm">${q.level}</span>
            <span class="tiny muted">${q.audio ? "Nghe và chọn đáp án đúng" : "Chọn đáp án đúng"}</span>
          </div>
          ${q.audio ? `
            <div class="pl-audio">
              <button class="pl-audio-btn" data-act="audio" aria-label="Phát bài nghe">${LF.icon("play")}</button>
              <div class="pl-wave" aria-hidden="true">
                ${Array.from({ length: 26 }, (_, i) => `<i style="height:${8 + ((i * 7) % 22)}px;animation-delay:${(i % 8) * 0.07}s"></i>`).join("")}
              </div>
              <div class="pl-audio-meta"><b>Bài nghe</b><span>Nhấn để nghe lại</span></div>
              <button class="btn-icon" data-act="audio" aria-label="Nghe lại">${LF.icon("volume")}</button>
            </div>` : ""}
          ${q.passage ? `<div class="pl-passage serif">${LF.util.esc(q.passage)}</div>` : ""}
          <h2 class="pl-prompt" tabindex="-1" data-landing>${LF.util.esc(q.prompt)}</h2>
          <div class="pl-options">
            ${q.options.map((opt, i) => `
              <button class="pl-option ${selected === i ? "sel" : ""}" data-act="option" data-i="${i}" aria-pressed="${selected === i}">
                <span class="pl-letter">${letters[i]}</span>
                <span>${LF.util.esc(opt)}</span>
                <span class="pl-check">${LF.icon("check")}</span>
              </button>`).join("")}
          </div>
          <footer class="pl-q-foot">
            <button class="btn btn-ghost" data-act="prev" ${state.index === 0 ? "disabled" : ""}>${LF.icon("arrow-left")} Câu trước</button>
            <div class="flex gap-8 items-center">
              <span class="tiny muted">${answered}/${qs.length} đã trả lời</span>
              <button class="btn btn-primary" data-act="next" ${selected === null ? "disabled" : ""}>
                ${state.index === qs.length - 1 ? "Nộp bài" : "Câu tiếp"} ${LF.icon(state.index === qs.length - 1 ? "check" : "arrow-right")}
              </button>
            </div>
          </footer>
        </div>
      </div>
    </div>`;
  }

  function resultHTML() {
    const r = state.result;
    const info = LF.data.levelInfo[r.level];
    const pct = Math.round((r.score / r.total) * 100);
    const labels = ["Nghe", "Ngữ pháp", "Từ vựng", "Đọc"];
    const keys = ["listening", "grammar", "vocab", "reading"];
    const values = keys.map(k => r.skills[k] || 0);
    const profile = LF.store.getProfile();
    const path = LF.data.buildPath(profile);
    const profileForPath = Object.assign({}, profile, { level: r.level });
    const pathUnits = LF.data.buildPath(profileForPath).slice(0, 3);
    return `<div class="placement">
      ${header()}
      <div class="pl-stage">
        <div class="card pl-result-card">
          <div class="pl-result-hero">
            <div>
              <span class="eyebrow"><span class="dot"></span>Kết quả đầu vào</span>
              <h1 class="display" tabindex="-1" data-landing>Gợi ý điểm bắt đầu <span class="text-gradient">${r.level}</span>.</h1>
              <p class="lede">${info.note}</p>
              <div class="flex wrap gap-8 mt-16">
                <span class="pill pill-primary">${LF.icon("target")} ${info.path}</span>
                <span class="pill">${r.score}/${r.total} câu đúng</span>
                <span class="pill">${pct}% chính xác</span>
              </div>
            </div>
            <div class="pl-score-ring">
              ${LF.ui.ring(pct, { size: 150, stroke: 11, label: r.score + "/" + r.total, sub: "câu đúng" })}
              <span class="pl-level-stamp">${r.level}</span>
            </div>
          </div>

          <div class="pl-result-grid">
            <div class="pl-chart card card-flat">
              <div class="section-head" style="margin-bottom:6px"><h3 class="section-title">Bản đồ kỹ năng</h3></div>
              ${LF.ui.radar(labels, values)}
            </div>
            <div class="pl-skills">
              <h3 class="section-title" style="margin-bottom:12px">Chi tiết từng kỹ năng</h3>
              ${keys.map((k, i) => `
                <div class="pl-skill-row">
                  <div class="flex justify-between"><span>${labels[i]}</span><b>${values[i]}%</b></div>
                  <div class="progress ${values[i] < 50 ? "warm" : ""}"><span style="width:${values[i]}%"></span></div>
                </div>`).join("")}
              <div class="pl-note">
                ${LF.icon("info")}
                <p>${values[0] < 60 ? "Nghe là kỹ năng nên ưu tiên: bắt đầu với bài ngắn, có phụ đề." : "Nền tảng nghe khá tốt — hãy tăng dần tốc độ và độ dài."} ${values[1] < 60 ? "Ngữ pháp cần ôn lại cấu trúc câu." : "Ngữ pháp ổn định, tập trung vào phản xạ."}</p>
              </div>
            </div>
          </div>

          <div class="pl-recommend">
            <div class="pl-recommend-head">
              <span class="icon-tile solid">${LF.icon("map")}</span>
              <div>
                <b>Lộ trình đề xuất: ${r.level} · ${info.path}</b>
                <span>Ba unit đầu tiên đã được điều chỉnh theo kết quả của bạn.</span>
              </div>
            </div>
            <div class="pl-path-chips">
              ${pathUnits.map((u, i) => `<span class="pill pill-lg">${i + 1}. ${u.title}</span>`).join("")}
            </div>
          </div>

          <div class="pl-result-actions">
            <button class="btn btn-primary btn-lg" data-act="finish">${LF.icon("home")} Áp dụng và học tiếp</button>
            <button class="btn btn-outline btn-lg" data-act="path">${LF.icon("map")} Giữ mức cũ</button>
            <button class="btn btn-ghost" data-act="retake">${LF.icon("rotate")} Làm lại</button>
          </div>
        </div>
      </div>
    </div>`;
  }

  function pageHTML() {
    if (state.phase === "intro") return introHTML();
    if (state.phase === "quiz") return quizHTML();
    return resultHTML();
  }

  function renderInto(root) {
    if (state.phase === "quiz" && state.shown !== state.index) LF.speech.stop();
    state.shown = state.index;
    if (state.phase === "quiz") LF.drafts.save("placement", { ...state, revision:JSON.stringify(LF.data.placement.questions) });
    LF.ui.keepFocus(root, () => { root.innerHTML = pageHTML(); });
  }

  function playAudio(root) {
    const q = LF.data.placement.questions[state.index];
    if (!q.audio) return;
    const wrap = root.querySelector(".pl-audio");
    if (wrap) wrap.classList.add("playing");
    LF.speech.speak(q.audio, {
      rate: 0.92,
      onend: () => {
        const w = root.querySelector(".pl-audio");
        if (w) w.classList.remove("playing");
      }
    });
  }

  return {
    render() { return `<div id="plRoot"></div>`; },

    mount(root) {
      state = {
        phase: "intro",
        index: 0,
        answers: Array(LF.data.placement.questions.length).fill(null),
        remaining: LF.data.placement.seconds,
        result: null
      };
      clearTimer();

      const draft = LF.drafts.read("placement");
      if (draft?.revision === JSON.stringify(LF.data.placement.questions) && Number.isFinite(draft.deadline) &&
          Array.isArray(draft.answers) && LF.data.placement.questions[draft.index]) {
        Object.assign(state,{phase:"quiz", index:draft.index, flags:draft.flags || {}, answers:draft.answers,
          deadline:draft.deadline, remaining:LF.drafts.left(draft.deadline)});
        if (state.remaining) { renderInto(root); startTimer(root); } else submit(root,true);
      }
      root.addEventListener("click", (e) => {
        if (state.phase === "quiz" && !LF.drafts.left(state.deadline)) return submit(root,true);
        const el = e.target.closest("[data-act]");
        if (!el) return;
        const act = el.getAttribute("data-act");
        if (act === "flag") { state.flags[state.index] = !state.flags[state.index]; renderInto(root); return; }
        if (act === "start") {
          state.phase = "quiz";
          state.remaining = LF.data.placement.seconds;
          state.deadline = LF.drafts.now() + state.remaining * 1000;
          state.flags = {};
          startTimer(root);
          renderInto(root);
        } else if (act === "skip") {
          const profile = LF.store.getProfile();
          LF.store.finishPlacement(profile.level || "A2");
          LF.ui.toast("Đã bỏ qua bài test. Bạn có thể làm lại trong Hồ sơ.", { icon: "info" });
          LF.router.nav("dashboard");
        } else if (act === "audio") {
          playAudio(root);
        } else if (act === "option") {
          state.answers[state.index] = Number(el.getAttribute("data-i"));
          LF.ui.sfx("tap");
          renderInto(root);
        } else if (act === "prev") {
          if (state.index > 0) { state.index--; renderInto(root); }
        } else if (act === "next") {
          if (state.answers[state.index] === null) {
            LF.ui.toast("Hãy chọn một đáp án trước khi tiếp tục", { icon: "info" });
            return;
          }
          if (state.index === LF.data.placement.questions.length - 1) submit(root, false);
          else { state.index++; renderInto(root); }
        } else if (act === "go") {
          state.index = Number(el.getAttribute("data-i"));
          renderInto(root);
        } else if (act === "quit") {
          dialog = LF.ui.modal({
            title: "Thoát bài kiểm tra?",
            subtitle: "Kết quả chưa được lưu. Bạn có thể làm lại bất cứ lúc nào.",
            actions: [
              { label: "Ở lại", class: "btn-ghost" },
              { label: "Thoát", class: "btn-danger", onClick: () => { LF.drafts.save("placement", null); clearTimer(); LF.speech.stop(); LF.router.nav(""); } }
            ]
          });
        } else if (act === "finish") {
          LF.store.finishPlacement(state.result.level);
          LF.router.nav("dashboard");
        } else if (act === "path") {
          LF.store.finishPlacement(LF.store.getProfile()?.level || "A2"); LF.router.nav("path");
        } else if (act === "retake") {
          state.phase = "quiz";
          state.index = 0;
          state.answers = Array(LF.data.placement.questions.length).fill(null);
          state.remaining = LF.data.placement.seconds;
          state.deadline = LF.drafts.now() + state.remaining * 1000;
          state.flags = {};
          state.result = null;
          startTimer(root);
          renderInto(root);
        }
      });

      renderInto(root);
    },

    unmount() {
      clearTimer();
    }
  };
})();