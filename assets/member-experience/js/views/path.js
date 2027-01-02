/* LinguaFlow — learning path: units, lesson nodes, checkpoint */
LF.views = LF.views || {};

LF.views.path = (function () {
  const { esc, clamp } = LF.util;
  const typeMeta = {
    listen: { label: "Luyện nghe", icon: "headphones", route: "listen" },
    speak: { label: "Luyện nói", icon: "mic", route: "speak" },
    read: { label: "Luyện đọc", icon: "book", route: "read" },
    write: { label: "Luyện viết", icon: "pen", route: "write" },
    chat: { label: "Hội thoại AI", icon: "message", route: "chat" },
    checkpoint: { label: "Kiểm tra", icon: "trophy", route: null }
  };

  function statusFor(index, done) {
    if (index < done) return "done";
    if (index === done) return "current";
    return "locked";
  }

  function unitHTML(unit, index, done) {
    const rows = unit.lessons.map((lesson, i) => {
      const globalIndex = index + i;
      const status = statusFor(globalIndex, done);
      const meta = typeMeta[lesson.type] || typeMeta.read;
      const nodeIcon = status === "done" ? "check" : status === "locked" ? "lock" : meta.icon;
      return `
        <button class="path-row ${status}" data-lesson="${lesson.id}" data-index="${globalIndex}" aria-label="${esc(lesson.title)} — ${status === "locked" ? "chưa mở khoá" : status === "done" ? "đã hoàn thành" : "bài hiện tại"}">
          <span class="path-node">
            ${LF.icon(nodeIcon)}
            ${status === "current" ? `<i class="path-pulse" aria-hidden="true"></i>` : ""}
          </span>
          <span class="path-card">
            <span class="path-card-top">
              <span class="path-type">${LF.icon(meta.icon)} ${meta.label}</span>
              <span class="path-xp">+${lesson.xp} XP</span>
            </span>
            <b class="path-title">${esc(lesson.title)}</b>
            <span class="path-sub">${esc(lesson.meta)}</span>
            ${status === "current"
              ? `<span class="path-start">Bắt đầu ngay ${LF.icon("arrow-right")}</span>`
              : status === "done"
                ? `<span class="path-state done">${LF.icon("check")} Đã hoàn thành</span>`
                : `<span class="path-state">${LF.icon("lock")} Hoàn thành bài trước để mở</span>`}
          </span>
        </button>`;
    }).join("");

    return `
      <section class="unit ${unit.tone}">
        <header class="unit-head">
          <span class="unit-badge">${LF.icon(unit.icon)}</span>
          <div class="unit-head-copy">
            <span class="unit-kicker">${esc(unit.kicker)}</span>
            <h3>${esc(unit.title)}</h3>
            <p>${esc(unit.sub)}</p>
          </div>
          <span class="pill pill-ghost">${unit.lessons.length} bài</span>
        </header>
        <div class="path-rows">
          ${unit.lessons.length>1?`<svg class="trail" viewBox="0 0 140 360" preserveAspectRatio="none" aria-hidden="true">
            <path d="M44 60 C44 120 98 120 98 180 S44 240 44 300"/></svg>`:""}${rows}</div>
      </section>`;
  }

  function header(profile, progress, total, done) {
    const level = profile.level || "B1";
    const info = LF.data.levelInfo[level] || LF.data.levelInfo.B1;
    const topic = LF.data.topicMeta[LF.data.topicFor(profile)];
    const pct = Math.round((done / total) * 100);
    return `
      <section class="sky-path">
        <div><span class="sky-kicker">${LF.icon("map")} Lộ trình của bạn · ${level}</span>
        <h2>${esc(info.path)}</h2>
        <p>${esc(topic?.label || "Du lịch")} · ${Number(profile.minutes)||20} phút mỗi ngày</p>
        <div class="sky-meter"><progress aria-label="Tiến độ lộ trình" value="${done}" max="${total}"></progress>
          <strong>${done}/${total} bài · ${pct}%</strong></div>
        <button class="sky-continue" data-continue>${done===total?"Ôn lại lộ trình":done?"Tiếp tục học":"Bắt đầu bài đầu tiên"} ${LF.icon("arrow-right")}</button></div>
        <div class="sky-scene" aria-hidden="true"><div class="sky-orbit"></div><img src="../assets/images/home/island.webp" alt=""></div>
      </section>`;
  }

  function sidePanel(profile, progress, done, total) {
    const article = LF.data.articleFor(profile);
    // LF.week do member-progress.js nạp sau; chưa có thì tuần để trống, có số liệu trang sẽ vẽ lại.
    const week=LF.week, monday=week?.monday(week.dayKey(Date.now()));
    const days=Array.from({length:7},(_,i)=>!!week&&(LF.official?.days||[]).includes(week.shift(monday,i)));
    return `
      <aside class="path-side">
        <section class="card card-pad">
          <div class="section-head">
            <div>
              <h3 class="section-title">Mục tiêu tuần</h3>
              <p class="section-sub">${days.filter(Boolean).length} ngày đã học · Mục tiêu 5 ngày</p>
            </div>
          </div>
          <div class="path-week">
            ${["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((d, i) => `
              <span class="${days[i] ? "on" : ""}">
                <i>${days[i] ? "✓" : ""}</i>
                <small>${d}</small>
              </span>`).join("")}
          </div>
          <div class="path-week-meta">
            <span>${LF.icon("flame")} ${progress.streak} ngày liên tiếp</span>
            <b>${done}/${total} bài</b>
          </div>
          <div class="progress sm mt-12"><span style="width:${clamp((done / total) * 100, 0, 100)}%"></span></div>
        </section>

        <section class="card card-pad path-note">
          <span class="icon-tile violet">${LF.icon("lightbulb")}</span>
          <div>
            <b>Gợi ý cho bạn</b>
            <p class="small muted">${esc(LF.data.styleTips[profile.style] || LF.data.styleTips.visual)}</p>
          </div>
        </section>

        <section class="card card-pad">
          <div class="section-head">
            <div>
              <h3 class="section-title">Sổ tay từ vựng</h3>
              <p class="section-sub">${article.title}</p>
            </div>
          </div>
          <div class="path-vocab">
            ${Object.keys(article.vocab).slice(0, 3).map(k => `
              <button class="path-vocab-row" data-say="${esc(article.vocab[k].word)}">
                <span><b>${esc(article.vocab[k].word)}</b><small>${esc(article.vocab[k].vi)}</small></span>
                ${LF.icon("volume")}
              </button>`).join("")}
          </div>
          <a class="link small mt-12" href="#/read">Mở bài đọc ${LF.icon("arrow-right")}</a>
        </section>

        <section class="card card-pad path-level">
          <b>Thấy trình độ chưa đúng?</b>
          <p class="small muted">Làm lại bài kiểm tra 3 phút để Lumi cập nhật lộ trình.</p>
          <a class="btn btn-outline btn-sm mt-12" href="#/placement">${LF.icon("rotate")} Kiểm tra lại</a>
        </section>
      </aside>`;
  }

  function render({ profile, progress }) {
    const units = LF.data.buildPath(profile);
    const total = units.reduce((s, u) => s + u.lessons.length, 0);
    const done = clamp(progress.stats.pathDone || 0, 0, total);
    let offset = 0;
    const unitsHTML = units.map(u => {
      const html = unitHTML(u, offset, done);
      offset += u.lessons.length;
      return html;
    }).join("");

    return `
      <div class="path sky-map">
        ${header(profile, progress, total, done)}
        <nav class="sky-tabs" aria-label="Đi đến chặng">
          ${units.map((u,i)=>`<button data-unit="${i}" aria-label="${esc(u.title)}" aria-pressed="${i===Math.min(units.length-1,Math.floor(done/3))}">${LF.icon(u.icon)} Chặng ${i+1}</button>`).join("")}
          <button data-depth aria-pressed="true">3D</button></nav>
        <div class="path-layout">
          <div class="path-map">${unitsHTML}</div>
          ${sidePanel(profile, progress, done, total)}
        </div>
      </div>`;
  }

  function findLesson(id) {
    const profile = LF.store.getProfile();
    const units = LF.data.buildPath(profile);
    let index = 0;
    for (const u of units) {
      for (const l of u.lessons) {
        if (l.id === id) return { lesson: l, unit: u, index };
        index++;
      }
    }
    return null;
  }

  function openLesson(id) {
    const found = findLesson(id);
    if (!found) return;
    const { lesson, unit, index } = found;
    const progress = LF.store.getProgress();
    const status = statusFor(index, progress.stats.pathDone || 0);
    const meta = typeMeta[lesson.type] || typeMeta.read;
    if (status === "locked") {
      LF.ui.sfx("wrong");
      LF.ui.toast("Hãy hoàn thành bài trước để mở khoá bài này.", { icon: "lock" });
      return;
    }
    LF.ui.sfx("tap");
    if (lesson.type === "checkpoint") { openCheckpoint(lesson); return; }
    LF.ui.modal({
      eyebrow: `${unit.kicker} · ${meta.label}`,
      title: lesson.title,
      subtitle: `${lesson.meta} · ${lesson.xp} XP`,
      body: `
        <div class="lesson-modal">
          <div class="lesson-modal-meta">
            <span class="pill pill-primary">${LF.icon("bolt")} ${lesson.xp} XP</span>
            <span class="pill pill-ghost">${LF.icon("clock")} ${lesson.meta.split("·")[0].trim()}</span>
            <span class="pill pill-ghost">${LF.icon("target")} ${(LF.store.getProfile().level || "B1")}</span>
          </div>
          <p class="small muted">${esc(lessonPreview(lesson.type, unit))}</p>
          ${status === "done" ? `<p class="pill pill-success mt-12">${LF.icon("check")} Bạn đã hoàn thành bài này — học lại vẫn được tính XP.</p>` : ""}
        </div>`,
      actions: [
        { label: "Để sau", class: "btn-ghost" },
        { label: "Bắt đầu học", icon: "play", class: "btn-primary", onClick: () => { LF.router.nav(meta.route); } }
      ]
    });
  }

  function lessonPreview(type, unit) {
    const lines = {
      listen: "Nghe hội thoại thật, chọn đáp án và viết lại câu bạn nghe được. Có thể nghe lại bao nhiêu lần tùy thích.",
      speak: "Nói to theo câu mẫu và nhận phản hồi về độ khớp, trọng âm và những âm cần luyện thêm.",
      read: "Đọc bài viết theo chủ đề bạn chọn, chạm vào từ mới để xem nghĩa và nghe phát âm.",
      write: "Viết 60–90 từ theo tình huống thực tế, nhận góp ý theo checklist và so sánh với bài mẫu.",
      chat: "Nhập vai cùng gia sư AI trong tình huống thật, chọn câu trả lời hoặc tự gõ câu của bạn."
    };
    return lines[type] || `Bài học thuộc ${unit.title}.`;
  }

  function openCheckpoint(lesson) {
    const qs = LF.data.placement.questions.filter(q => ["B1", "B2"].includes(q.level)).slice(0, 3);
    const body = `
      <div class="checkpoint" id="ckWrap">
        <p class="small muted mb-16">Ba câu hỏi tổng hợp nghe, đọc và ngữ pháp. Đạt 2/3 để nhận huy hiệu và XP.</p>
        ${qs.map((q, i) => `
          <div class="ck-q" data-q="${i}">
            <b class="ck-prompt">${i + 1}. ${esc(q.prompt || "Chọn đáp án đúng cho đoạn nghe.")}</b>
            ${q.audio ? `<button type="button" class="btn btn-soft btn-sm ck-listen" data-audio="${esc(q.audio)}">${LF.icon("volume")} Nghe đoạn hội thoại</button>` : ""}
            ${q.passage ? `<p class="ck-passage">${esc(q.passage)}</p>` : ""}
            <div class="ck-options">
              ${q.options.map((o, oi) => `<button type="button" class="ck-option" data-o="${oi}">${esc(o)}</button>`).join("")}
            </div>
          </div>`).join("")}
      </div>`;
    LF.ui.modal({
      eyebrow: "Unit 5 · Thử thách",
      title: lesson.title,
      subtitle: "15 phút · mở khoá huy hiệu",
      body,
      actions: [
        { label: "Để sau", class: "btn-ghost" },
        {
          label: "Nộp bài", icon: "check", class: "btn-primary",
          onClick: (close) => {
            const wrap = document.getElementById("ckWrap");
            if (wrap.querySelectorAll(".ck-option.sel").length < qs.length) {
              LF.ui.toast("Bạn còn câu chưa chọn đáp án.", { icon: "info" });
              return false;
            }
            let correct = 0;
            let answered = 0;
            qs.forEach((q, i) => {
              const qEl = wrap.querySelector(`.ck-q[data-q="${i}"]`);
              const sel = qEl.querySelector(".ck-option.sel");
              if (sel) {
                answered++;
                if (Number(sel.dataset.o) === q.answer) correct++;
              }
              qEl.querySelectorAll(".ck-option").forEach((btn, oi) => {
                btn.classList.toggle("right", oi === q.answer);
                btn.classList.toggle("wrong", !!sel && btn === sel && oi !== q.answer);
                btn.disabled = true;
              });
            });
            if (answered < qs.length) {
              LF.ui.toast("Bạn còn câu chưa chọn đáp án.", { icon: "info" });
              return false;
            }
            close();
            setTimeout(() => checkpointResult(correct, qs.length, lesson), 180);
          }
        }
      ]
    });
    const wrap = document.getElementById("ckWrap");
    wrap.addEventListener("click", (e) => {
      const audio = e.target.closest("[data-audio]");
      if (audio) { LF.speech.speak(audio.dataset.audio); return; }
      const opt = e.target.closest(".ck-option");
      if (!opt) return;
      opt.parentElement.querySelectorAll(".ck-option").forEach(b => b.classList.remove("sel"));
      opt.classList.add("sel");
      LF.ui.sfx("tap");
    });
  }

  function checkpointResult(correct, total, lesson) {
    const passed = correct >= 2;
    // Trên máy chủ và bản học thử, xu chỉ đến từ nhiệm vụ trong ví.
    const coins = document.querySelector('meta[name="lf-member"], meta[name="lf-trial"]') ? "" : " và +30 xu";
    if (passed) {
      LF.store.finishActivity("checkpoint", lesson.xp, 30);
      LF.ui.sfx("reward");
      LF.ui.confetti(120);
      if (LF.shell) LF.shell.refresh();
    } else {
      LF.ui.sfx("wrong");
    }
    LF.ui.modal({
      eyebrow: passed ? "Hoàn thành Unit 5" : "Chưa đạt",
      title: passed ? `${correct}/${total} câu đúng — xuất sắc!` : `${correct}/${total} câu đúng`,
      subtitle: passed ? `+${lesson.xp} XP${coins} đã được cộng vào tài khoản.` : "Cần đạt 2/3 câu. Ôn lại Unit 2 rồi thử lại nhé.",
      body: `
        <div class="ck-result ${passed ? "pass" : ""}">
          <div class="ck-result-ring">${LF.ui.ring(Math.round((correct / total) * 100), { size: 110, stroke: 9, label: `${correct}/${total}`, sub: "câu đúng" })}</div>
          <div>
            <b>${passed ? "Bạn đã sẵn sàng cho cấp độ tiếp theo." : "Kiến thức nền vẫn cần thêm một chút."}</b>
            <p class="small muted">${passed ? "Lumi ghi nhận nỗ lực của bạn trong 5 unit vừa qua. Hãy giữ nhịp và tiếp tục luyện mỗi ngày." : "Gợi ý: luyện lại bài nghe trong Unit 2 và đọc kỹ phần giải thích trước khi thử lại."}</p>
          </div>
        </div>`,
      actions: passed
        ? [{ label: "Về tổng quan", class: "btn-primary", onClick: () => LF.router.nav("dashboard") }]
        : [{ label: "Luyện lại", icon: "headphones", class: "btn-primary", onClick: () => LF.router.nav("listen") }, { label: "Đóng", class: "btn-ghost" }]
    });
    if (passed) setTimeout(() => { if (location.hash.includes("path")) LF.router.render(); }, 600);
  }

  function mount(root) {
    const map = root.querySelector(".sky-map");
    const depth = root.querySelector("[data-depth]");
    const update=value=>{
      // Nút 3D chỉ đổi bản đồ, không bật lại chuyển động người học đã tắt trong Hồ sơ.
      document.documentElement.dataset.motion=value&&LF.store.getProgress()?.motion!==false?"on":"off";
      map.classList.toggle("flat",!value);
      depth.setAttribute("aria-pressed",String(value));
      depth.textContent=value?"3D ✓":"Bật 3D";
    };
    update(localStorage.getItem("lf-map-depth")!=="off");
    depth.onclick=()=>{
      const on=map.classList.contains("flat");
      localStorage.setItem("lf-map-depth",on?"on":"off");update(on);
    };
    const scene=root.querySelector(".sky-path");
    if(matchMedia("(hover:hover) and (prefers-reduced-motion:no-preference)").matches) {
      scene.onpointermove=e=>{
        const r=scene.getBoundingClientRect();
        scene.style.setProperty("--tilt", ((e.clientX-r.left)/r.width-.5)*22+"deg");
        scene.style.setProperty("--rise", (.5-(e.clientY-r.top)/r.height)*18+"deg");
      };
      scene.onpointerleave=()=>{scene.style.removeProperty("--tilt");scene.style.removeProperty("--rise");};
    }
    root.querySelector("[data-continue]").onclick=()=> (root.querySelector(".path-row.current") || root.querySelector(".path-row")).click();
    root.querySelectorAll("[data-unit]").forEach(b=>b.onclick=()=>{
      root.querySelectorAll("[data-unit]").forEach(t=>t.setAttribute("aria-pressed",String(t===b)));
      const unit=root.querySelectorAll(".path-map .unit")[Number(b.dataset.unit)];
      unit.scrollIntoView({block:"start",behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"instant":"smooth"});
      unit.querySelector(".path-row").focus({preventScroll:true});
    });
    root.addEventListener("click", (e) => {
      const row = e.target.closest(".path-row");
      if (row) {
        if (row.dataset.index != null) openLesson(row.dataset.lesson);
        return;
      }
      const say = e.target.closest("[data-say]");
      if (say) { LF.speech.speak(say.dataset.say, { rate: 0.85 }); LF.ui.sfx("tap"); }
    });
  }

  return { render, mount };
})();