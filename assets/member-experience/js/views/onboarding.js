/* LinguaFlow — onboarding (5-step personalization wizard) */
LF.views = LF.views || {};

LF.views.onboarding = {
  render() {
    return `<div id="obRoot"></div>`;
  },

  mount(root) {
    const existing = LF.store.getProfile();
    const stepLabels = ["Hồ sơ", "Mục tiêu", "Trình độ", "Sở thích", "Nhịp học"];
    const draft = {
      name: existing ? existing.name : "",
      goal: existing ? existing.goal : "",
      level: existing ? (existing.selfLevel || existing.level || "") : "",
      levelTouched: existing ? true : false,
      interests: existing ? existing.interests.slice() : [],
      minutes: existing ? existing.minutes : 20,
      style: existing ? existing.style : "visual",
      step: 0
    };
    const previous = LF.drafts.read("onboard");
    if (previous && typeof previous.name === "string" && Array.isArray(previous.interests) &&
        Number.isInteger(previous.step) && previous.step >= 0 && previous.step <= 4) {
      for (const k of Object.keys(draft)) if (typeof draft[k] === typeof previous[k]) draft[k] = previous[k];
    }
    draft.interests = draft.interests.slice(0,4);
    const save = () => LF.drafts.save("onboard",draft);
    const canNext = () => {
      if (draft.step === 0) return LF.util.validName(draft.name);
      if (draft.step === 1) return !!draft.goal;
      if (draft.step === 2) return draft.levelTouched;
      if (draft.step === 3) return draft.interests.length >= 1;
      return !!draft.minutes && !!draft.style;
    };

    const aside = () => {
      const quotes = [
        "Dùng tên hiển thị để nhận biết hồ sơ học tập của bạn.",
        "Mục tiêu rõ ràng giúp lộ trình bớt lan man.",
        "Bạn không cần đoán đúng — bài kiểm tra 3 phút sẽ xác nhận trình độ.",
        "Sở thích quyết định nội dung bạn sẽ đọc, nghe và nói.",
        "Mỗi ngày một chút, đều đặn hơn rất nhiều lần học dồn."
      ];
      return `<aside class="onboard-aside">
        <div class="ob-brand">
          <a class="brand" href="#/">
            <span class="brand-mark">${LF.logoMark()}</span>
            <span>LinguaFlow<small>LEARN AT YOUR FLOW</small></span>
          </a>
        </div>
        <div class="ob-aside-body">
          <span class="eyebrow"><span class="dot"></span>Cá nhân hóa</span>
          <h2 class="display">Thiết kế cách học<br>dành riêng cho bạn.</h2>
          <div class="ob-mascot">
            <div class="ob-bubble">“${quotes[draft.step]}”</div>
            <img src="../assets/member-experience/img/lumi.jpg" alt="Lumi">
          </div>
        </div>
        <ol class="ob-steps">
          ${stepLabels.map((s, i) => `
            <li class="${i === draft.step ? "active" : ""} ${i < draft.step ? "done" : ""}">
              <span class="ob-step-dot">${i < draft.step ? LF.icon("check") : i + 1}</span>
              <span>${s}</span>
            </li>`).join("")}
        </ol>
        <div class="ob-aside-foot">
          <span class="small muted">Thiết lập lưu theo tài khoản trên trình duyệt này.</span>
        </div>
      </aside>`;
    };

    const stepBody = () => {
      const s = draft.step;
      if (s === 0) {
        return `
          <div class="ob-head">
            <span class="eyebrow"><span class="dot"></span>Bước 1 · Bạn là ai?</span>
            <h1>Chào bạn, mình là Lumi!</h1>
            <p>Xác nhận tên hiển thị trước khi thiết lập lộ trình.</p>
          </div>
          <div class="field">
            <label class="label" for="obName">Tên gọi của bạn</label>
            <input class="input input-lg" id="obName" name="obName" maxlength="24" placeholder="Ví dụ: Minh Anh" value="${LF.util.esc(draft.name)}" autocomplete="off" aria-describedby="obNameHint">
            <span class="tiny muted" id="obNameHint">Từ 2 đến 24 ký tự, không dùng dấu lớn hơn hoặc nhỏ hơn.</span>
          </div>
          `;
      }
      if (s === 1) {
        return `
          <div class="ob-head">
            <span class="eyebrow"><span class="dot"></span>Bước 2 · Mục tiêu</span>
            <h1>Bạn học tiếng Anh để làm gì?</h1>
            <p>Chọn mục tiêu gần nhất. Bạn có thể đổi lại bất cứ lúc nào.</p>
          </div>
          <div class="ob-goal-grid">
            ${LF.data.goals.map(g => `
              <button type="button" class="select-card goal-card" data-act="goal" data-id="${g.id}" aria-pressed="${draft.goal === g.id}">
                <span class="icon-tile">${LF.icon(g.icon)}</span>
                <span class="sc-body">
                  <span class="sc-title">${g.label}</span>
                  <span class="sc-sub">${g.desc}</span>
                </span>
                <span class="check">${LF.icon("check")}</span>
              </button>`).join("")}
          </div>`;
      }
      if (s === 2) {
        return `
          <div class="ob-head">
            <span class="eyebrow"><span class="dot"></span>Bước 3 · Trình độ</span>
            <h1>Bạn đang ở đâu trên hành trình?</h1>
            <p>Tự đánh giá theo khung CEFR. Không chắc? Chọn “Chưa rõ” — bài kiểm tra tiếp theo sẽ xác định.</p>
          </div>
          <div class="ob-level-grid">
            ${LF.data.levels.map(l => `
              <button type="button" class="select-card level-card" data-act="level" data-id="${l.id}" aria-pressed="${draft.level === l.id}">
                <span class="level-badge">${l.label}</span>
                <span class="sc-body">
                  <span class="sc-title">${l.name}</span>
                  <span class="sc-sub">${l.desc}</span>
                </span>
                <span class="check">${LF.icon("check")}</span>
              </button>`).join("")}
          </div>
          <button type="button" class="chip level-unknown" data-act="unknown" aria-pressed="${draft.levelTouched && draft.level === ""}">
            ${LF.icon("sparkles")} Chưa rõ — để bài test xác định
          </button>`;
      }
      if (s === 3) {
        return `
          <div class="ob-head">
            <span class="eyebrow"><span class="dot"></span>Bước 4 · Sở thích</span>
            <h1>Chủ đề nào khiến bạn muốn học?</h1>
            <p>Chọn 1–4 chủ đề. Nội dung bài nghe, đọc và hội thoại sẽ xoay quanh chúng.</p>
          </div>
          <div class="ob-interest-grid">
            ${LF.data.interests.map(i => `
              <button type="button" class="chip interest-chip" data-act="interest" data-id="${i.id}" aria-pressed="${draft.interests.includes(i.id)}">
                ${LF.icon(i.icon)}<span>${i.label}</span>
              </button>`).join("")}
          </div>
          <div class="ob-count"><span data-count>${draft.interests.length}</span>/4 đã chọn <span class="muted">· tối thiểu 1</span></div>`;
      }
      return `
        <div class="ob-head">
          <span class="eyebrow"><span class="dot"></span>Bước 5 · Nhịp học</span>
          <h1>Bạn muốn học bao lâu mỗi ngày?</h1>
          <p>Lumi sẽ chia mục tiêu thành những phiên ngắn vừa sức. Chọn cách bạn tiếp thu tốt nhất.</p>
        </div>
        <div class="ob-label-row"><span class="label">Thời gian mỗi ngày</span><span class="tiny muted">${draft.minutes * 2} XP/ngày · ${draft.minutes * 7} phút/tuần</span></div>
        <div class="ob-min-grid">
          ${LF.data.minuteOptions.map(m => `
            <button type="button" class="select-card min-card" data-act="minutes" data-id="${m.id}" aria-pressed="${draft.minutes === m.id}">
              <span class="sc-title">${m.label}</span>
              <span class="sc-sub">${m.desc}</span>
              <span class="check">${LF.icon("check")}</span>
            </button>`).join("")}
        </div>
        <div class="ob-label-row" style="margin-top:22px"><span class="label">Phong cách tiếp thu</span></div>
        <div class="ob-style-grid">
          ${LF.data.styles.map(st => `
            <button type="button" class="select-card style-card" data-act="style" data-id="${st.id}" aria-pressed="${draft.style === st.id}">
              <span class="icon-tile">${LF.icon(st.icon)}</span>
              <span class="sc-body">
                <span class="sc-title">${st.label}</span>
                <span class="sc-sub">${st.desc}</span>
              </span>
              <span class="check">${LF.icon("check")}</span>
            </button>`).join("")}
        </div>
        <div class="ob-tip">
          ${LF.icon("lightbulb")}
          <span>${LF.data.styleTips[draft.style] || ""}</span>
        </div>`;
    };

    const page = () => {
      const pct = ((draft.step + 1) / 5) * 100;
      return `
      <div class="onboard">
        <header class="onboard-top">
          <a class="brand ob-top-brand" href="#/">
            <span class="brand-mark">${LF.logoMark()}</span>
            <b>LinguaFlow</b>
          </a>
          <div class="ob-top-info">
            <span class="pill pill-primary">${LF.icon("sparkles")} Cá nhân hóa lộ trình</span>
            <span class="small muted">Bước ${draft.step + 1} / 5</span>
          </div>
          <a class="btn btn-ghost btn-sm" href="#/">Thoát</a>
        </header>
        <div class="onboard-grid">
          ${aside()}
          <section class="onboard-main">
            <div class="ob-progress">
              <div class="progress"><span style="width:${pct}%"></span></div>
              <div class="ob-progress-labels">
                ${stepLabels.map((s, i) => `<span class="${i <= draft.step ? "on" : ""}">${s}</span>`).join("")}
              </div>
            </div>
            <div class="ob-card card">
              <div class="ob-body">${stepBody()}</div>
              <footer class="ob-foot">
                <button class="btn btn-ghost" data-act="back">${LF.icon("arrow-left")} ${draft.step === 0 ? "Trang chủ" : "Quay lại"}</button>
                <div class="flex items-center gap-12">
                  <span class="tiny muted">${draft.step === 4 ? "Tiếp theo: kiểm tra 3 phút" : ""}</span>
                  <button class="btn btn-primary" data-act="next" ${canNext() ? "" : "disabled"}>
                    ${draft.step === 4 ? "Hoàn tất" : "Tiếp tục"} ${LF.icon("arrow-right")}
                  </button>
                </div>
              </footer>
            </div>
          </section>
        </div>
      </div>`;
    };

    const draw = () => { save();
      LF.ui.keepFocus(root, () => {
        root.innerHTML = page();
        const title = root.querySelector(".ob-head h1");
        title.tabIndex = -1;
        title.setAttribute("data-landing", "");
      });
      const input = root.querySelector("#obName");
      if (input) {
        input.addEventListener("input", () => {
          draft.name = input.value; save();
          const next = root.querySelector('[data-act="next"]');
          if (next) next.disabled = !canNext();
        });
      }
    };

    const finish = () => {
      LF.store.createProfile({
        name: draft.name.trim(),
        goal: draft.goal,
        level: draft.level || "A2",
        selfLevel: draft.level,
        interests: draft.interests.slice(),
        minutes: draft.minutes,
        style: draft.style
      });
      LF.store.updateProfile({ alias: draft.name.trim(), placementDone: false, goal: draft.goal,
        interests: draft.interests, minutes: draft.minutes, style: draft.style });
      LF.drafts.save("onboard",null);
      LF.ui.sfx("reward");
      LF.ui.toast("Hồ sơ đã sẵn sàng — giờ là bài kiểm tra đầu vào!", { type: "success", icon: "sparkles" });
      LF.router.nav("placement");
    };

    root.addEventListener("click", (e) => {
      const el = e.target.closest("[data-act]");
      if (!el) return;
      const act = el.getAttribute("data-act");
      if (act === "goal") {
        draft.goal = el.getAttribute("data-id");
        LF.ui.sfx("tap");
        draw();
      } else if (act === "level") {
        draft.level = el.getAttribute("data-id");
        draft.levelTouched = true;
        LF.ui.sfx("tap");
        draw();
      } else if (act === "unknown") {
        draft.level = "";
        draft.levelTouched = true;
        LF.ui.sfx("tap");
        draw();
      } else if (act === "interest") {
        const id = el.getAttribute("data-id");
        const i = draft.interests.indexOf(id);
        if (i >= 0) draft.interests.splice(i, 1);
        else {
          if (draft.interests.length >= 4) {
            LF.ui.toast("Bạn chỉ cần chọn tối đa 4 sở thích", { icon: "info" });
            return;
          }
          draft.interests.push(id);
        }
        save(); el.setAttribute("aria-pressed", String(draft.interests.includes(id)));
        const count = root.querySelector("[data-count]");
        if (count) count.textContent = draft.interests.length;
        const next = root.querySelector('[data-act="next"]');
        if (next) next.disabled = !canNext();
        LF.ui.sfx("tap");
      } else if (act === "minutes") {
        draft.minutes = Number(el.getAttribute("data-id"));
        LF.ui.sfx("tap");
        draw();
      } else if (act === "style") {
        draft.style = el.getAttribute("data-id");
        LF.ui.sfx("tap");
        draw();
      } else if (act === "back") {
        if (draft.step === 0) LF.router.nav("");
        else { draft.step -= 1; LF.ui.sfx("tap"); draw(); }
      } else if (act === "next") {
        if (!canNext()) {
          LF.ui.toast("Hãy hoàn thành lựa chọn trước khi tiếp tục", { icon: "info" });
          return;
        }
        if (draft.step === 4) finish();
        else { draft.step += 1; LF.ui.sfx("tap"); draw(); }
      }
    });

    draw();
  }
};