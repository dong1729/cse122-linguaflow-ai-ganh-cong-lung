/* LinguaFlow — writing practice (V04): durable draft & history, simulated 4-criterion rubric AI, isolated from official submissions */
LF.views = LF.views || {};

LF.views.writing = (function () {
  const { esc, clamp } = LF.util;
  let state = null;
  let draftTimer = null;
  let aiTimer = null;
  let requestToken = 0;

  function allPrompts() {
    const map = LF.data.writingPrompts || {};
    return Object.keys(map).map((k) => map[k]);
  }

  function formatTime(iso) {
    if (!iso) return "";
    try {
      return new Date(iso).toLocaleString("vi-VN", {
        timeZone: "Asia/Ho_Chi_Minh",
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
      });
    } catch {
      return iso;
    }
  }

  function countWords(text) {
    return text.trim() ? text.trim().split(/\s+/).filter(Boolean).length : 0;
  }

  function loadPrompt(prompt) {
    const savedDraft = LF.store.getWritingDraft(prompt.id);
    const text = savedDraft ? savedDraft.text : "";
    state.prompt = prompt;
    state.text = text;
    state.baseline = text;
    state.savedAt = savedDraft ? savedDraft.updatedAt : null;
    state.aiStatus = "idle";
    state.aiError = "";
    state.analysis = null;
    state.inputSnapshot = "";
    state.sample = false;
    state.savedAttemptId = null;
  }

  function init() {
    const profile = LF.store.getProfile();
    const requested=new URLSearchParams(location.hash.split("?")[1]).get("prompt");
    const initial=allPrompts().find(p=>p.id===requested)||LF.data.writingFor(profile)||allPrompts()[0];
    state = {
      prompt: initial,
      text: "",
      savedAt: null,
      aiStatus: "idle",
      aiError: "",
      analysis: null,
      inputSnapshot: "",
      sample: false,
      failNext: false,
      awardedPrompts: {},
      showAllHistory: false,
      savedAttemptId: null,
    };
    loadPrompt(initial);
  }

  // Fallback tối thiểu nếu module JS chính chưa kịp nạp window.LF.rubricEvaluate
  function fallbackEvaluate(text, prompt) {
    const count = countWords(text);
    if (count < 10)
      throw new Error("Hãy viết ít nhất 10 từ trước khi nhận phản hồi mô phỏng.");
    const keywords = prompt.keywords || [];
    const found = keywords.filter((k) =>
      new RegExp("\\b" + k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "i").test(text),
    );
    const missing = keywords.filter((k) => !found.includes(k));
    const sentences = text.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean).length;
    const targetMin = prompt.targetMin || 60;
    const targetMax = prompt.targetMax || 100;
    const inRange = count >= targetMin && count <= targetMax;
    const tScore = Math.min(3, Math.max(0.6, Math.round((inRange ? 2.6 : Math.min(1, count / targetMin) * 2.2) * 10) / 10));
    const oScore = Math.min(2, Math.max(0.5, sentences >= 3 ? 1.5 : 0.8));
    const lScore = 2.0;
    const vScore = Math.min(2, Math.max(0.4, Math.round((0.5 + (keywords.length ? found.length / keywords.length : 0.5) * 1.5) * 10) / 10));
    const totalScore = Math.round((tScore + oScore + lScore + vScore) * 10) / 10;
    return {
      isSimulated: true,
      wordCount: count,
      sentenceCount: sentences,
      foundKeywords: found,
      missingKeywords: missing,
      errors: [],
      rubricBreakdown: [
        { criterion: "Task fulfilment", maxScore: 3, score: tScore, note: `Hiện có ${count}/${targetMin}–${targetMax} từ.` },
        { criterion: "Organisation", maxScore: 2, score: oScore, note: `Bài gồm ${sentences} câu.` },
        { criterion: "Language use", maxScore: 3, score: lScore, note: "Kiểm tra thủ công thêm thì và chính tả." },
        { criterion: "Target vocabulary", maxScore: 2, score: vScore, note: `Đã dùng ${found.length}/${keywords.length} từ khóa.` },
      ],
      totalScore,
      bandLabel: totalScore >= 7.5 ? "Diễn đạt khá rõ" : "Cần bổ sung thêm ý và từ khóa",
      strengths: [inRange ? `Độ dài hợp lý (${count} từ).` : "Đã có bản nháp ban đầu."],
      improvements: missing.length ? [`Thử bổ sung từ khóa: ${missing.join(", ")}.`] : ["Đọc lại câu kết để tăng mạch lạc."],
      disclaimer: "Phản hồi được tạo bằng quy tắc mô phỏng cục bộ để tự luyện; không phải điểm chính thức.",
      explanation: "Điểm tham khảo tổng hợp từ độ dài, số câu và mức phủ từ khóa theo quy tắc cục bộ.",
    };
  }

  function runRubricEvaluation(text, prompt) {
    if (window.LF && typeof window.LF.rubricEvaluate === "function") {
      return window.LF.rubricEvaluate(text, prompt);
    }
    return fallbackEvaluate(text, prompt);
  }

  function headerHTML() {
    return `
      <div class="practice-top">
        <button class="btn-icon" data-exit aria-label="Quay lại lộ trình">${LF.icon("arrow-left")}</button>
        <div class="practice-title">
          <span class="eyebrow"><span class="dot"></span>Luyện viết tự do · ${esc(state.prompt.level)} · Không tính điểm lớp</span>
          <h2 role="heading" aria-level="1">${esc(state.prompt.title)}</h2>
        </div>
        <div class="practice-top-right">
          <span class="pill pill-primary">${LF.icon("bolt")} +${state.prompt.xp} XP</span>
          <button class="btn-icon" data-exit aria-label="Thoát bài học">${LF.icon("x")}</button>
        </div>
      </div>`;
  }

  const writingCovers = {
    daily: "topics/penci-daily.jpg",
    career: "topics/penci-workplace.jpg",
    academic: "topics/penci-technology.jpg",
    travel: "features/penci-writing.jpg",
  };

  function writingPicture(path) {
    return `<img src="../assets/images/${path}" width="480" height="480" alt="" decoding="async">`;
  }

  function promptSwitcherHTML() {
    const prompts = allPrompts();
    return `
      <div class="writing-prompt-bar" role="tablist" aria-label="Chọn đề luyện viết">
        ${prompts
          .map((p) => {
            const draft = LF.store.getWritingDraft(p.id);
            const count = LF.store.getWritingHistory(p.id).length;
            const active = p.id === state.prompt.id;
            return `
              <button type="button" role="tab" aria-selected="${active}" class="writing-prompt-pill ${active ? "active" : ""}" data-select-prompt="${esc(p.id)}">
                <span class="writing-deck-cover">${writingPicture(writingCovers[p.id] || "features/penci-writing.jpg")}</span>
                <span class="tiny bold">${esc(p.level)}</span>
                <b>${esc(p.title)}</b>
                <span class="tiny muted">${draft && draft.text.trim() ? "Có nháp" : "Chưa có nháp"}${count ? ` · ${count} lượt` : ""}</span>
              </button>`;
          })
          .join("")}
      </div>`;
  }

  function briefHTML() {
    const p = state.prompt;
    const rubric = p.rubric || [];
    const connectors = p.connectors || [];
    return `
      <aside class="brief-card card">
        <div class="flex gap-8 wrap items-center">
          <span class="pill pill-violet">${LF.icon("pen")} ${esc(p.level)}</span>
          <span class="pill pill-ghost pill-sm">${["email","message"].includes(p.genre) ? "Email / Tin nhắn" : "Đoạn văn"}</span>
        </div>
        <h2>${esc(p.title)}</h2>
        <p class="lede">${esc(p.brief)}</p>
        <div class="divider mt-16 mb-12"></div>
        <span class="tiny upper faint bold">Cần có trong bài</span>
        <ul class="checklist">
          ${p.checklist.map((c) => `<li>${LF.icon("check")}<span>${esc(c)}</span></li>`).join("")}
        </ul>
        <div class="mt-16">
          <span class="tiny upper faint bold">Từ khóa nên dùng (bấm để chèn)</span>
          <div class="keyword-chips">
            ${p.keywords.map((k) => `<button type="button" class="chip" data-kw="${esc(k)}">${LF.icon("plus")}${esc(k)}</button>`).join("")}
          </div>
        </div>
        ${
          connectors.length
            ? `<div class="mt-16">
                <span class="tiny upper faint bold">Từ nối gợi ý</span>
                <div class="keyword-chips">
                  ${connectors.map((c) => `<button type="button" class="chip" data-kw="${esc(c)}">${LF.icon("plus")}${esc(c)}</button>`).join("")}
                </div>
              </div>`
            : ""
        }
        ${
          rubric.length
            ? `<div class="mt-16">
                <span class="tiny upper faint bold">Rubric luyện tập (10 điểm · mô phỏng)</span>
                <ul class="writing-rubric-list">
                  ${rubric
                    .map(
                      (r) => `<li><div><b>${esc(r.criterion)}</b><small>${esc(r.description_vi || "")}</small></div><span>${r.maxScore}đ</span></li>`,
                    )
                    .join("")}
                </ul>
              </div>`
            : ""
        }
        <div class="ob-tip mt-16">${LF.icon("lightbulb")}<span>Mục tiêu ${p.targetMin}–${p.targetMax} từ. Kết quả AI chỉ để tự luyện và hoàn toàn tách biệt với điểm bài tập giảng viên chấm.</span></div>
      </aside>`;
  }

  function editorHTML() {
    const p = state.prompt;
    const draftLabel = state.savedAt
      ? `Đã lưu nháp lúc ${formatTime(state.savedAt)}`
      : "Nháp tự động lưu trên trình duyệt";
    return `
      <div class="editor-card card">
        <div class="editor-head">
          <div>
            <h3 class="section-title">Bài viết của bạn</h3>
            <p class="section-sub">${LF.icon("info")} Lưu nháp và lịch sử riêng cho tài khoản này; không nộp vào bảng điểm lớp.</p>
          </div>
          <span class="pill pill-ghost" id="wcBadge">0 từ</span>
        </div>
        <textarea class="textarea" id="writeArea" placeholder="Bắt đầu viết tiếng Anh tại đây…" aria-label="Bài viết của bạn">${esc(state.text)}</textarea>
        <div class="editor-meta">
          <div class="progress sm"><span id="wcBar" style="width:0%"></span></div>
          <span id="wcCount">0 / ${p.targetMin}–${p.targetMax} từ</span>
          <span class="tiny muted" id="draftStatus">${esc(draftLabel)}</span>
        </div>
        <div class="editor-actions">
          <button type="button" class="btn btn-primary" data-review ${state.aiStatus === "loading" ? "disabled" : ""}>${LF.icon("sparkles")} Phân tích AI mô phỏng</button>
          <button type="button" class="btn btn-soft" data-save-draft>${LF.icon("check")} Lưu nháp</button>
          <button type="button" class="btn btn-ghost" data-sample-toggle>${LF.icon("book")} ${state.sample ? "Ẩn bài mẫu" : "Xem bài mẫu"}</button>
          <button type="button" class="btn btn-ghost" data-clear>${LF.icon("trash")} Xóa</button>
          <label hidden style="display:none" class="writing-fail-toggle tiny muted">
            <input type="checkbox" id="aiFailToggle" ${state.failNext ? "checked" : ""}> Thử lỗi AI
          </label>
        </div>
        <div data-coach class="mt-8"></div>${aiPanelHTML()}
        <div class="sample-box ${state.sample ? "show" : ""}" id="sampleBox">
          <b>Bài mẫu tham khảo (minh họa)</b>
          <div class="mt-8" lang="en">${esc(p.sample)}</div>
        </div>
      </div>`;
  }

  function aiPanelHTML() {
    if (state.aiStatus === "idle") return "";
    if (state.aiStatus === "loading") {
      return `
        <div class="feedback-panel" aria-live="polite">
          <div class="writing-ai-loading"><span class="spinner"></span><span>Đang phân tích bài viết bằng quy tắc mô phỏng cục bộ…</span></div>
        </div>`;
    }
    if (state.aiStatus === "error") {
      return `
        <div class="feedback-panel" aria-live="polite">
          <div class="fb bad">
            ${LF.icon("alert")}
            <div>
              <b>Chưa thể tạo gợi ý AI mô phỏng</b>
              <div>${esc(state.aiError)}</div>
            </div>
          </div>
          <div class="flex wrap gap-8 mt-12">
            <button type="button" class="btn btn-primary btn-sm" data-ai-retry>${LF.icon("rotate")} Thử lại</button>
            <button type="button" class="btn btn-ghost btn-sm" data-ai-manual>${LF.icon("pen")} Tự rà thủ công</button>
          </div>
        </div>`;
    }
    if (state.aiStatus === "rejected") {
      return `
        <div class="feedback-panel" aria-live="polite">
          <p class="tiny muted">Đã từ chối gợi ý AI. Bản nháp của bạn được giữ nguyên và chưa lưu thêm lượt vào lịch sử.</p>
        </div>`;
    }
    if (state.aiStatus === "manual") {
      return `
        <div class="feedback-panel" aria-live="polite">
          <p class="tiny muted">Đang ở chế độ tự rà thủ công theo checklist bên trái. Bạn vẫn có thể lưu nháp bình thường.</p>
        </div>`;
    }

    const a = state.analysis;
    if (!a) return "";
    const p = state.prompt;
    const isStale = state.text.trim() !== state.inputSnapshot.trim();
    const pct = clamp(Math.round((a.totalScore / 10) * 100), 0, 100);
    return `
      <div class="feedback-panel" aria-live="polite">
        <div class="writing-ai-banner">
          <span class="pill pill-violet pill-sm">${LF.icon("sparkles")} AI MÔ PHỎNG · QUY TẮC CỤC BỘ</span>
          <span class="tiny muted">Phản hồi luyện tập · Không phải điểm chính thức</span>
        </div>
        <div class="feedback-score mt-12">
          ${LF.ui.ring(pct, { size: 88, stroke: 8, label: `${a.totalScore}/10`, sub: "mô phỏng" })}
          <div>
            <b class="small">${esc(a.bandLabel)}</b>
            <p class="tiny muted mt-4">${a.wordCount} từ · ${a.sentenceCount} câu · ${a.foundKeywords.length}/${p.keywords.length} từ khóa</p>
          </div>
          ${state.savedAttemptId ? `<span class="pill pill-sun ml-auto">Đã lưu lịch sử</span>` : ""}
        </div>

        <div class="writing-rubric-breakdown">
          ${a.rubricBreakdown
            .map((r) => {
              const rPct = clamp(Math.round((r.score / Math.max(0.1, r.maxScore)) * 100), 0, 100);
              return `
                <div class="writing-rubric-row">
                  <div class="flex between items-center">
                    <b>${esc(r.criterion)}</b>
                    <span class="tiny bold">${r.score}/${r.maxScore}</span>
                  </div>
                  <div class="progress sm"><span style="width:${rPct}%"></span></div>
                  <p class="tiny muted">${esc(r.note)}</p>
                </div>`;
            })
            .join("")}
        </div>

        <div class="writing-fb-columns mt-12">
          <div>
            <span class="tiny upper faint bold">Điểm tốt</span>
            <div class="feedback-items mt-8">
              ${a.strengths
                .map(
                  (s) => `<div class="feedback-item"><span class="ok-ico">${LF.icon("check")}</span><span>${esc(s)}</span></div>`,
                )
                .join("")}
            </div>
          </div>
          <div>
            <span class="tiny upper faint bold">Gợi ý cải thiện</span>
            <div class="feedback-items mt-8">
              ${a.improvements
                .map(
                  (s) => `<div class="feedback-item"><span class="no-ico">${LF.icon("info")}</span><span>${esc(s)}</span></div>`,
                )
                .join("")}
            </div>
          </div>
        </div>

        <div class="flex wrap gap-6 mt-12">
          ${p.keywords
            .map((k) =>
              a.foundKeywords.includes(k)
                ? `<span class="used-kw">${LF.icon("check")}${esc(k)}</span>`
                : `<span class="miss-kw">${esc(k)}</span>`,
            )
            .join("")}
        </div>

        <div class="ob-tip mt-12">
          ${LF.icon("info")}
          <span><b>Vì sao có kết quả này?</b> ${esc(a.explanation)} ${esc(a.disclaimer)}</span>
        </div>

        <p data-stale ${isStale ? "" : "hidden"} class="tiny mt-8" style="color:var(--accent-ink)"><b>Nội dung bài viết vừa thay đổi.</b> Hãy bấm “Phân tích lại” trước khi lưu vào lịch sử.</p>

        <div class="flex wrap gap-8 mt-16">
          <button type="button" class="btn btn-primary btn-sm" data-ai-accept ${isStale || state.savedAttemptId ? "disabled" : ""}>${LF.icon("check")} ${state.savedAttemptId ? "Đã lưu vào lịch sử" : "Lưu vào lịch sử luyện viết"}</button>
          <button type="button" class="btn btn-soft btn-sm" data-ai-edit>${LF.icon("pen")} Sửa tiếp bài viết</button>
          <button type="button" class="btn btn-ghost btn-sm" data-ai-reject>${LF.icon("x")} Từ chối gợi ý</button>
          <button type="button" class="btn btn-ghost btn-sm" data-ai-retry>${LF.icon("rotate")} Phân tích lại</button>
        </div>
      </div>`;
  }

  function historyHTML() {
    const promptId = state.showAllHistory ? null : state.prompt.id;
    const rows = LF.store.getWritingHistory(promptId);
    const totalAll = LF.store.getWritingHistory().length;
    return `
      <section class="card writing-history-card">
        <div class="editor-head">
          <div>
            <h3 class="section-title">Lịch sử luyện viết của bạn (${rows.length})</h3>
            <p class="section-sub">Lưu cục bộ theo tài khoản để theo dõi tiến bộ qua các bản sửa; không phải điểm chính thức.</p>
          </div>
          ${
            totalAll > 0
              ? `<button type="button" class="btn btn-ghost btn-sm" data-toggle-history>${state.showAllHistory ? "Chỉ xem đề hiện tại" : `Xem tất cả đề (${totalAll})`}</button>`
              : ""
          }
        </div>
        ${
          rows.length
            ? `<div class="writing-history-list">
                ${rows
                  .map(
                    (item) => `
                  <article class="writing-history-item">
                    <div class="flex between items-center wrap gap-8">
                      <div>
                        <b>${esc(item.promptTitle || item.promptId)}</b>
                        <span class="tiny muted"> · ${esc(item.level || "")} · ${formatTime(item.createdAt)} · ${item.wordCount || 0} từ</span>
                      </div>
                      <span class="pill pill-violet pill-sm">${item.totalScore != null ? `${item.totalScore}/10 · Mô phỏng` : "Đã lưu"}</span>
                    </div>
                    <p class="writing-history-preview">${esc(String(item.text || "").slice(0, 180))}${String(item.text || "").length > 180 ? "…" : ""}</p>
                    ${
                      Array.isArray(item.rubricBreakdown) && item.rubricBreakdown.length
                        ? `<div class="flex wrap gap-6 mt-8">
                            ${item.rubricBreakdown
                              .map((r) => `<span class="pill pill-ghost pill-sm">${esc(r.criterion)}: ${r.score}/${r.maxScore}</span>`)
                              .join("")}
                          </div>`
                        : ""
                    }
                    <div class="flex wrap gap-8 mt-12">
                      <button type="button" class="btn btn-soft btn-sm" data-load-attempt="${esc(item.id)}">${LF.icon("rotate")} Nạp vào ô viết</button>
                      <button type="button" class="btn btn-ghost btn-sm" data-del-attempt="${esc(item.id)}">${LF.icon("trash")} Xóa</button>
                    </div>
                  </article>`,
                  )
                  .join("")}
              </div>`
            : `<p class="tiny muted">Chưa có lượt luyện nào được lưu cho đề này. Viết bài, chạy “Phân tích AI mô phỏng” rồi chọn “Lưu vào lịch sử luyện viết”.</p>`
        }
      </section>`;
  }

  function currentText(root) {
    const area = root.querySelector("#writeArea");
    return area ? area.value : state.text;
  }

  function updateCounter(root) {
    const text = currentText(root);
    state.text = text;
    const count = countWords(text);
    const p = state.prompt;
    const pct = clamp((count / p.targetMax) * 100, 0, 100);
    const bar = root.querySelector("#wcBar");
    const label = root.querySelector("#wcCount");
    const badge = root.querySelector("#wcBadge");
    if (bar) bar.style.width = pct + "%";
    if (label) label.textContent = `${count} / ${p.targetMin}–${p.targetMax} từ`;
    if (badge) badge.textContent = `${count} từ`;
  }

  function saveDraftNow(root, silent = false) {
    const text = currentText(root);
    if(silent&&text===state.baseline)return;
    const saved = LF.store.saveWritingDraft(state.prompt, text);
    const status = root.querySelector("#draftStatus");
    if (!saved) {
      if (status) status.textContent = "Chưa lưu được nháp trên thiết bị.";
      if (!silent) LF.ui.toast("Chưa lưu được nháp. Hãy thử lại.", { icon: "info" });
      return;
    }
    state.baseline = text;
    state.savedAt = saved.updatedAt;
    updateDraftBadge(root,text);
    if (status) status.textContent = `Đã lưu nháp lúc ${formatTime(state.savedAt)}`;
    if (!silent) {
      LF.ui.sfx("tap");
      LF.ui.toast("Đã lưu bản nháp luyện viết.", { icon: "check" });
    }
  }

  function draw(root) {
    root.innerHTML = `
      <div class="practice">
        ${headerHTML()}
        <section class="skill-banner skill-banner-writing" aria-label="Luyện viết tiếng Anh">
          <div><p class="eyebrow">Luyện viết tiếng Anh</p><h2>Viết, sửa và tiến bộ</h2><p>Chọn đề, viết nháp và xem gợi ý theo bốn tiêu chí.</p></div>
          <div class="learning-art">${writingPicture("features/penci-writing.jpg")}</div>
        </section>
        ${promptSwitcherHTML()}
        <div class="writing-layout">
          ${briefHTML()}
          <div class="flex-col gap-16">
            ${editorHTML()}
            ${historyHTML()}
          </div>
        </div>
      </div>`;
    updateCounter(root);
    const box=root.querySelector("[data-coach]");
    import("../../../../js/services/coach.js").then(({writingPanel})=>{
      if(box?.isConnected)writingPanel(box,root.querySelector("#writeArea"));
    }).catch(()=>{if(box)box.textContent="Chưa tải được công cụ sửa. Bạn vẫn có thể viết và lưu nháp."});
  }

  function startReview(root) {
    const text = currentText(root);
    state.text = text;
    saveDraftNow(root, true);

    try {
      runRubricEvaluation(text, state.prompt);
    } catch (err) {
      state.aiStatus = "error";
      state.aiError = err.message;
      state.analysis = null;
      draw(root);
      return;
    }

    const token = ++requestToken;
    state.aiStatus = "loading";
    state.aiError = "";
    state.savedAttemptId = null;
    draw(root);

    clearTimeout(aiTimer);
    aiTimer = setTimeout(() => {
      if (token !== requestToken) return;
      try {
        if (state.failNext) {
          throw new Error("AI mô phỏng tạm lỗi (thử nghiệm). Bạn có thể Thử lại hoặc Tự rà thủ công.");
        }
        state.analysis = runRubricEvaluation(text, state.prompt);
        state.inputSnapshot = text;
        state.aiStatus = "ready";
        LF.ui.sfx("tap");
      } catch (err) {
        state.aiStatus = "error";
        state.aiError = err.message;
        state.analysis = null;
      }
      draw(root);
      const panel = root.querySelector(".feedback-panel");
      if (panel) panel.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 550);
  }

  function render() {
    init();
    return `<div class="practice-wrap"></div>`;
  }

  function updateDraftBadge(root,text){
    const badge=root.querySelector(".writing-prompt-pill.active .tiny.muted");
    if(badge)badge.textContent=badge.textContent.replace(/^(Có nháp|Chưa có nháp)/,text.trim()?"Có nháp":"Chưa có nháp");
  }

  function restoreDraft(root){
    // A late response must never replace typing, a local draft or another prompt.
    const area=root.querySelector("#writeArea"),opened=state;
    let edited=false;
    area?.addEventListener("input",()=>{edited=true},{once:true});
    if(area&&!state.text&&LF.memberWriting){
      const id=state.prompt.id;
      LF.memberWriting(id).then(row=>{
        if(!row?.draftText||edited||!area.isConnected||state!==opened||id!==state.prompt.id||area.value||state.text||LF.store.getWritingDraft(id))return;
        area.value=state.text=state.baseline=row.draftText;state.savedAt=row.updatedAt;
        updateDraftBadge(root,row.draftText);
        updateCounter(root);
        const status=root.querySelector("#draftStatus");
        if(status)status.textContent="Đã mở bản nháp từ tài khoản";
      }).catch(()=>LF.ui.toast("Chưa tải được nháp từ tài khoản. Bạn vẫn có thể viết trên thiết bị này."));
    }

  }

  function mount(root){
    draw(root);
    restoreDraft(root);
    root.addEventListener("input", (e) => {
      if (e.target && e.target.id === "writeArea") {
        updateCounter(root);
        clearTimeout(draftTimer);
        const status = root.querySelector("#draftStatus");
        if (status) status.textContent = "Đang giữ nháp…";
        draftTimer = setTimeout(() => saveDraftNow(root, true), 600);
        if (state.aiStatus === "ready") {
          const acceptBtn = root.querySelector("[data-ai-accept]");
          const isStale = state.text.trim() !== state.inputSnapshot.trim();
          if (acceptBtn) acceptBtn.disabled = isStale || Boolean(state.savedAttemptId);
          const note = root.querySelector("[data-stale]");
          if (note) note.hidden = !isStale;
        }
      }
    });

    root.addEventListener("change", (e) => {
      if (e.target && e.target.id === "aiFailToggle") {
        state.failNext = e.target.checked;
      }
    });

    root.addEventListener("click", (e) => {
      const t = e.target;
      if (t.closest("[data-exit]")) {
        saveDraftNow(root, true);
        LF.router.nav("path");
        return;
      }

      const selectPrompt = t.closest("[data-select-prompt]");
      if (selectPrompt) {
        const nextId = selectPrompt.dataset.selectPrompt;
        const nextPrompt = LF.data.writingPrompts && LF.data.writingPrompts[nextId];
        if (!nextPrompt || nextPrompt.id === state.prompt.id) return;
        saveDraftNow(root, true);
        requestToken++;
        clearTimeout(aiTimer);
        clearTimeout(draftTimer);
        loadPrompt(nextPrompt);
        LF.ui.sfx("tap");
        draw(root);
        restoreDraft(root);
        return;
      }

      const kw = t.closest("[data-kw]");
      if (kw) {
        const area = root.querySelector("#writeArea");
        if (!area) return;
        const word = kw.dataset.kw;
        const pos = area.selectionStart != null ? area.selectionStart : area.value.length;
        const before = area.value.slice(0, pos);
        const after = area.value.slice(pos);
        const glue = before && !/\s$/.test(before) ? " " : "";
        area.value = before + glue + word + after;
        area.focus();
        area.setSelectionRange((before + glue + word).length, (before + glue + word).length);
        updateCounter(root);
        saveDraftNow(root, true);
        LF.ui.sfx("tap");
        return;
      }

      if (t.closest("[data-save-draft]")) {
        saveDraftNow(root, false);
        return;
      }

      if (t.closest("[data-clear]")) {
        if (!currentText(root).trim()) {
          LF.ui.toast("Bài viết đang trống.", { icon: "info" });
          return;
        }
        LF.ui.modal({
          title: "Xóa nội dung nháp hiện tại?",
          subtitle: "Các lượt đã lưu trong lịch sử luyện viết vẫn được giữ lại.",
          actions: [
            { label: "Giữ lại", class: "btn-ghost" },
            {
              label: "Xóa nháp",
              class: "btn-danger",
              onClick: () => {
                clearTimeout(draftTimer);
                state.text = state.baseline = "";
                state.savedAt = null;
                state.analysis = null;
                state.aiStatus = "idle";
                state.savedAttemptId = null;
                LF.store.clearWritingDraft(state.prompt);
                draw(root);
                LF.ui.toast("Đã xóa nháp hiện tại.", { icon: "trash" });
              },
            },
          ],
        });
        return;
      }

      if (t.closest("[data-sample-toggle]")) {
        state.sample = !state.sample;
        const box = root.querySelector("#sampleBox");
        if (box) box.classList.toggle("show", state.sample);
        root.querySelectorAll("[data-sample-toggle]").forEach((b) => {
          b.innerHTML = `${LF.icon("book")} ${state.sample ? "Ẩn bài mẫu" : "Xem bài mẫu"}`;
        });
        if (state.sample && box) box.scrollIntoView({ behavior: "smooth", block: "nearest" });
        return;
      }

      if (t.closest("[data-review]") || t.closest("[data-ai-retry]")) {
        startReview(root);
        return;
      }

      if (t.closest("[data-ai-manual]")) {
        requestToken++;
        clearTimeout(aiTimer);
        state.aiStatus = "manual";
        draw(root);
        root.querySelector("#writeArea")?.focus();
        return;
      }

      if (t.closest("[data-ai-reject]")) {
        requestToken++;
        state.aiStatus = "rejected";
        state.analysis = null;
        draw(root);
        return;
      }

      if (t.closest("[data-ai-edit]")) {
        const area = root.querySelector("#writeArea");
        if (area) {
          area.focus();
          area.setSelectionRange(area.value.length, area.value.length);
        }
        return;
      }

      if (t.closest("[data-ai-accept]")) {
        if (!state.analysis || state.text.trim() !== state.inputSnapshot.trim()) {
          LF.ui.toast("Hãy phân tích lại sau khi chỉnh sửa bài.", { icon: "info" });
          return;
        }
        const saved = LF.store.saveWritingAttempt(state.prompt, {
          text: state.text,
          wordCount: state.analysis.wordCount,
          totalScore: state.analysis.totalScore,
          rubricBreakdown: state.analysis.rubricBreakdown,
          strengths: state.analysis.strengths,
          improvements: state.analysis.improvements,
          foundKeywords: state.analysis.foundKeywords,
        });
        if (!saved) {
          LF.ui.toast("Chưa lưu được phản hồi. Bài viết vẫn còn trong ô soạn thảo.", { icon: "info" });
          return;
        }
        state.savedAttemptId = saved.id;
        state.savedAt = saved.createdAt;
        if (!state.awardedPrompts[state.prompt.id]) {
          state.awardedPrompts[state.prompt.id] = true;
          LF.store.finishActivity("write", state.prompt.xp, 5);
          if (LF.shell) LF.shell.refresh();
          LF.ui.sfx("reward");
          setTimeout(() => LF.ui.confetti(56), 100);
          LF.ui.toast(`Đã lưu lịch sử luyện viết · +${state.prompt.xp} XP (không tính điểm lớp)`, {
            type: "reward",
            icon: "pen",
          });
        } else {
          LF.ui.sfx("tap");
          LF.ui.toast("Đã lưu bản viết vào lịch sử luyện tập.", { icon: "check" });
        }
        draw(root);
        return;
      }

      if (t.closest("[data-toggle-history]")) {
        state.showAllHistory = !state.showAllHistory;
        draw(root);
        return;
      }

      const loadBtn = t.closest("[data-load-attempt]");
      if (loadBtn) {
        const entry = LF.store.getWritingHistory().find((item) => item.id === loadBtn.dataset.loadAttempt);
        if (!entry) return;
        const targetPrompt =
          (LF.data.writingPrompts && LF.data.writingPrompts[entry.promptId]) || state.prompt;
        saveDraftNow(root, true);
        clearTimeout(draftTimer);
        const load = () => {
          requestToken++;
          clearTimeout(aiTimer);
          state.prompt = targetPrompt;
          state.text = state.baseline = entry.text || "";
          state.aiStatus = "idle";
          state.analysis = null;
          state.savedAttemptId = null;
          const saved = LF.store.saveWritingDraft(targetPrompt, state.text);
          state.savedAt = saved ? saved.updatedAt : null;
          draw(root);
          LF.ui.toast("Đã nạp bản viết cũ vào trình soạn thảo.", { icon: "check" });
          root.querySelector("#writeArea")?.focus();
        };
        // Nháp chưa có trong lịch sử sẽ mất hẳn khi bị ghi đè, nên hỏi trước.
        const draft = (LF.store.getWritingDraft(targetPrompt.id)?.text || "").trim();
        const kept = !draft || LF.store.getWritingHistory(targetPrompt.id).some((row) => (row.text || "").trim() === draft);
        if (kept) { load(); return; }
        LF.ui.modal({
          title: "Thay bản nháp đang viết?",
          subtitle: "Bản nháp của đề này chưa lưu vào lịch sử và sẽ mất khi nạp bản cũ.",
          actions: [
            { label: "Giữ bản nháp", class: "btn-ghost" },
            { label: "Nạp bản cũ", class: "btn-primary", onClick: load },
          ],
        });
        return;
      }

      const delBtn = t.closest("[data-del-attempt]");
      if (delBtn) {
        const attemptId = delBtn.dataset.delAttempt;
        LF.ui.modal({
          title: "Xóa lượt luyện viết này?",
          subtitle: "Lượt đã xóa không khôi phục lại được.",
          actions: [
            { label: "Giữ lại", class: "btn-ghost" },
            {
              label: "Xóa",
              class: "btn-danger",
              onClick: () => {
                // Lịch sử có thể đang hiện mọi đề: đồng bộ đúng đề của lượt vừa xóa.
                const item = LF.store.getWritingHistory().find((row) => row.id === attemptId);
                LF.store.deleteWritingAttempt(LF.data.writingPrompts?.[item?.promptId] || state.prompt, attemptId);
                if (state.savedAttemptId === attemptId) state.savedAttemptId = null;
                draw(root);
                LF.ui.toast("Đã xóa khỏi lịch sử luyện viết.", { icon: "trash" });
              },
            },
          ],
        });
      }
    });
  }

  function unmount() {
    clearTimeout(draftTimer);
    clearTimeout(aiTimer);
    requestToken++;
    if (state && state.prompt && state.text !== state.baseline) {
      LF.store.saveWritingDraft(state.prompt, state.text || "");
    }
  }

  return { render, mount, unmount };
})();