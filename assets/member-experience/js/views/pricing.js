/* LinguaFlow — pricing: free / plus / pro plans with billing toggle */
LF.views = LF.views || {};

LF.views.pricing = (function () {
  const { esc, fmt } = LF.util;

  const state = { yearly: false };
  let rootEl = null;

  const plans = [
    {
      id: "free",
      name: "Free",
      desc: "Đủ để bắt đầu và giữ thói quen mỗi ngày.",
      monthly: 0,
      yearly: 0,
      features: [
        { t: "Lộ trình cá nhân hoá cơ bản", on: true },
        { t: "3 chủ điểm ngữ pháp mỗi tuần", on: true },
        { t: "Thẻ từ vựng: 20 thẻ/ngày", on: true },
        { t: "Phòng tự học chung", on: true },
        { t: "Chấm phát âm chi tiết bằng AI", on: false },
        { t: "Luyện đề không giới hạn + band ước tính", on: false }
      ]
    },
    {
      id: "plus",
      name: "Plus",
      desc: "Dành cho người học đều — mở khoá toàn bộ công cụ luyện tập.",
      monthly: 129000,
      yearly: 99000,
      featured: true,
      features: [
        { t: "Mọi tính năng của Free", on: true },
        { t: "Chấm phát âm IPA theo từng âm", on: true },
        { t: "Luyện đề IELTS / TOEIC / CEFR không giới hạn", on: true },
        { t: "Sổ lỗi sai thông minh, nhắc đúng lúc", on: true },
        { t: "Từ điển cá nhân + bộ thẻ không giới hạn", on: true },
        { t: "Hỗ trợ qua chat trong 24h", on: false }
      ]
    },
    {
      id: "pro",
      name: "Pro",
      desc: "Cho mục tiêu có hạn: du học, phỏng vấn, chứng chỉ.",
      monthly: 249000,
      yearly: 199000,
      features: [
        { t: "Mọi tính năng của Plus", on: true },
        { t: "Gia sư AI hội thoại không giới hạn", on: true },
        { t: "Nhận xét bài viết chi tiết từng câu", on: true },
        { t: "Kế hoạch tuần do chuyên gia duyệt", on: true },
        { t: "Ưu tiên hỗ trợ trong 2h", on: true },
        { t: "Báo cáo tiến độ hằng tháng", on: true }
      ]
    }
  ];

  function priceOf(plan) {
    return state.yearly ? plan.yearly : plan.monthly;
  }

  function priceLabel(plan) {
    const p = priceOf(plan);
    return p === 0 ? "0đ" : fmt(p) + "đ";
  }

  function planCard(plan, current) {
    const p = priceOf(plan);
    return `
      <article class="price-card ${plan.featured ? "featured" : ""}">
        ${plan.featured ? `<span class="price-badge">Phổ biến nhất</span>` : ""}
        <div>
          <div class="price-name">${plan.name}</div>
          <p class="price-desc">${esc(plan.desc)}</p>
        </div>
        <div class="price-amount">${priceLabel(plan)} <small>/tháng</small></div>
        ${state.yearly && p > 0 ? `<span class="tiny muted">Thanh toán ${fmt(p * 12)}đ mỗi năm</span>` : `<span class="tiny muted">${plan.monthly === 0 ? "Miễn phí mãi mãi" : "Huỷ bất cứ lúc nào"}</span>`}
        <ul class="price-list mt-16">
          ${plan.features.map(f => `<li class="${f.on ? "" : "off"}">${LF.icon(f.on ? "check" : "x")} ${esc(f.t)}</li>`).join("")}
        </ul>
        ${current
          ? `<span class="pill pill-success">${LF.icon("check")} Gói hiện tại</span>`
          : `<button class="btn ${plan.featured ? "btn-primary" : "btn-soft"}" data-plan="${plan.id}">${plan.id === "free" ? "Dùng miễn phí" : "Chọn " + plan.name}</button>`}
      </article>`;
  }

  function body() {
    const profile = LF.store.getProfile() || {};
    const current = profile.plan || "free";
    return `
      <div class="dash">
        <section class="card card-pad">
          <div class="section-head">
            <div>
              <h3 class="section-title">Gói học</h3>
              <p class="section-sub">Bắt đầu miễn phí, nâng cấp khi bạn cần thêm công cụ. Huỷ bất cứ lúc nào.</p>
            </div>
            <span class="pill pill-ghost">${LF.icon("shield")} Thanh toán an toàn</span>
          </div>
          <div class="price-toggle">
            <div class="segmented" role="group" aria-label="Chu kỳ thanh toán">
              <button class="${state.yearly ? "" : "active"}" data-billing="monthly">Theo tháng</button>
              <button class="${state.yearly ? "active" : ""}" data-billing="yearly">Theo năm</button>
            </div>
            <span class="save">Tiết kiệm 23%</span>
          </div>
          <div class="price-grid">
            ${plans.map(plan => planCard(plan, current === plan.id)).join("")}
          </div>
        </section>
        <section class="card card-pad">
          <div class="section-head">
            <div>
              <h3 class="section-title">Câu hỏi thường gặp</h3>
              <p class="section-sub">Không bắt bạn cam kết dài hạn.</p>
            </div>
          </div>
          <div class="faq-list">
            <div class="faq-row">
              <b>Dữ liệu học của tôi có mất khi huỷ gói không?</b>
              <p class="tiny muted">Không. Tiến độ, chuỗi ngày và sổ lỗi vẫn được giữ, chỉ các công cụ Plus bị khoá.</p>
            </div>
            <div class="faq-row">
              <b>Tôi đang dùng thử, có bị trừ tiền tự động không?</b>
              <p class="tiny muted">Đây là bản demo — không có giao dịch thật nào được thực hiện.</p>
            </div>
            <div class="faq-row">
              <b>Có thể đổi gói giữa kỳ?</b>
              <p class="tiny muted">Có. Phần chênh lệch được tính theo số ngày còn lại của chu kỳ.</p>
            </div>
          </div>
        </section>
      </div>`;
  }

  function paint() {
    if (rootEl) rootEl.innerHTML = body();
  }

  function choose(plan) {
    const billing = state.yearly ? "theo năm" : "theo tháng";
    LF.ui.modal({
      eyebrow: "Xác nhận gói học",
      title: `Chọn gói ${plan.name}`,
      subtitle: plan.monthly === 0 ? "Miễn phí mãi mãi" : `${priceLabel(plan)}/tháng · thanh toán ${billing}`,
      body: `
        <div class="ob-tip">${LF.icon("info")}<span>Bản demo mô phỏng luồng nâng cấp. Không có thanh toán thật — bạn có thể đổi lại bất cứ lúc nào.</span></div>
        <ul class="price-list mt-16">
          ${plan.features.filter(f => f.on).map(f => `<li>${LF.icon("check")} ${esc(f.t)}</li>`).join("")}
        </ul>`,
      actions: [
        { label: "Để sau", class: "btn-ghost" },
        { label: plan.monthly === 0 ? "Chuyển về Free" : "Xác nhận nâng cấp", icon: "check", class: "btn-primary", onClick: () => {
          LF.store.updateProfile({ plan: plan.id });
          LF.ui.sfx("reward");
          LF.ui.confetti(44);
          LF.ui.toast(`Đã kích hoạt gói ${plan.name} (demo)`, { type: "reward", icon: "crown" });
          paint();
        } }
      ]
    });
  }

  function render() {
    return `<div class="pricing-root">${body()}</div>`;
  }

  function mount(root) {
    rootEl = root;
    root.addEventListener("click", (e) => {
      const t = e.target;
      const billing = t.closest("[data-billing]");
      if (billing) {
        state.yearly = billing.dataset.billing === "yearly";
        LF.ui.sfx("tap");
        paint();
        return;
      }
      const pick = t.closest("[data-plan]");
      if (pick) {
        const plan = plans.find(p => p.id === pick.dataset.plan);
        if (plan) choose(plan);
      }
    });
  }

  return { render, mount };
})();
