/* LinguaFlow — AI conversation: scenario role-play with branching choices */
LF.views = LF.views || {};

LF.views.conversation = (function () {
  const { esc, similarity } = LF.util;
  let state = null;

  function init() {
    const profile = LF.store.getProfile();
    state = {
      phase: "pick",
      recommended: LF.data.scenarioFor(profile),
      scenario: null, nodeId: null,
      messages: [], score: 0, turns: 0,
      typing: false, showVi: true, draft: "",
      end: false, timer: null, returnTo: ""
    };
  }

  function clearTimer() {
    if (state.timer) { clearTimeout(state.timer); state.timer = null; }
  }

  function topHTML(title, sub, right) {
    return `
      <div class="practice-top">
        <button class="btn-icon" data-exit aria-label="Quay lại lộ trình">${LF.icon("arrow-left")}</button>
        <div class="practice-title">
          <span class="eyebrow"><span class="dot"></span>${esc(sub)}</span>
          <h2 role="heading" aria-level="1">${esc(title)}</h2>
        </div>
        <div class="practice-top-right">
          <span class="pill pill-primary">${LF.icon("bolt")} ${right || "Hội thoại AI"}</span>
          <button class="btn-icon" data-exit aria-label="Thoát">${LF.icon("x")}</button>
        </div>
      </div>`;
  }

  function pickHTML() {
    const list = Object.values(LF.data.scenarios);
    const rec = state.recommended;
    const ordered = [rec].concat(list.filter(s => s.id !== rec.id));
    return `
      <div class="practice">
        ${topHTML("Hội thoại cùng gia sư AI", "Nhập vai · Phản xạ nói", "AI")}
        <div class="scenario-head">
          <div>
            <h2>Chọn một tình huống để nhập vai.</h2>
            <p>AI đóng vai người đối thoại, còn bạn chọn hoặc tự gõ câu trả lời. Mỗi lượt đều có gợi ý nghĩa tiếng Việt.</p>
          </div>
          <span class="pill pill-sun">${LF.icon("sparkles")} Gợi ý cho bạn: ${esc(rec.title)}</span>
        </div>
        <div class="scenario-grid">
          ${ordered.map(s => `
            <button class="scenario-card card ${s.id === rec.id ? "recommended" : ""}" data-scenario="${s.id}">
              <span class="scenario-media">
                ${s.cover ? `<img src="${s.cover}" alt="">` : `<span class="icon-tile ${s.tone === "violet" ? "violet" : ""}">${LF.icon(s.icon)}</span>`}
                ${s.id === rec.id ? `<span class="pill pill-primary pill-sm rec-badge">${LF.icon("sparkles")} Phù hợp</span>` : ""}
              </span>
              <span class="scenario-body">
                <h3>${esc(s.title)}</h3>
                <p>${esc(s.desc)}</p>
                <span class="scenario-meta">
                  <span class="pill pill-ghost pill-sm">${LF.icon("target")} ${s.level}</span>
                  <span class="pill pill-ghost pill-sm">${LF.icon("bolt")} +${s.xp} XP</span>
                  <span class="pill pill-ghost pill-sm">${LF.icon("users")} ${esc(s.persona.name)}</span>
                </span>
              </span>
            </button>`).join("")}
        </div>
        <div class="aside-card mt-16">
          <h4>Cách hoạt động</h4>
          <ul>
            <li>${LF.icon("message")} <span>AI mở lời theo kịch bản thật, bạn phản hồi bằng cách chọn câu hoặc gõ tự do.</span></li>
            <li>${LF.icon("award")} <span>Câu lịch sự, tự nhiên được cộng điểm phản xạ và XP cao hơn.</span></li>
            <li>${LF.icon("volume")} <span>Chạm “Nghe” trên mỗi câu của AI để luyện nghe và nhại lại.</span></li>
          </ul>
        </div>
      </div>`;
  }

  function msgHTML(m, i) {
    if (m.who === "coach") {
      return `<div class="msg-coach">${LF.icon("lightbulb")} ${esc(m.text)}</div>`;
    }
    if (m.who === "user") {
      return `
        <div class="msg user">
          <div class="msg-body">
            <div class="msg-bubble">${esc(m.en)}</div>
            ${state.showVi && m.vi ? `<div class="msg-vi" style="text-align:right">${esc(m.vi)}</div>` : ""}
          </div>
        </div>`;
    }
    return `
      <div class="msg">
        <span class="avatar sm ${state.scenario.persona.tone}" style="align-self:flex-end">${esc(state.scenario.persona.initial)}</span>
        <div class="msg-body">
          <div class="msg-bubble">${esc(m.en)}</div>
          ${state.showVi && m.vi ? `<div class="msg-vi">${esc(m.vi)}</div>` : ""}
          <div class="msg-tools">
            <button data-say-msg="${i}">${LF.icon("volume")} Nghe</button>
          </div>
        </div>
      </div>`;
  }

  function chatHTML() {
    const s = state.scenario;
    const node = s.nodes[state.nodeId];
    const showChoices = !state.typing && !state.end && node && node.choices && node.choices.length;
    return `
      <div class="practice chat-practice">
        ${topHTML(s.title, `${s.persona.role} · ${s.level}`, `+${s.xp} XP`)}
        <div class="chat-shell card">
          <div class="chat-head">
            <span class="avatar ${s.persona.tone}">${esc(s.persona.initial)}</span>
            <div class="who">
              <b>${esc(s.persona.name)}</b>
              <span>${esc(s.persona.role)} · ${esc(s.title)}</span>
            </div>
            <div class="chat-head-actions">
              <button class="btn btn-ghost btn-sm" data-toggle-vi>${LF.icon("translate")} ${state.showVi ? "Ẩn nghĩa" : "Hiện nghĩa"}</button>
              <button class="btn btn-outline btn-sm" data-back-pick>${LF.icon("rotate")} Đổi kịch bản</button>
            </div>
          </div>
          <div data-tutor>Hội thoại mẫu · Phản hồi theo kịch bản</div><div class="chat-goals">
            ${s.goals.map(g => `<span class="pill pill-sm">${LF.icon("target")} ${esc(g)}</span>`).join("")}
            <span class="pill pill-sm pill-sun" style="margin-left:auto">${LF.icon("bolt")} Điểm phản xạ ${state.score}</span>
          </div>
          <div class="chat-scroll" id="chatScroll">
            <div class="chat-day">Bắt đầu hội thoại · ${esc(s.title)}</div>
            ${state.messages.map(msgHTML).join("")}
            ${state.typing ? `
              <div class="msg chat-typing">
                <span class="avatar sm ${s.persona.tone}" style="align-self:flex-end">${esc(s.persona.initial)}</span>
                <div class="msg-body"><div class="msg-bubble"><span class="typing"><i></i><i></i><i></i></span></div></div>
              </div>` : ""}
            ${showChoices ? `
              <div class="chat-choices">
                ${node.choices.map((c, i) => `
                  <button class="chat-choice" data-choice="${i}">
                    <b>${esc(c.text)}</b>
                    ${state.showVi ? `<span>${esc(c.vi)}</span>` : ""}
                    ${c.quality === "ok" ? `<span class="tiny faint">Gợi ý: có cách nói tự nhiên hơn</span>` : ""}
                  </button>`).join("")}
              </div>` : ""}
            ${state.end ? `
              <div class="chat-endbanner">${LF.icon("award")} Hội thoại đã kết thúc — xem lại điểm phản xạ và nhận XP.</div>
              <div class="result-actions" style="justify-content:flex-end;margin-top:4px">
                <button class="btn btn-primary btn-sm" data-end>${LF.icon("award")} Xem kết quả</button>
              </div>` : ""}
          </div>
          ${!state.end ? `
            <div class="chat-input">
              <input class="input" id="chatInput" placeholder="Gõ câu trả lời của bạn…" aria-label="Câu trả lời" ${state.typing ? "disabled" : ""} value="${esc(state.draft)}">
              <button class="chat-send" data-send ${state.typing ? "disabled" : ""} aria-label="Gửi">${LF.icon("send")}</button>
            </div>
            <div class="chat-input-note">Bản demo: AI đi theo kịch bản. Bạn có thể chọn gợi ý hoặc tự gõ câu của mình.</div>` : ""}
        </div>
      </div>`;
  }

  function summaryHTML() {
    const s = state.scenario;
    const pct = Math.round((state.score / Math.max(1, state.turns * 2)) * 100);
    return `
      <div class="practice">
        ${topHTML(s.title, "Kết thúc hội thoại", "Hoàn thành")}
        <div class="result-card card">
          ${LF.ui.ring(pct, { size: 128, stroke: 10, label: pct + "%", sub: "điểm phản xạ" })}
          <span class="eyebrow mt-12"><span class="dot"></span>Hoàn thành nhập vai</span>
          <h2 class="display" tabindex="-1" data-landing>${pct >= 80 ? "Bạn phản xạ rất tự nhiên!" : pct >= 60 ? "Cuộc hội thoại diễn ra tốt." : "Đã hoàn thành — thêm một bước tự tin."}</h2>
          <p class="muted small">Bạn đã hoàn thành ${state.turns} lượt trao đổi trong tình huống “${esc(s.title)}”. Những câu lịch sự và tự nhiên được cộng điểm phản xạ.</p>
          <div class="result-stats">
            <div><b>${state.turns}</b><span>lượt trao đổi</span></div>
            <div><b>${pct}%</b><span>điểm phản xạ</span></div>
            <div><b>+${s.xp}</b><span>XP nhận được</span></div>
          </div>
          <div class="flex wrap gap-6 mt-12 center">
            ${s.phrases.map(p => `<span class="pill pill-primary pill-sm">${esc(p)}</span>`).join("")}
          </div>
          <ul class="result-list">
            ${s.goals.map(g => `<li>${LF.icon("check")}<span>${esc(g)}</span></li>`).join("")}
          </ul>
          <div class="result-actions">
            <button class="btn btn-primary" data-go-path>${LF.icon("map")} Tiếp tục lộ trình</button>
            <button class="btn btn-outline" data-restart>${LF.icon("rotate")} Nhập vai lại</button>
            <button class="btn btn-ghost" data-back-pick>${LF.icon("message")} Kịch bản khác</button>
          </div>
        </div>
      </div>`;
  }

  function draw(root) {
    const html = state.phase === "pick" ? pickHTML() : state.phase === "summary" ? summaryHTML() : chatHTML();
    LF.ui.keepFocus(root, () => { root.innerHTML = html; });
    if (state.phase === "chat") {
      const box=root.querySelector("[data-tutor]");
      import("../../../../js/services/coach.js").then(({coachPanel})=>{
        if(box?.isConnected)coachPanel(box,{task:"chat",
          read:()=>[state.scenario.title,...state.messages.slice(-3).map(x=>x.en),root.querySelector("#chatInput")?.value].filter(Boolean).join("\n"),
          format:r=>r.reply+" · "+r.hint});
      }).catch(()=>{});
    }
    // Lượt của bạn: đưa con trỏ về chỗ vừa trả lời để nói tiếp ngay.
    if (state.returnTo && !state.typing && state.phase === "chat") {
      (root.querySelector("[data-end]") || root.querySelector(state.returnTo))?.focus({ preventScroll: true });
      state.returnTo = "";
    }
    scrollBottom(root);
  }

  function scrollBottom(root) {
    requestAnimationFrame(() => {
      const sc = root.querySelector("#chatScroll");
      if (sc) sc.scrollTop = sc.scrollHeight;
    });
  }

  function startScenario(id) {
    const scenario = LF.data.scenarios[id];
    if (!scenario) return;
    clearTimer();
    LF.speech.stop();
    state.scenario = scenario;
    state.nodeId = scenario.start;
    state.score = 0;
    state.turns = 0;
    state.end = false;
    state.typing = false;
    state.returnTo = ".chat-choice";
    state.draft = "";
    const node = scenario.nodes[scenario.start];
    state.messages = [{ who: "ai", en: node.ai, vi: node.vi }];
    state.phase = "chat";
  }

  function advance(nextId, root) {
    if (!nextId) { draw(root); return; }
    state.typing = true;
    draw(root);
    state.timer = setTimeout(() => {
      state.timer = null;
      const node = state.scenario.nodes[nextId];
      state.typing = false;
      if (!node) { state.end = true; draw(root); return; }
      state.nodeId = nextId;
      state.messages.push({ who: "ai", en: node.ai, vi: node.vi });
      if (node.end) state.end = true;
      draw(root);
    }, 950);
  }

  function handleChoice(index, root) {
    if (state.typing || state.end) return;
    const node = state.scenario.nodes[state.nodeId];
    const choice = node && node.choices ? node.choices[index] : null;
    if (!choice) return;
    state.messages.push({ who: "user", en: choice.text, vi: choice.vi });
    state.score += choice.quality === "good" ? 2 : 1;
    state.turns += 1;
    if (choice.note) state.messages.push({ who: "coach", text: choice.note });
    LF.ui.sfx(choice.quality === "good" ? "correct" : "tap");
    state.returnTo = ".chat-choice";
    advance(choice.next, root);
  }

  function handleSend(root) {
    const input = root.querySelector("#chatInput");
    if (!input) return;
    const text = input.value.trim();
    if (!text) { LF.ui.toast("Hãy gõ câu trả lời hoặc chọn một gợi ý.", { icon: "info" }); return; }
    const node = state.scenario.nodes[state.nodeId];
    let best = null;
    let bestScore = 0;
    (node.choices || []).forEach(c => {
      const sim = similarity(text, c.text);
      if (sim > bestScore) { bestScore = sim; best = c; }
    });
    let quality = "ok";
    let nextId;
    if (best && bestScore >= 45) {
      quality = best.quality;
      nextId = best.next;
    } else {
      quality = /please|could|would|thank|sorry|excuse/i.test(text) ? "good" : "ok";
      nextId = (node.choices && node.choices[0] && node.choices[0].next) || "end";
    }
    state.messages.push({ who: "user", en: text, vi: "" });
    state.messages.push({
      who: "coach",
      text: quality === "good"
        ? "Câu trả lời lịch sự và tự nhiên — AI tiếp tục theo tình huống này."
        : "Bản demo hiểu câu của bạn ở mức cơ bản. Thử dùng “Could I…”, “I'd like…” để lịch sự hơn."
    });
    state.score += quality === "good" ? 2 : 1;
    state.turns += 1;
    state.draft = "";
    input.value = "";
    LF.ui.sfx(quality === "good" ? "correct" : "tap");
    state.returnTo = "#chatInput";
    advance(nextId, root);
  }

  function finish(root) {
    const s = state.scenario;
    if (state.phase === "summary") return;
    state.phase = "summary";
    LF.store.finishActivity("chat", s.xp, 10);
    if (LF.shell) LF.shell.refresh();
    LF.ui.sfx("reward");
    setTimeout(() => LF.ui.confetti(100), 160);
    LF.ui.toast(`Hoàn thành hội thoại · +${s.xp} XP`, { type: "reward", icon: "message" });
    draw(root);
  }

  function render() {
    init();
    return `<div class="practice-wrap"></div>`;
  }

  function mount(root) {
    draw(root);

    root.addEventListener("input", (e) => {
      if (e.target && e.target.id === "chatInput") state.draft = e.target.value;
    });

    root.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.isComposing && e.target.id === "chatInput") {
        e.preventDefault();
        handleSend(root);
      }
    });

    root.addEventListener("click", (e) => {
      const t = e.target;
      if (t.closest("[data-exit]")) {
        clearTimer();
        LF.speech.stop();
        LF.router.nav("path");
        return;
      }
      const sc = t.closest("[data-scenario]");
      if (sc) {
        LF.ui.sfx("tap");
        startScenario(sc.dataset.scenario);
        draw(root);
        return;
      }
      if (t.closest("[data-back-pick]")) {
        clearTimer();
        LF.speech.stop();
        state.phase = "pick";
        state.end = false;
        state.typing = false;
        draw(root);
        return;
      }
      if (t.closest("[data-toggle-vi]")) {
        state.showVi = !state.showVi;
        draw(root);
        return;
      }
      const choice = t.closest("[data-choice]");
      if (choice) {
        handleChoice(Number(choice.dataset.choice), root);
        return;
      }
      const say = t.closest("[data-say-msg]");
      if (say) {
        const m = state.messages[Number(say.dataset.sayMsg)];
        if (m) {
          LF.ui.sfx("tap");
          LF.speech.speak(m.en, { rate: 0.92 });
        }
        return;
      }
      if (t.closest("[data-send]")) { handleSend(root); return; }
      if (t.closest("[data-end]")) { finish(root); return; }
      if (t.closest("[data-restart]")) {
        const id = state.scenario.id;
        startScenario(id);
        draw(root);
        return;
      }
      if (t.closest("[data-go-path]")) LF.router.nav("path");
    });
  }

  function unmount() {
    clearTimer();
    LF.speech.stop();
    LF.speech.stopRecognition();
  }

  return { render, mount, unmount };
})();