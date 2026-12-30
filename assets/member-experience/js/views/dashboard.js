/* LinguaFlow — dashboard: daily overview, missions, habits, progress */
LF.views = LF.views || {};

LF.views.dashboard = (function () {
  const { esc, fmt, clamp, levelFromXp, xpToNext, XP_PER_LEVEL, last7 } = LF.util;

  const dateLine = () => {
    const d = new Intl.DateTimeFormat("vi-VN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Ho_Chi_Minh" }).format(new Date());
    return d.charAt(0).toUpperCase() + d.slice(1);
  };

  function flatLessons(profile) {
    const out = [];
    LF.data.buildPath(profile).forEach(u => u.lessons.forEach(l => out.push(Object.assign({ unit: u }, l))));
    return out;
  }

  // Bảy ngày gần nhất, ô cuối là hôm nay; cùng nguồn với số ngày chuỗi nên hai chỗ luôn khớp.
  function studiedDays() {
    const week = LF.week, days = LF.official?.days || [];
    const today = week?.dayKey(Date.now());
    return Array.from({ length: 7 }, (_, i) => !!week && days.includes(week.shift(today, i - 6)));
  }

  function statCards(p) {
    const level = levelFromXp(p.xp);
    const levelPct = Math.round(((p.xp % XP_PER_LEVEL) / XP_PER_LEVEL) * 100);
    const done = p.stats.pathDone || 0;
    const hasAccuracy = typeof p.stats.accuracy === "number";
    const quizCount = (p.official && p.official.quizCount) || 0;
    return `
      <div class="card card-pad stat-card">
        <div class="stat-card-top">
          <span class="icon-tile">${LF.icon("bolt")}</span>
          <span class="pill pill-primary">Cấp ${level}</span>
        </div>
        <b class="stat-big" data-count="${p.xp}">0</b>
        <span class="stat-label">Tổng XP tích luỹ</span>
        <div class="progress sm mt-12"><span style="width:${levelPct}%"></span></div>
        <span class="stat-foot">${xpToNext(p.xp)} XP tới cấp ${level + 1}</span>
      </div>
      <div class="card card-pad stat-card">
        <div class="stat-card-top">
          <span class="icon-tile warm">${LF.icon("flame")}</span>
          <span class="pill pill-accent">Kỷ luật</span>
        </div>
        <b class="stat-big"><span data-count="${p.streak}">0</span><small> ngày</small></b>
        <span class="stat-label">Chuỗi học hiện tại</span>
        <div class="streak-dots mt-12">${studiedDays().map(on => `<i class="${on ? "on" : ""}"></i>`).join("")}</div>
        <span class="stat-foot">Kỷ lục cá nhân: ${p.bestStreak} ngày</span>
      </div>
      <div class="card card-pad stat-card">
        <div class="stat-card-top">
          <span class="icon-tile violet">${LF.icon("layers")}</span>
          <span class="pill pill-violet">Từ vựng</span>
        </div>
        <b class="stat-big" data-count="${p.stats.words}">0</b>
        <span class="stat-label">Thẻ từ đã nhớ (SRS)</span>
        <div class="stat-inline mt-12"><span class="muted">${(p.savedWords || []).length} từ trong sổ tay</span></div>
        <span class="stat-foot">${done} bài trong lộ trình đã xong</span>
      </div>
      <div class="card card-pad stat-card">
        <div class="stat-card-top">
          <span class="icon-tile sun">${LF.icon("chart")}</span>
          <span class="pill pill-sun">Chính xác</span>
        </div>
        ${hasAccuracy
          ? `<b class="stat-big"><span data-count="${p.stats.accuracy}">0</span><small>%</small></b>`
          : `<b class="stat-big">—</b>`}
        <span class="stat-label">Điểm quiz trung bình</span>
        <span class="stat-foot">${hasAccuracy ? `Trung bình ${quizCount} bài quiz đã nộp` : "Chưa đủ dữ liệu: hãy nộp một bài quiz"}</span>
      </div>
      <p class="metrics-source muted tiny" style="grid-column:1/-1">${LF.icon("info")} ${esc(LF.store.metricsSource())}. XP = 10 × thẻ đã nhớ + 25 × quiz + 15 × ngày chuỗi + XP lượt luyện; chuỗi tính theo ngày có hoạt động (giờ Việt Nam).</p>`;
  }

  function continueCard(profile, p) {
    const lessons = flatLessons(profile);
    const idx = clamp(p.stats.pathDone || 0, 0, lessons.length - 1);
    const lesson = lessons[idx];
    const type = lesson.type;
    const label = { listen: "Nghe", speak: "Nói", read: "Đọc", write: "Viết", chat: "Hội thoại AI", checkpoint: "Kiểm tra" }[type] || "Bài học";
    const route = type === "checkpoint" ? "path" : type;
    const done = clamp(p.stats.pathDone || 0, 0, lessons.length);
    const pct = Math.round((done / lessons.length) * 100);
    return `
      <section class="card continue-card">
        <div class="continue-media ${LF.data.lessonTone(type)}">
          <span class="continue-badge">${LF.icon(LF.data.lessonIcon(type))}</span>
          <div class="continue-wave" aria-hidden="true">${Array.from({ length: 14 }, (_, i) => `<i style="--h:${18 + ((i * 37) % 60)}%"></i>`).join("")}</div>
          <span class="pill pill-ghost continue-chip">${label} · ${lesson.unit.kicker}</span>
        </div>
        <div class="continue-body">
          <span class="eyebrow"><span class="dot"></span>Tiếp tục hành trình</span>
          <h3>${esc(lesson.title)}</h3>
          <p class="muted small">${esc(lesson.meta)} · <b>${lesson.xp} XP</b> khi hoàn thành</p>
          <div class="continue-progress">
            <div class="progress sm"><span style="width:${pct}%"></span></div>
            <span class="tiny muted">${done} / ${lessons.length} bài</span>
          </div>
          <div class="continue-actions">
            <button class="btn btn-primary" data-continue data-route="${route}">${LF.icon("play")} Học tiếp ${lesson.xp} XP</button>
            <a class="btn btn-ghost" href="#/path">Xem lộ trình ${LF.icon("arrow-right")}</a>
          </div>
        </div>
      </section>`;
  }

  function missionRows(p) {
    return LF.data.missionDefs.map(m => {
      const target = m.target(p);
      const progress = Math.min(m.progress(p), target);
      const done = progress >= target;
      const claimed = p.claimed.includes(m.id);
      const pct = Math.round((progress / Math.max(1, target)) * 100);
      return `
        <div class="mission-row ${done ? "done" : ""}">
          <span class="mission-ico">${LF.icon(m.icon)}</span>
          <div class="mission-main">
            <div class="mission-top">
              <b>${m.title}</b>
              <span class="mission-coins">${LF.icon("coin")} +${m.coins}</span>
            </div>
            <p class="tiny muted">${m.desc}</p>
            <div class="mission-bar">
              <div class="progress xs"><span style="width:${pct}%"></span></div>
              <span class="tiny ${done ? "bold" : "muted"}">${fmt(progress)}/${fmt(target)}</span>
            </div>
          </div>
          <div class="mission-act">
            ${claimed
              ? `<span class="pill pill-success pill-sm">${LF.icon("check")} Đã nhận</span>`
              : done
                ? `<button class="btn btn-sm btn-primary" data-claim="${m.id}" data-coins="${m.coins}">Nhận xu</button>`
                : `<span class="pill pill-ghost pill-sm">Đang làm</span>`}
          </div>
        </div>`;
    }).join("");
  }

  function missionsCard(p) {
    if(document.querySelector('meta[name="lf-member"], meta[name="lf-trial"]'))return `<section class="card card-pad missions-card">
      <h3 class="section-title">Ví xu LinguaFlow</h3>
      <p>${LF.wallet?.balance||0} xu · ${LF.wallet?.missions.filter(m=>!m.claimed && m.value>=m.goal).length||0} phần thưởng chờ nhận</p>
      <a class="btn btn-primary" href="#/rewards">Xem nhiệm vụ và đổi quà</a></section>`;
    const unclaimed = LF.data.missionDefs.filter(m => m.progress(p) >= m.target(p) && !p.claimed.includes(m.id));
    const pool = unclaimed.reduce((s, m) => s + m.coins, 0);
    return `
      <section class="card card-pad missions-card">
        <div class="section-head">
          <div>
            <h3 class="section-title">Nhiệm vụ hôm nay</h3>
            <p class="section-sub">Nhẹ nhàng, vừa sức — đủ để giữ nhịp mỗi ngày.</p>
          </div>
          <span class="pill pill-sun" id="missionPool">${LF.icon("coin")} ${pool} xu có thể nhận</span>
        </div>
        <div class="mission-list" id="missionList">${missionRows(p)}</div>
      </section>`;
  }

  function weekCard(p) {
    const days = last7();
    const max = Math.max(p.dailyGoal, ...p.week, 1);
    return `
      <section class="card card-pad week-card">
        <div class="section-head">
          <div>
            <h3 class="section-title">Nhịp học 7 ngày</h3>
            <p class="section-sub">Đều đặn quan trọng hơn dồn sức một ngày.</p>
          </div>
          <div class="segmented" role="group" aria-label="Chế độ xem">
            <button class="active">XP</button><button disabled>Phút</button>
          </div>
        </div>
        <div class="week-chart">
          <div class="week-goal-line" style="bottom:${Math.round((p.dailyGoal / max) * 100)}%">
            <span>Mục tiêu ${p.dailyGoal} XP</span>
          </div>
          ${p.week.map((v, i) => `
            <div class="week-col ${i === 6 ? "today" : ""}">
              <span class="week-val">${v > 0 ? v : ""}</span>
              <div class="week-track"><span class="week-fill" data-h="${clamp((v / max) * 100, 2, 100)}"></span></div>
              <span class="week-day">${days[i].label}</span>
            </div>`).join("")}
        </div>
        <div class="week-foot">
          <span>${LF.icon("flame")} Chuỗi ${p.streak} ngày — duy trì tới hết tuần nhé.</span>
          <span class="muted tiny">Tổng tuần: ${fmt(p.week.reduce((a, b) => a + b, 0))} XP</span>
        </div>
      </section>`;
  }

  function skillsCard(p) {
    // Đếm số lượt luyện thật theo kỹ năng; không phải điểm năng lực.
    const s = p.stats;
    const labels = ["Nghe", "Nói", "Đọc", "Viết", "Từ vựng"];
    const counts = [s.listen || 0, s.speak || 0, s.read || 0, s.write || 0, s.words || 0];
    const max = Math.max(1, ...counts);
    const values = counts.map(v => Math.round((v / max) * 100));
    return `
      <section class="card card-pad skill-card">
        <div class="section-head">
          <div>
            <h3 class="section-title">Bản đồ kỹ năng</h3>
            <p class="section-sub">Số lượt luyện theo kỹ năng (Từ vựng = thẻ đã nhớ), không phải điểm năng lực.</p>
          </div>
        </div>
        <div class="skill-radar">${LF.ui.radar(labels, values)}</div>
        <div class="skill-legend">
          ${labels.map((l, i) => `
            <div class="skill-item">
              <span>${l}</span>
              <div class="progress xs"><span style="width:${values[i]}%"></span></div>
              <b>${counts[i]}</b>
            </div>`).join("")}
        </div>
        <a class="link small mt-16" href="#/path">Luyện kỹ năng còn yếu ${LF.icon("arrow-right")}</a>
      </section>`;
  }

  function leaderCard(profile, p) {
    const rows = LF.data.leaderboard.map(r => r.you
      ? Object.assign({}, r, { name: profile.name, xp: p.xp, streak: p.streak })
      : r).sort((a, b) => b.xp - a.xp);
    return `
      <section class="card card-pad leader-card">
        <div class="section-head">
          <div>
            <h3 class="section-title">Nhóm học tuần này</h3>
            <p class="section-sub">Các bạn khác là dữ liệu minh hoạ; chỉ dòng của bạn là số thật.</p>
          </div>
          <span class="pill pill-ghost pill-sm">Dữ liệu demo</span>
        </div>
        <div class="leader-list">
          ${rows.map((r, i) => `
            <div class="leader-row ${r.you ? "you" : ""}">
              <span class="leader-rank ${i === 0 ? "gold" : ""}">${i + 1}</span>
              ${LF.ui.avatar(r.name, "sm", r.tone || "")}
              <span class="leader-who"><b>${esc(r.name)}${r.you ? " · bạn" : ""}</b><small>${r.streak} ngày liên tiếp</small></span>
              <span class="leader-xp">${fmt(r.xp)}<small>XP</small></span>
            </div>`).join("")}
        </div>
      </section>`;
  }

  function vocabCard(profile) {
    const article = LF.data.articleFor(profile);
    const keys = Object.keys(article.vocab).slice(0, 3);
    return `
      <section class="card card-pad vocab-card">
        <div class="section-head">
          <div>
            <h3 class="section-title">Từ vựng cho bạn</h3>
            <p class="section-sub">Từ bài “${esc(article.title)}”.</p>
          </div>
        </div>
        <div class="vocab-list">
          ${keys.map(k => {
            const v = article.vocab[k];
            return `
              <div class="vocab-row">
                <div class="vocab-word">
                  <b>${esc(v.word)}</b>
                  <span>${esc(v.ipa)} · ${esc(v.vi)}</span>
                </div>
                <button class="btn-icon vocab-speak" data-speak="${esc(v.word)}" aria-label="Nghe phát âm ${esc(v.word)}">${LF.icon("volume")}</button>
                <button class="btn-icon" data-vocab="${esc(k)}" data-article="${article.id}" aria-label="Xem nghĩa ${esc(v.word)}">${LF.icon("plus")}</button>
              </div>`;
          }).join("")}
        </div>
        <a class="link small mt-16" href="#/read">Đọc bài đầy đủ ${LF.icon("arrow-right")}</a>
      </section>`;
  }

  function planCard(profile, p) {
    const items = LF.data.todayPlan(profile, p);
    return `
      <section class="card card-pad">
        <div class="section-head">
          <div>
            <h3 class="section-title">Hôm nay cần học gì</h3>
            <p class="section-sub">Hệ thống chọn theo lộ trình, sức học và thời gian bạn có.</p>
            <span class="plan-head-note">${LF.icon("sparkles")} Tự điều chỉnh khi bạn bỏ lỡ buổi học</span>
          </div>
          <a class="btn btn-ghost btn-sm" href="#/planner">${LF.icon("calendar")} Xem lịch</a>
        </div>
        <div class="plan-list">
          ${items.map((item, i) => `
            <div class="plan-row ${i === 0 ? "next" : ""}">
              <span class="plan-kind ${item.tone}">${LF.icon(item.icon)}</span>
              <div class="plan-main">
                <div class="plan-top"><span class="plan-chip">${esc(item.chip)}</span><b>${esc(item.title)}</b></div>
                <p>${esc(item.desc)}</p>
                <div class="plan-meta">
                  <span>${LF.icon("clock")} ${item.minutes} phút</span>
                  <span>${LF.icon("bolt")} +${item.xp} XP</span>
                </div>
              </div>
              <button class="btn ${i === 0 ? "btn-primary" : "btn-ghost"} btn-sm plan-start" data-continue data-route="${esc(item.route)}">${i === 0 ? "Bắt đầu" : "Mở"} ${LF.icon("arrow-right")}</button>
            </div>`).join("")}
        </div>
      </section>`;
  }

  function bacCard(p) {
    const step = 80;
    const bac = Math.floor(p.xp / step) + 1;
    const into = p.xp % step;
    const pct = Math.round((into / step) * 100);
    const names = ["Người khởi đầu", "Người khám phá", "Người kết nối", "Người bền bỉ", "Người dẫn đường"];
    const name = names[Math.min(names.length - 1, bac - 1)];
    const pips = Math.floor((into / step) * 8);
    return `
      <section class="card card-pad bac-card">
        <div class="bac-top">
          <span class="bac-badge">${LF.icon("crown")}</span>
          <div class="bac-copy">
            <b>Bậc ${bac} · ${name}</b>
            <span>Cứ 80 XP bạn lên một bậc — mỗi bậc mở thêm phần thưởng.</span>
          </div>
        </div>
        <div class="bac-track" aria-hidden="true">
          ${Array.from({ length: 8 }, (_, i) => `<i class="${i < pips ? "on" : ""}"></i>`).join("")}
        </div>
        <div class="bac-foot">
          <span>Còn ${step - into} XP tới bậc ${bac + 1} · ${pct}%</span>
          <a href="#/rewards">Xem quà bậc ${LF.icon("gift")}</a>
        </div>
      </section>`;
  }

  function featureCard(profile, p) {
    const rows = LF.data.featureProgress(profile, p);
    return `
      <section class="card card-pad">
        <div class="section-head">
          <div>
            <h3 class="section-title">Tiến độ từng tính năng</h3>
            <p class="section-sub">Biết mình đang mạnh ở đâu, hụt chỗ nào.</p>
          </div>
        </div>
        <div class="feature-list">
          ${rows.map(r => {
            const pct = Math.round((r.done / Math.max(1, r.total)) * 100);
            return `
              <a class="feature-row" href="#/${esc(r.route)}">
                <span class="feature-ico ${r.tone}">${LF.icon(r.icon)}</span>
                <div class="feature-main">
                  <div class="feature-top"><b>${esc(r.label)}</b><span>${fmt(r.done)}/${fmt(r.total)}</span></div>
                  <div class="progress xs"><span style="width:${pct}%"></span></div>
                </div>
              </a>`;
          }).join("")}
        </div>
      </section>`;
  }

  function quickActions(p) {
    const due = LF.data.dueCount(p);
    return `
      <div class="quick-grid">
        <a class="quick-tile" href="#/flashcards">
          <span class="icon-tile violet">${LF.icon("layers")}</span>
          <span><b>${due ? `Ôn ${due} thẻ` : "Thẻ từ vựng"}</b><small>${due ? "Đến hạn hôm nay" : "Chưa có thẻ đến hạn"}</small></span>
        </a>
        <a class="quick-tile" href="#/pron">
          <span class="icon-tile warm">${LF.icon("volume")}</span>
          <span><b>Phát âm IPA</b><small>8 nhóm âm khó</small></span>
        </a>
        <a class="quick-tile" href="#/exams">
          <span class="icon-tile sun">${LF.icon("graduation")}</span>
          <span><b>Luyện đề</b><small>IELTS · TOEIC · CEFR</small></span>
        </a>
        <a class="quick-tile" href="#/dictionary">
          <span class="icon-tile primary">${LF.icon("search")}</span>
          <span><b>Từ điển</b><small>${(p.savedWords || []).length} từ đã lưu</small></span>
        </a>
      </div>`;
  }

  function render({ profile, progress }) {
    const p = progress;
    const goalPct = clamp((p.dailyXp / Math.max(1, p.dailyGoal)) * 100, 0, 100);
    const remain = Math.max(0, p.dailyGoal - p.dailyXp);
    return `
      <div class="dash">
        <section class="dash-hero">
          <div class="dash-hero-copy">
            <span class="eyebrow light"><span class="dot"></span>${dateLine()}</span>
            <h2 class="display">${LF.util.greeting()}, ${esc(profile.name)}.</h2>
            <p>${remain > 0
              ? `Còn ${remain} XP để chạm mục tiêu hôm nay. Một hoạt động ngắn là đủ — cứ học theo nhịp của bạn.`
              : "Bạn đã chạm mục tiêu hôm nay. Có thể ôn thêm một chút hoặc nghỉ ngơi."}</p>
            <div class="dash-hero-actions">
              <button class="btn btn-white" data-continue data-route="${(flatLessons(profile)[p.stats.pathDone || 0] || {}).type === "checkpoint" ? "path" : (flatLessons(profile)[p.stats.pathDone || 0] || {}).type || "path"}">${LF.icon("play")} Tiếp tục học</button>
              <a class="btn btn-on-dark" href="#/rewards">${LF.icon("gift")} Xem phần thưởng</a>
            </div>
          </div>
          <div class="dash-hero-goal">
            ${LF.ui.ring(goalPct, { size: 136, stroke: 10, label: fmt(p.dailyXp), sub: "XP hôm nay" })}
            <div class="dash-goal-meta">
              <span class="pill pill-ghost">${LF.icon("target")} Mục tiêu ${p.dailyGoal} XP</span>
              <span class="tiny">${p.streak} ngày liên tiếp · ${profile.level || "B1"}</span>
            </div>
          </div>
        </section>

        <div class="dash-stats grid g4">${statCards(p)}</div>

        ${quickActions(p)}

        <div class="dash-grid">
          <div class="dash-main">
            ${planCard(profile, p)}
            ${continueCard(profile, p)}
            ${missionsCard(p)}
            ${weekCard(p)}
          </div>
          <aside class="dash-side">
            ${bacCard(p)}
            ${skillsCard(p)}
            ${featureCard(profile, p)}
            ${leaderCard(profile, p)}
            ${vocabCard(profile)}
          </aside>
        </div>
      </div>`;
  }

  function mount(root) {
    root.querySelectorAll("[data-count]").forEach(el => {
      LF.util.countUp(el, Number(el.dataset.count), 1000);
    });

    requestAnimationFrame(() => {
      root.querySelectorAll(".week-fill").forEach(el => { el.style.height = el.dataset.h + "%"; });
    });

    ["[data-continue]", "[data-speak]", "[data-vocab]"].forEach(sel => {
      root.querySelectorAll(sel).forEach(el => {
        el.addEventListener("click", () => {
          if (sel === "[data-continue]") {
            LF.ui.sfx("tap");
            LF.router.nav(el.dataset.route || "path");
          } else if (sel === "[data-speak]") {
            LF.ui.sfx("tap");
            el.classList.add("playing");
            LF.speech.speak(el.dataset.speak, { rate: 0.9, onend: () => el.classList.remove("playing") });
          } else {
            openVocab(root, el.dataset.article, el.dataset.vocab);
          }
        });
      });
    });

    root.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-claim]");
      if (!btn) return;
      const id = btn.dataset.claim;
      const coins = Number(btn.dataset.coins) || 0;
      if (LF.store.claimMission(id, coins)) {
        LF.ui.sfx("reward");
        LF.ui.toast(`+${coins} xu — nhiệm vụ hoàn thành`, { type: "reward", icon: "gift" });
        LF.ui.confetti(46);
        btn.outerHTML = `<span class="pill pill-success pill-sm">${LF.icon("check")} Đã nhận</span>`;
        const p = LF.store.getProgress();
        const pool = LF.data.missionDefs
          .filter(m => m.progress(p) >= m.target(p) && !p.claimed.includes(m.id))
          .reduce((s, m) => s + m.coins, 0);
        const poolEl = root.querySelector("#missionPool");
        if (poolEl) poolEl.innerHTML = `${LF.icon("coin")} ${pool} xu có thể nhận`;
      }
    });
  }

  function openVocab(root, articleId, key) {
    const article = LF.data.articles[articleId] || LF.data.articles.travel;
    const v = article.vocab[key];
    if (!v) return;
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
            <button class="btn btn-soft btn-sm" id="vmSpeak">${LF.icon("volume")} Nghe phát âm</button>
            ${(LF.store.getProgress().savedWords || []).includes(v.word) ? `<span class="pill pill-primary pill-sm">${LF.icon("check")} Đã có trong sổ tay</span>` : ""}
          </div>
        </div>`,
      actions: [
        { label: "Đóng", class: "btn-primary" },
        { label: "Luyện trong bài đọc", icon: "book", onClick: () => LF.router.nav("read") }
      ]
    });
    document.getElementById("vmSpeak").addEventListener("click", () => LF.speech.speak(v.word, { rate: 0.85 }));
  }

  return { render, mount };
})();