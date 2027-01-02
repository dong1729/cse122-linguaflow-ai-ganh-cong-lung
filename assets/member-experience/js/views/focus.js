/* LinguaFlow — focus: pomodoro timer, ambient sound, shared study rooms */
LF.views = LF.views || {};

LF.views.focus = (function () {
  const { esc, fmt } = LF.util;

  const state = {
    minutes: 25,
    remaining: 25 * 60,
    running: false,
    ambient: false
  };
  let timerId = null;
  let rootEl = null;
  let audioCtx = null;
  let noiseSrc = null;

  function clock(sec) {
    const s = Math.max(0, sec);
    return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
  }

  function startAmbient() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      audioCtx = audioCtx || new AC();
      const len = audioCtx.sampleRate * 2;
      const buffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.2;
      }
      noiseSrc = audioCtx.createBufferSource();
      noiseSrc.buffer = buffer;
      noiseSrc.loop = true;
      const filter = audioCtx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 820;
      const gain = audioCtx.createGain();
      gain.gain.value = 0.045;
      noiseSrc.connect(filter);
      filter.connect(gain);
      gain.connect(audioCtx.destination);
      noiseSrc.start();
      return true;
    } catch (err) {
      return false;
    }
  }

  function stopAmbient() {
    if (noiseSrc) {
      try { noiseSrc.stop(); } catch (err) { /* already stopped */ }
      noiseSrc = null;
    }
  }

  function paintTimer() {
    const el = document.getElementById("focusTime");
    if (el) el.textContent = clock(state.remaining);
  }

  function saveClock() {
    const { running, remaining, minutes, deadline } = state;
    LF.drafts.save("focus",{ running, remaining, minutes, deadline });
  }

  function paint() {
    saveClock();
    if (rootEl) LF.ui.keepFocus(rootEl, () => { rootEl.innerHTML = body(); });
  }

  function clearTimer() {
    if (timerId) { clearInterval(timerId); timerId = null; }
  }

  function runTimer(resume = false) {
    if (!resume) state.deadline = LF.drafts.now() + state.remaining * 1000;
    saveClock();
    clearTimer();
    timerId = setInterval(() => {
      state.remaining = LF.drafts.left(state.deadline);
      if (state.remaining <= 0) {
        clearTimer();
        state.running = false;
        state.remaining = 0;
        paintTimer();
        complete();
        return;
      }
      paintTimer();
    }, 1000);
  }

  function complete() {
    LF.ui.toast(`Hết ${state.minutes} phút. Chọn một bài để ghi nhận kết quả học.`, { icon:"clock" });
    state.remaining = state.minutes * 60;
    if (state.ambient) { stopAmbient(); state.ambient = false; }
    paint();
  }

  function roomCard(room) {
    return `
      <article class="room-card">
        <div class="room-top">
          <span class="pill pill-ghost pill-sm">${esc(room.code)}</span>
          <span class="room-live">Đang mở</span>
        </div>
        <h4>${esc(room.name)}</h4>
        <span class="meta">${esc(room.host)} chủ phòng · ${esc(room.level)}</span>
        <span class="members">${LF.icon("users")} ${room.members} người · ${esc(room.topic)}</span>
        ${LF.ui.avatar(room.host, "sm", room.tone === "warm" ? "warm" : room.tone === "violet" ? "violet" : "")}
        <button class="btn btn-soft btn-sm" data-room="${esc(room.code)}">Tham gia phòng</button>
      </article>`;
  }

  function body() {
    const p = LF.store.getProgress();
    const sessions = p.toolStats.focus || 0;
    return `
      <div class="dash">
        <section class="card card-pad">
          <div class="section-head">
            <div>
              <h3 class="section-title">Phòng tự học</h3>
              <p class="section-sub">Đặt đồng hồ, bật âm nền dịu và học cùng người khác — không cần camera hay mic.</p>
            </div>
            <span class="pill pill-ghost">${LF.icon("clock")} ${fmt(sessions)} phiên đã xong</span>
          </div>
        </section>
        <div class="focus-layout">
          <div class="timer-card">
            <span class="eyebrow light">${LF.icon("clock")} Phiên tập trung</span>
            <div class="timer-display" id="focusTime">${clock(state.remaining)}</div>
            <p class="timer-sub">${state.running ? "Đang chạy — giữ nhịp nhé." : state.remaining < state.minutes * 60 ? "Đang tạm dừng." : `Sẵn sàng cho ${state.minutes} phút tập trung.`}</p>
            <div class="timer-actions">
              <button class="btn btn-white" data-timer-start>${state.running ? LF.icon("pause") + " Tạm dừng" : LF.icon("play") + " Bắt đầu"}</button>
              <button class="btn btn-on-dark" data-timer-reset>${LF.icon("rotate")} Đặt lại</button>
            </div>
            <div class="timer-presets">
              ${[5, 15, 25, 50].map(m => `<button class="${state.minutes === m ? "on" : ""}" data-preset="${m}">${m} phút</button>`).join("")}
            </div>
            <span class="timer-note">${LF.icon("info")} Đồng hồ lưu trên máy. Chỉ hoàn thành bài học mới tính thưởng.</span>
          </div>
          <aside class="focus-side">
            <div class="focus-toggle">
              <span class="icon-tile violet">${LF.icon("music")}</span>
              <div class="grow"><b>Âm nền thư giãn</b><span>Tiếng mưa nhẹ, giảm xao nhãng.</span></div>
              <button class="switch" role="switch" aria-checked="${state.ambient}" aria-label="Âm nền" data-ambient></button>
            </div>
            <div class="card card-pad">
              <b class="price-name">Tạo phòng riêng</b>
              <p class="price-desc mt-8">Phòng minh họa trên máy này. Chưa kết nối với thành viên khác.</p>
              <button class="btn btn-primary btn-sm mt-16" data-create-room>${LF.icon("plus")} Tạo phòng mới</button>
            </div>
            <div class="card card-pad">
              <b class="price-name">Vì sao nên học chung?</b>
              <p class="price-desc mt-8">Cam kết công khai giúp bạn duy trì 25 phút dễ hơn — đặc biệt với bài khó như nghe và viết.</p>
            </div>
          </aside>
        </div>
        <section class="card card-pad">
          <div class="section-head">
            <div>
              <h3 class="section-title">Phòng minh họa</h3>
              <p class="section-sub">Vào nhanh, không cần đăng ký.</p>
            </div>
          </div>
          <div class="room-grid">
            ${LF.data.focusRooms.map(roomCard).join("")}
          </div>
        </section>
      </div>`;
  }

  function openRoom(code, room) {
    const m = LF.ui.modal({
      eyebrow: "Phòng minh họa",
      title: room.name,
      subtitle: `${room.host} · ${room.level} · ${room.topic}`,
      body: `
        <p class="tiny muted mt-12">${LF.icon("info")} Khi vào phòng, đồng hồ ${/^LF-15$/.test(code) ? 15 : /^LF-50$/.test(code) ? 50 : 25} phút sẽ bắt đầu ngay.</p>`,
      actions: [
        { label: "Để sau", class: "btn-ghost" },
        { label: "Vào phòng & bắt đầu", icon: "play", class: "btn-primary", onClick: () => {
          const mins = /^LF-15$/.test(code) ? 15 : /^LF-50$/.test(code) ? 50 : 25;
          state.minutes = mins;
          state.remaining = mins * 60;
          state.running = true;
          runTimer();
          paint();
          LF.ui.toast(`Đã vào ${room.name} — bắt đầu ${mins} phút`, { type: "reward", icon: "users" });
        } }
      ]
    });
  }

  function createRoom() {
    // Mã 3 chữ số để không trùng phòng mẫu LF-15, LF-25, LF-50 vốn quy định số phút.
    let code;
    do code = "LF-" + (100 + Math.floor(Math.random() * 900));
    while (LF.data.focusRooms.some(r => r.code === code));
    const room = {
      code,
      name: "Phòng của bạn",
      host: "Bạn",
      level: (LF.store.getProfile() || {}).level || "Mọi trình độ",
      members: 1,
      topic: "Tự chọn"
    };
    LF.data.focusRooms.push(room);
    openRoom(code, room);
    paint();
  }

  function render() {
    const d = LF.drafts.read("focus");
    if (d && [5,15,25,50].includes(d.minutes) && Number.isFinite(d.remaining)) {
      state.minutes = d.minutes;
      state.running = !!d.running && Number.isFinite(d.deadline);
      state.remaining = state.running ? LF.drafts.left(d.deadline) : d.remaining;
      state.deadline = d.deadline;
    }
    return `<div class="focus-root">${body()}</div>`;
  }

  function mount(root) {
    rootEl = root;
    if (state.running) runTimer(true);
    root.addEventListener("click", (e) => {
      const t = e.target;

      if (t.closest("[data-timer-start]")) {
        if (state.running) {
          state.running = false;
          clearTimer();
        } else {
          if (state.remaining <= 0) state.remaining = state.minutes * 60;
          state.running = true;
          runTimer();
        }
        LF.ui.sfx("tap");
        paint();
        return;
      }

      if (t.closest("[data-timer-reset]")) {
        clearTimer();
        state.running = false;
        state.remaining = state.minutes * 60;
        LF.ui.sfx("tap");
        paint();
        return;
      }

      const preset = t.closest("[data-preset]");
      if (preset) {
        clearTimer();
        state.minutes = Number(preset.dataset.preset) || 25;
        state.remaining = state.minutes * 60;
        state.running = false;
        LF.ui.sfx("tap");
        paint();
        return;
      }

      if (t.closest("[data-ambient]")) {
        if (state.ambient) {
          stopAmbient();
          state.ambient = false;
          LF.ui.toast("Đã tắt âm nền", { icon: "volume-off" });
        } else {
          state.ambient = startAmbient();
          LF.ui.toast(state.ambient ? "Bật âm nền mưa nhẹ" : "Trình duyệt chưa cho phép phát âm thanh", { icon: state.ambient ? "music" : "alert" });
        }
        const sw = root.querySelector("[data-ambient]");
        if (sw) sw.setAttribute("aria-checked", String(state.ambient));
        return;
      }

      const roomBtn = t.closest("[data-room]");
      if (roomBtn) {
        const room = LF.data.focusRooms.find(r => r.code === roomBtn.dataset.room);
        if (room) openRoom(room.code, room);
        return;
      }

      if (t.closest("[data-create-room]")) { createRoom(); return; }
    });

    return {
      unmount() {
        clearTimer();
        stopAmbient();
        state.running = false;
        state.ambient = false;
        state.remaining = state.minutes * 60;
      }
    };
  }

  return { render, mount };
})();
