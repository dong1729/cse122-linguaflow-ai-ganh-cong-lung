/* LinguaFlow — rewards: missions, badges, shop, leaderboard */
LF.views = LF.views || {};

LF.views.rewards = (function () {
  const { esc, fmt } = LF.util;

  function unlockCount(p) {
    return LF.data.badges.filter(b => b.unlock(p)).length;
  }

  function topHTML(profile, p) {
    const activeDays = p.week.filter(v => v > 0).length;
    const challengePct = Math.round((activeDays / 7) * 100);
    const weeklyClaimed = p.claimed.includes("weekly");
    const weeklyReady = activeDays >= 5 && !weeklyClaimed;
    return `
      <div class="rewards-top">
        <section class="balance-card">
          <span class="eyebrow light"><span class="dot"></span>Ví xu LinguaFlow</span>
          <div class="balance-amount">${LF.icon("coin")}<b data-count="${p.coins}">0</b><small>xu</small></div>
          <p>Dùng xu để mở khoá vật phẩm và giữ chuỗi học của bạn. Kiếm thêm xu từ nhiệm vụ mỗi ngày.</p>
          <div class="balance-actions">
            <button class="btn btn-white btn-sm" data-scroll-shop>${LF.icon("gift")} Đổi quà</button>
            <span class="pill pill-ghost">${LF.icon("flame")} Chuỗi ${p.streak} ngày</span>
          </div>
        </section>
        <section class="challenge-card">
          <span class="pill pill-accent">${LF.icon("trophy")} Thử thách tuần</span>
          <h3>Học 5 ngày mỗi tuần</h3>
          <p class="small">Bạn đã học ${activeDays}/7 ngày tuần này. Đạt 5 ngày để nhận thêm 100 xu.</p>
          <div class="challenge-days">
            ${["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((d, i) => `
              <span class="${p.week[i] > 0 ? "on" : ""} ${i === 6 ? "today" : ""}">
                <i>${p.week[i] > 0 ? LF.icon("check") : ""}</i>
                <small>${d}</small>
              </span>`).join("")}
          </div>
          <div class="challenge-foot">
            <div class="progress sm"><span style="width:${challengePct}%"></span></div>
            <span class="tiny bold">${activeDays}/7 ngày</span>
          </div>
          ${weeklyClaimed
            ? `<span class="challenge-reward">${LF.icon("check")} Đã nhận 100 xu</span>`
            : weeklyReady
              ? `<button type="button" class="challenge-reward" data-claim="weekly" data-coins="100">${LF.icon("coin")} Nhận +100 xu</button>`
              : `<span class="challenge-reward">${LF.icon("coin")} +100 xu</span>`}
        </section>
      </div>`;
  }

  function missionTileHTML(m, p) {
    const target = m.target(p);
    const progress = Math.min(m.progress(p), target);
    const done = progress >= target;
    const claimed = p.claimed.includes(m.id);
    const pct = Math.round((progress / Math.max(1, target)) * 100);
    return `
      <div class="mission-tile card card-pad ${done ? "done" : ""}">
        <div class="mission-tile-top">
          <span class="mission-ico">${LF.icon(m.icon)}</span>
          <span class="mission-coins">${LF.icon("coin")} +${m.coins}</span>
        </div>
        <b>${m.title}</b>
        <p class="tiny muted">${m.desc}</p>
        <div class="mission-bar">
          <div class="progress xs"><span style="width:${pct}%"></span></div>
          <span class="tiny ${done ? "bold" : "muted"}">${fmt(progress)}/${fmt(target)}</span>
        </div>
        <div class="mission-tile-act">
          ${claimed
            ? `<span class="pill pill-success pill-sm">${LF.icon("check")} Đã nhận</span>`
            : done
              ? `<button class="btn btn-sm btn-primary" data-claim="${m.id}" data-coins="${m.coins}">Nhận ${m.coins} xu</button>`
              : `<span class="pill pill-ghost pill-sm">Đang làm</span>`}
        </div>
      </div>`;
  }

  function missionsHTML(p) {
    const pool = LF.data.missionDefs
      .filter(m => m.progress(p) >= m.target(p) && !p.claimed.includes(m.id))
      .reduce((s, m) => s + m.coins, 0);
    return `
      <section>
        <div class="section-head">
          <div>
            <h3 class="section-title">Nhiệm vụ hôm nay</h3>
            <p class="section-sub">Hoàn thành để nhận thêm xu — không có áp lực thời gian.</p>
          </div>
          <span class="pill pill-sun" id="rewardPool">${LF.icon("coin")} ${pool} xu có thể nhận</span>
        </div>
        <div class="grid g4 mission-tiles">
          ${LF.data.missionDefs.map(m => missionTileHTML(m, p)).join("")}
        </div>
      </section>`;
  }

  function badgesHTML(p) {
    const unlocked = unlockCount(p);
    return `
      <section>
        <div class="section-head">
          <div>
            <h3 class="section-title">Bộ sưu tập huy hiệu</h3>
            <p class="section-sub">${unlocked}/${LF.data.badges.length} huy hiệu đã mở khoá.</p>
          </div>
          <span class="pill pill-ghost">${LF.icon("award")} ${unlocked} huy hiệu</span>
        </div>
        <div class="badge-grid">
          ${LF.data.badges.map(b => {
            const ok = b.unlock(p);
            return `
              <div class="badge-tile ${ok ? "unlocked" : "locked"}">
                <span class="badge-ico ${b.tone}">${LF.icon(ok ? b.icon : "lock")}</span>
                <b>${esc(b.title)}</b>
                <p>${esc(b.desc)}</p>
                <span class="pill ${ok ? "pill-primary" : "pill-ghost"} pill-sm">${ok ? LF.icon("check") + " Đã mở" : LF.icon("lock") + " Chưa mở"}</span>
              </div>`;
          }).join("")}
        </div>
      </section>`;
  }

  function shopHTML(p) {
    return `
      <section id="shopSection">
        <div class="section-head">
          <div>
            <h3 class="section-title">Cửa hàng vật phẩm</h3>
            <p class="section-sub">Đổi xu lấy vật phẩm hỗ trợ nhịp học. Khung avatar áp dụng ngay.</p>
          </div>
          <span class="pill pill-sun">${LF.icon("coin")} ${fmt(p.coins)} xu hiện có</span>
        </div>
        <div class="grid g4 shop-grid">
          ${LF.data.shop.map(item => {
            const owned = p.owned.includes(item.id);
            return `
              <div class="shop-card card card-pad ${owned ? "owned" : ""}">
                <span class="icon-tile ${item.tone}">${LF.icon(item.icon)}</span>
                <b>${esc(item.title)}</b>
                <p class="tiny muted">${esc(item.desc)}</p>
                <div class="shop-foot">
                  ${owned
                    ? `<span class="pill pill-success pill-sm">${LF.icon("check")} Đã sở hữu</span>`
                    : `<button class="btn btn-sm btn-soft" data-buy="${item.id}" data-price="${item.price}" ${p.coins < item.price ? "disabled" : ""}>${LF.icon("coin")} ${fmt(item.price)} xu</button>`}
                </div>
              </div>`;
          }).join("")}
        </div>
      </section>`;
  }

  function leaderHTML(profile, p) {
    const rows = LF.data.leaderboard.map(r => r.you ? Object.assign({}, r, { name: profile.name, xp: p.xp, streak: p.streak }) : r)
      .sort((a, b) => b.xp - a.xp);
    return `
      <section class="card card-pad reward-leader">
        <div class="section-head">
          <div>
            <h3 class="section-title">Bảng xếp hạng thân thiện</h3>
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

  function serverWallet() { return '<section class="lf-store" aria-label="Ví và tủ đồ"></section>'; }
  function bindWallet(root) {
    const host=root.querySelector(".lf-store");
    if(host&&LF.studio)return LF.studio.mount(host);
    root.querySelector("[data-retry-wallet]")?.addEventListener("click",()=>location.reload());
  }
  function render({ profile, progress }) {
    if(document.querySelector('meta[name="lf-member"], meta[name="lf-trial"]'))return LF.wallet ? serverWallet(LF.wallet,progress) :
      '<div role="status" class="card card-pad">Đang đồng bộ ví xu… <button class="btn" data-retry-wallet="1">Thử lại</button></div>';
    return `
      <div class="rewards">
        ${topHTML(profile, progress)}
        ${missionsHTML(progress)}
        ${badgesHTML(progress)}
        ${shopHTML(progress)}
        ${leaderHTML(profile, progress)}
        <p class="tiny faint text-center">Xu và vật phẩm là dữ liệu demo lưu trên trình duyệt của bạn. Khung avatar San hô mở khoá ngay sau khi mua.</p>
      </div>`;
  }

  function mount(root) {
    if(document.querySelector('meta[name="lf-member"], meta[name="lf-trial"]'))return bindWallet(root);
    root.querySelectorAll("[data-count]").forEach(el => LF.util.countUp(el, Number(el.dataset.count), 900));

    root.addEventListener("click", (e) => {
      const t = e.target;
      if (t.closest("[data-scroll-shop]")) {
        const shop = root.querySelector("#shopSection");
        if (shop) shop.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      const claim = t.closest("[data-claim]");
      if (claim) {
        const id = claim.dataset.claim;
        const coins = Number(claim.dataset.coins) || 0;
        if (LF.store.claimMission(id, coins)) {
          LF.ui.sfx("reward");
          LF.ui.toast(`+${coins} xu — nhiệm vụ hoàn thành`, { type: "reward", icon: "gift" });
          LF.ui.confetti(46);
          claim.outerHTML = id === "weekly"
            ? `<span class="challenge-reward">${LF.icon("check")} Đã nhận ${coins} xu</span>`
            : `<span class="pill pill-success pill-sm">${LF.icon("check")} Đã nhận</span>`;
          const p = LF.store.getProgress();
          const pool = LF.data.missionDefs
            .filter(m => m.progress(p) >= m.target(p) && !p.claimed.includes(m.id))
            .reduce((s, m) => s + m.coins, 0);
          const poolEl = root.querySelector("#rewardPool");
          if (poolEl) poolEl.innerHTML = `${LF.icon("coin")} ${pool} xu có thể nhận`;
          const shopPill = root.querySelector("#shopSection .pill-sun");
          if (shopPill) shopPill.innerHTML = `${LF.icon("coin")} ${fmt(p.coins)} xu hiện có`;
        }
        return;
      }
      const buy = t.closest("[data-buy]");
      if (buy) {
        const id = buy.dataset.buy;
        const price = Number(buy.dataset.price) || 0;
        const item = LF.data.shop.find(s => s.id === id);
        if (!item) return;
        LF.ui.modal({
          eyebrow: "Cửa hàng LinguaFlow",
          title: `Đổi ${fmt(price)} xu?`,
          subtitle: `${item.title} — ${item.desc}`,
          body: `<div class="flex center gap-12"><span class="icon-tile ${item.tone}">${LF.icon(item.icon)}</span><p class="small muted">Số dư sau khi mua: <b>${fmt(LF.store.getProgress().coins - price)} xu</b>.</p></div>`,
          actions: [
            { label: "Để sau", class: "btn-ghost" },
            {
              label: "Xác nhận đổi", icon: "gift", class: "btn-primary",
              onClick: () => {
                const res = LF.store.buyItem(id, price);
                if (res.ok) {
                  LF.ui.sfx("reward");
                  LF.ui.toast(`Đã mở khoá: ${item.title}`, { type: "reward", icon: "sparkles" });
                  setTimeout(() => LF.ui.confetti(80), 100);
                  setTimeout(() => LF.router.render(), 250);
                } else {
                  LF.ui.toast(res.reason || "Không thể mua vật phẩm này.", { icon: "info" });
                }
              }
            }
          ]
        });
        return;
      }
    });
  }

  return { render, mount };
})();