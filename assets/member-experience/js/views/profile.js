/* LinguaFlow — profile: identity, personalization, settings */
LF.views = LF.views || {};

LF.views.profile = (function () {
  const { esc, fmt, levelFromXp, xpToNext } = LF.util;

  function joinedLabel(iso) {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "Hôm nay";
    return new Intl.DateTimeFormat("vi-VN", { month: "long", year: "numeric" }).format(d);
  }

  function heroHTML(profile, p) {
    const goal = LF.data.goals.find(g => g.id === profile.goal) || LF.data.goals[0];
    const level = profile.level || "B1";
    const minutes=Number(profile.minutes)||20;
    return `<section class="lf-panel lf-summary">
      <div class="lf-id">${LF.studio?.stage(LF.wallet?.equipped||{},8,72)||""}
      <div><small>HỒ SƠ · ${esc(level)}</small><h1>${esc(profile.name)}</h1><span>${esc(goal.label||goal.title)}</span></div></div>
      <div class="lf-journal"><b>${fmt(p.xp)} XP</b><span>${p.streak} ngày liên tiếp</span><span>${p.stats.words} từ</span></div>
      <div><strong>${minutes} phút · ${minutes*2} XP mỗi ngày</strong>
      <progress aria-label="Mục tiêu hôm nay" value="${p.dailyXp}" max="${2*minutes}"></progress>
      <small>Hôm nay đạt ${p.dailyXp} XP · ${LF.wallet?LF.wallet.balance+" xu":"Chưa kết nối ví"}</small></div>
      <div class="lf-actions"><button type="button" class="lf-btn lf-main" data-adjust>Chỉnh mục tiêu</button>
        <a href="#/rewards?tab=closet" class="lf-btn">Tủ đồ</a><button class="lf-btn" data-edit-name>Đổi tên</button></div>
    </section>`;
  }

  function goalHTML(profile) {
    return `
      <section class="card card-pad">
        <div class="section-head">
          <div>
            <h3 class="section-title">Mục tiêu học</h3>
            <p class="section-sub">Lumi dùng mục tiêu để chọn chủ đề và tình huống.</p>
          </div>
        </div>
        <div class="profile-goal-grid">
          ${LF.data.goals.map(g => `
            <button class="select-card" aria-pressed="${profile.goal === g.id}" data-goal="${g.id}">
              <span class="icon-tile ${g.id === "career" ? "sun" : g.id === "exam" ? "violet" : "warm"}">${LF.icon(g.icon)}</span>
              <span class="grow">
                <span class="sc-title">${esc(g.label)}</span>
                <span class="sc-sub">${esc(g.desc)}</span>
              </span>
              <span class="check">${LF.icon("check")}</span>
            </button>`).join("")}
        </div>
      </section>`;
  }

  function interestsHTML(profile) {
    return `
      <section class="card card-pad">
        <div class="section-head">
          <div>
            <h3 class="section-title">Sở thích nội dung</h3>
            <p class="section-sub">Chọn ít nhất 1, tối đa 4 — bài đọc và hội thoại sẽ xoay quanh các chủ đề này.</p>
          </div>
          <span class="pill pill-ghost pill-sm" id="interestCount">${(profile.interests || []).length}/4</span>
        </div>
        <div class="profile-interest-grid">
          ${LF.data.interests.map(it => `
            <button class="chip" aria-pressed="${(profile.interests || []).includes(it.id)}" data-interest="${it.id}">
              ${LF.icon(it.icon)} ${esc(it.label)}
            </button>`).join("")}
        </div>
      </section>`;
  }

  function minutesHTML(profile) {
    return `
      <section class="card card-pad">
        <div class="section-head">
          <div>
            <h3 class="section-title">Thời lượng mỗi ngày</h3>
            <p class="section-sub">Mục tiêu XP hôm nay được tính lại theo lựa chọn của bạn.</p>
          </div>
          <span class="pill pill-sun pill-sm">${LF.icon("bolt")} ${LF.store.getProgress().dailyGoal} XP/ngày</span>
        </div>
        <div class="ob-min-grid">
          ${LF.data.minuteOptions.map(o => `
            <button class="select-card min-card" aria-pressed="${Number(profile.minutes) === o.id}" data-min="${o.id}">
              <span class="sc-title">${o.label}</span>
              <span class="sc-sub">${o.desc}</span>
              <span class="check">${LF.icon("check")}</span>
            </button>`).join("")}
        </div>
      </section>`;
  }

  function styleHTML(profile) {
    return `
      <section class="card card-pad">
        <div class="section-head">
          <div>
            <h3 class="section-title">Cách học phù hợp</h3>
            <p class="section-sub">Gợi ý nhỏ xuất hiện trong lộ trình và các bài luyện.</p>
          </div>
        </div>
        <div class="profile-style-grid">
          ${LF.data.styles.map(s => `
            <button class="select-card" aria-pressed="${profile.style === s.id}" data-style="${s.id}">
              <span class="icon-tile ${s.id === "audio" ? "sun" : s.id === "reading" ? "violet" : s.id === "kinesthetic" ? "warm" : ""}">${LF.icon(s.icon)}</span>
              <span class="grow">
                <span class="sc-title">${esc(s.label)}</span>
                <span class="sc-sub">${esc(s.desc)}</span>
              </span>
              <span class="check">${LF.icon("check")}</span>
            </button>`).join("")}
        </div>
        <div class="ob-tip mt-16">${LF.icon("lightbulb")}<span>${esc(LF.data.styleTips[profile.style] || LF.data.styleTips.visual)}</span></div>
      </section>`;
  }

  function appearanceHTML(profile) {
    const cur = profile.theme || "system";
    const opts = [
      { id: "light", label: "Sáng", icon: "sun" },
      { id: "dark", label: "Tối", icon: "moon" },
      { id: "system", label: "Theo hệ thống", icon: "settings" }
    ];
    return `
      <section class="card card-pad">
        <div class="section-head">
          <div>
            <h3 class="section-title">Giao diện</h3>
            <p class="section-sub">Chọn nền sáng, tối hoặc theo cài đặt thiết bị.</p>
          </div>
        </div>
        <div class="segmented appearance-seg" role="group" aria-label="Giao diện">
          ${opts.map(o => `
            <button class="${cur === o.id ? "active" : ""}" aria-pressed="${cur === o.id}" data-appearance="${o.id}">
              ${LF.icon(o.icon)} ${o.label}
            </button>`).join("")}
        </div>
        <p class="tiny muted mt-12">Giao diện tối dùng bảng màu dịu hơn để học buổi đêm. Tuỳ chọn “Theo hệ thống” sẽ tự đổi khi thiết bị chuyển chế độ.</p>
      </section>`;
  }

  function settingsHTML(profile, p) {
    const level = profile.level || "B1";
    const info = LF.data.levelInfo[level] || LF.data.levelInfo.B1;
    return `
      <section class="card card-pad">
        <div class="section-head">
          <div>
            <h3 class="section-title">Cài đặt học tập</h3>
            <p class="section-sub">Điều chỉnh trải nghiệm theo môi trường của bạn.</p>
          </div>
        </div>
        <div class="setting-list">
          <div class="setting-row">
            <span class="icon-tile">${LF.icon("volume")}</span>
            <div class="grow"><b>Hiệu ứng âm thanh</b><span>Âm báo khi trả lời đúng, nhận thưởng.</span></div>
            <button class="switch" role="switch" aria-checked="${p.sound !== false}" aria-label="Hiệu ứng âm thanh" data-toggle="sound"></button>
          </div>
          <div class="setting-row">
            <span class="icon-tile violet">${LF.icon("sparkles")}</span>
            <div class="grow"><b>Chuyển động & hiệu ứng</b><span>Tắt để giảm chuyển động, phù hợp khi cần tập trung.</span></div>
            <button class="switch" role="switch" aria-checked="${p.motion !== false}" aria-label="Chuyển động" data-toggle="motion"></button>
          </div>
          <div class="setting-row">
            <span class="icon-tile sun">${LF.icon("target")}</span>
            <div class="grow"><b>Trình độ hiện tại: ${level} · ${esc(info.label)}</b><span>${esc(info.note)}</span></div>
            <a class="btn btn-outline btn-sm" href="#/placement">${LF.icon("rotate")} Kiểm tra lại</a>
          </div>
          <div class="setting-row">
            <span class="icon-tile warm">${LF.icon("bolt")}</span>
            <div class="grow"><b>Cấp ${levelFromXp(p.xp)} · ${fmt(p.xp)} XP</b><span>${xpToNext(p.xp)} XP nữa để lên cấp tiếp theo.</span></div>
            <span class="pill pill-primary pill-sm">${LF.icon("award")} ${fmt(p.xp)} XP</span>
          </div>
        </div>
      </section>`;
  }

  function dangerHTML() {
    return `
      <section class="card card-pad profile-danger">
        <div class="section-head">
          <div>
            <h3 class="section-title">Dữ liệu demo</h3>
            <p class="section-sub">Hồ sơ, XP và phần thưởng được lưu trong trình duyệt của bạn.</p>
          </div>
        </div>
        <div class="setting-row">
          <span class="icon-tile warm">${LF.icon("trash")}</span>
          <div class="grow"><b>Đặt lại toàn bộ</b><span>Xoá hồ sơ và tiến độ, quay về trang giới thiệu.</span></div>
          <button class="btn btn-danger btn-sm" data-reset>${LF.icon("rotate")} Đặt lại</button>
        </div>
      </section>`;
  }

  let group="", restore="";
  function render({profile,progress}){
    const panel=(id,title,body)=>`<details data-pref="${id}" class="lf-panel" ${group===id?"open":""}>
      <summary>${title}</summary>${body}</details>`;
    return `<div class="profile lf-account lf-settings">
      <aside class="lf-profile-info">${heroHTML(profile,progress)}
      <p data-pref-sync class="tiny muted" role="status"></p></aside>
      <div class="lf-settings-list">
        <div class="lf-settings-title"><h2>Tùy chỉnh trải nghiệm</h2><p>Chọn cách học, giọng đọc và giao diện của bạn.</p></div>
        ${panel("study","Học tập",minutesHTML(profile)+goalHTML(profile)+interestsHTML(profile)+styleHTML(profile))}
        ${panel("voice","Âm thanh",'<div data-profile-voice></div>')}
        ${panel("appearance","Giao diện",appearanceHTML({...profile,theme:window.LFSession.preference()})+'<a class="lf-btn" href="#/rewards?tab=shop&item=theme_library">Chọn bối cảnh</a>')}
        ${panel("lab","Thử nghiệm học tập",'<div data-labs></div><div data-milestone></div>')}
        ${panel("data","Dữ liệu và thông báo",settingsHTML(profile,progress)+`<p>${esc(LF.store.metricsSource())}. ${window.LFSession.scope==="server"?"Mục tiêu, sở thích, tên hiển thị, cách học, chế độ màu, vùng giọng và tốc độ đồng bộ theo tài khoản. Giọng cụ thể, hiệu ứng và âm báo lưu trên máy này.":"Bản thử lưu cài đặt trên trình duyệt này."}</p>`)}
        ${panel("help","Trợ giúp cùng Lumi",'<p>Chọn trang để xem lại cách học.</p><div class="lf-guide-list" data-guide-list></div>')}
        ${panel("account","Tài khoản",`<p>Tham gia ${joinedLabel(progress.joined)}</p><a class="lf-btn" href="#/placement">Kiểm tra lại trình độ</a>
          ${document.querySelector('meta[name="linguaflow-backend"]')?"":dangerHTML()}`)}
      </div>
    </div>`;
  }

  function editName() {
    const profile = LF.store.getProfile();
    LF.ui.modal({
      eyebrow: "Hồ sơ",
      title: "Đổi tên hiển thị",
      body: `
        <div class="field">
          <label class="label" for="pfNameInput">Tên của bạn</label>
          <input class="input" id="pfNameInput" maxlength="24" value="${esc(profile.name)}" autocomplete="name">
          <span class="tiny muted">Từ 2 đến 24 ký tự. Tên hiển thị trên lộ trình và bảng xếp hạng.</span>
        </div>`,
      actions: [
        { label: "Huỷ", class: "btn-ghost" },
        {
          label: "Lưu tên", icon: "check", class: "btn-primary",
          onClick: () => {
            const input = document.getElementById("pfNameInput");
            const val = input ? input.value.trim() : "";
            if (val.length < 2 || val.length > 24 || /[<>\u0000-\u001f]/.test(val)) {
              LF.ui.toast("Tên cần từ 2 đến 24 ký tự, không dùng dấu lớn hơn hoặc nhỏ hơn.", { icon: "info" });
              return false;
            }
            LF.store.updateProfile({ name: val, alias:val });
            LF.ui.toast("Đã cập nhật tên hiển thị.", { icon: "check" });
            setTimeout(() => LF.router.render(), 60);
            return true;
          }
        }
      ]
    });
    setTimeout(() => {
      const input = document.getElementById("pfNameInput");
      if (input) { input.focus(); input.select(); }
    }, 60);
  }

  let disposeVoice;
  function mount(root) {
    window.LFSession.showPreferences();
    const id=Number(window.LF_MEMBER_USER_ID);
    const panel=root.querySelector("[data-labs]");
    import("../../../../js/learning/bridge.js").then(({settings,enabled})=>{
      if(!panel?.isConnected||!id)return;
      settings(panel,id);
      const box=root.querySelector("[data-milestone]");
      function update(){
        box.replaceChildren();
        const state=LF.official;
        if(!enabled(id,"card")||!state?.days?.length||!LF.wallet)return;
        const b=document.createElement("button");b.className="lf-btn";b.textContent="Xem bưu thiếp của Lumi";
        box.append(b);
        b.onclick=async()=>{
          const {postcard}=await import("../../../../js/learning/postcard.js");
          await postcard(box,LF.wallet,[],state.days.length);
        };
      }
      panel.addEventListener("change",update);
      if(!LF.official)window.addEventListener("linguaflow:official-metrics",update,{once:true});
      update();
    }).catch(()=>{if(panel)panel.textContent="Chưa tải được phần thử nghiệm."});
    disposeVoice?.();
    disposeVoice=LF.voice?.voicePanel(root.querySelector("[data-profile-voice]"));
    const voice=root.querySelector(".lf-voice");
    if(voice)voice.open=true;
    if(restore){
      const target=root.querySelector(restore);restore="";
      requestAnimationFrame(()=>target?.focus());
    }
    root.querySelectorAll("[data-pref]").forEach(el=>el.addEventListener("toggle",()=>{
      if(!el.isConnected)return;
      if(el.open){group=el.dataset.pref;root.querySelectorAll("[data-pref]").forEach(other=>{if(other!==el)other.open=false;});}
      else if(group===el.dataset.pref) group="";
    }));
    root.querySelector("[data-adjust]").onclick=()=>{
      const el=root.querySelector('[data-pref="study"]');el.open=true;
      el.querySelector("summary").focus();el.scrollIntoView({block:"start"});
    };
    root.addEventListener("click", (e) => {
      const t = e.target;
      if (t.closest("[data-edit-name]")) { LF.ui.sfx("tap"); editName(); return; }

      const goal = t.closest("[data-goal]");
      if (goal) {
        if (goal.getAttribute("aria-pressed") === "true") return;
        LF.store.updateProfile({ goal: goal.dataset.goal });
        LF.ui.sfx("tap");
        LF.ui.toast("Lumi sẽ điều chỉnh chủ đề theo mục tiêu mới.", { icon: "target" });
        if(t.closest("[data-pref]"))restore='[data-pref="'+t.closest("[data-pref]").dataset.pref+'"] summary';
        LF.router.render();
        return;
      }

      const interest = t.closest("[data-interest]");
      if (interest) {
        const profile = LF.store.getProfile();
        const id = interest.dataset.interest;
        const list = (profile.interests || []).slice();
        const idx = list.indexOf(id);
        if (idx >= 0) {
          if (list.length <= 1) { LF.ui.toast("Hãy giữ ít nhất một sở thích.", { icon: "info" }); return; }
          list.splice(idx, 1);
        } else {
          if (list.length >= 4) { LF.ui.toast("Chọn tối đa 4 sở thích để nội dung đủ tập trung.", { icon: "info" }); return; }
          list.push(id);
        }
        LF.store.updateProfile({ interests: list });
        LF.ui.sfx("tap");
        if(t.closest("[data-pref]"))restore='[data-pref="'+t.closest("[data-pref]").dataset.pref+'"] summary';
        LF.router.render();
        return;
      }

      const min = t.closest("[data-min]");
      if (min) {
        if (min.getAttribute("aria-pressed") === "true") return;
        LF.store.updateProfile({ minutes: Number(min.dataset.min) });
        LF.ui.sfx("tap");
        LF.ui.toast(`Mục tiêu mới: ${LF.store.getProgress().dailyGoal} XP/ngày.`, { icon: "bolt" });
        if(t.closest("[data-pref]"))restore='[data-pref="'+t.closest("[data-pref]").dataset.pref+'"] summary';
        LF.router.render();
        return;
      }

      const style = t.closest("[data-style]");
      if (style) {
        if (style.getAttribute("aria-pressed") === "true") return;
        LF.store.updateProfile({ style: style.dataset.style });
        LF.ui.sfx("tap");
        LF.ui.toast("Đã cập nhật phong cách học.", { icon: "sparkles" });
        if(t.closest("[data-pref]"))restore='[data-pref="'+t.closest("[data-pref]").dataset.pref+'"] summary';
        LF.router.render();
        return;
      }

      const appearance = t.closest("[data-appearance]");
      if (appearance) {
        if (appearance.getAttribute("aria-pressed") === "true") return;
        LF.store.setTheme(appearance.dataset.appearance);
        LF.ui.sfx("tap");
        LF.ui.toast("Đã đổi giao diện.", { icon: "palette" });
        if(t.closest("[data-pref]"))restore='[data-pref="'+t.closest("[data-pref]").dataset.pref+'"] summary';
        LF.router.render();
        return;
      }

      const toggle = t.closest("[data-toggle]");
      if (toggle) {
        const key = toggle.dataset.toggle;
        LF.store.toggleSetting(key);
        const p = LF.store.getProgress();
        toggle.setAttribute("aria-checked", String(p[key] !== false));
        LF.ui.sfx("tap");
        LF.ui.toast(key === "sound" ? (p.sound ? "Đã bật hiệu ứng âm thanh." : "Đã tắt hiệu ứng âm thanh.") : (p.motion ? "Đã bật chuyển động." : "Đã giảm chuyển động."), { icon: "settings" });
        return;
      }

      if (t.closest("[data-reset]")) {
        LF.ui.modal({
          eyebrow: "Đặt lại dữ liệu",
          title: "Xoá toàn bộ hồ sơ demo?",
          subtitle: "XP, chuỗi ngày, huy hiệu và bài đã học sẽ mất. Bạn sẽ quay về trang giới thiệu.",
          body: `<div class="ob-tip">${LF.icon("alert")}<span>Hành động này không thể hoàn tác. Dữ liệu chỉ nằm trong trình duyệt này.</span></div>`,
          actions: [
            { label: "Giữ nguyên", class: "btn-ghost" },
            {
              label: "Xoá và bắt đầu lại", icon: "trash", class: "btn-danger",
              onClick: () => {
                LF.store.resetAll();
                LF.ui.toast("Đã đặt lại dữ liệu demo.", { icon: "rotate" });
                setTimeout(() => { location.hash = "#/"; LF.router.render(); }, 120);
              }
            }
          ]
        });
      }
    });
  }

  return { render, mount };
})();