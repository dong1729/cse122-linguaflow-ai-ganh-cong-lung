import { dayKey } from "../domain/week.js";
import { esc, href } from "../ui.js";

const tasks = ["Ôn từ đến hạn", "Làm một bài nghe", "Viết hoặc làm quiz"];

export function mountStudyTools(user) {
  const key = `linguaflow.tools:${user.id}`;
  const day = dayKey(Date.now());
  let state = {};
  try { state = JSON.parse(localStorage.getItem(key)) || {}; } catch {}
  const save = () => {
    try { localStorage.setItem(key, JSON.stringify(state)); return true; }
    catch { return false; }
  };
  const host = document.createElement("div");
  host.className = "study-tools";
  host.innerHTML = `
    <button type="button" class="tools-launch" aria-expanded="false" aria-controls="lf-tools">Tiện ích</button>
    <section id="lf-tools" class="tools-panel" aria-label="Tiện ích LinguaFlow" hidden>
      <header><strong>Tiện ích học tập</strong><button type="button" data-close aria-label="Đóng tiện ích">×</button></header>
      <details><summary><span aria-hidden="true">⌕</span> Tra từ nhanh</summary>
        <form action="${href("student-dictionary")}" role="search">
          <label for="lf-quick-word">Từ tiếng Anh</label>
          <input id="lf-quick-word" name="word" maxlength="60" required>
          <button class="btn primary sm">Tra từ</button>
        </form>
      </details>
      <details><summary><span aria-hidden="true">✓</span> Việc hôm nay</summary>
        <div class="tools-tasks">${tasks.map((task, i) => `<label><input type="checkbox" data-task="${i}" ${state.day === day && state.tasks?.includes(i) ? "checked" : ""}> ${task}</label>`).join("")}</div>
      </details>
      <details><summary><span aria-hidden="true">◷</span> Phiên tập trung</summary>
        <form data-timer><label for="lf-focus-minutes">Thời lượng</label>
          <select id="lf-focus-minutes"><option value="25">25 phút</option><option value="45">45 phút</option><option value="60">60 phút</option></select>
          <div class="row"><button class="btn primary sm">Bắt đầu</button><button class="btn sm" type="button" data-reset>Dừng</button></div>
          <output data-clock aria-label="Thời gian còn lại"></output>
        </form>
      </details>
      <details><summary><span aria-hidden="true">✎</span> Báo lỗi hoặc góp ý</summary>
        <form data-feedback>
          <label for="lf-feedback">Ghi chú cho trang này</label>
          <textarea id="lf-feedback" maxlength="500" rows="3" required>${esc(state.feedback?.[location.pathname] || "")}</textarea>
          <button class="btn sm">Lưu trên thiết bị</button>
        </form>
      </details>
      <p class="tools-status" role="status"></p>
    </section>`;
  document.body.append(host);
  const panel = host.querySelector(".tools-panel");
  const launch = host.querySelector(".tools-launch");
  const theme=document.querySelector(".topbar-actions #theme");
  if(theme){
    launch.classList.add("icon-btn");
    launch.setAttribute("aria-label","Tiện ích học tập");
    launch.title="Tiện ích học tập";
    launch.innerHTML=`<svg aria-hidden="true" width="19" height="19" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><path d="M18 14v8m-4-4h8"/></svg>`;
    theme.before(launch);host.classList.add("tools-at-top");
  }
  const status = host.querySelector(".tools-status");
  const clock = host.querySelector("[data-clock]");
  const toggle = (open) => {
    panel.hidden = !open;
    launch.setAttribute("aria-expanded", String(open));
    if (!open) launch.focus();
  };
  launch.onclick = () => toggle(panel.hidden);
  host.querySelector("[data-close]").onclick = () => toggle(false);
  const escape = (event) => {
    if (event.key === "Escape" && !panel.hidden && !document.querySelector("dialog[open]")) toggle(false);
  };
  document.addEventListener("keydown", escape);
  host.querySelector(".tools-tasks").onchange = () => {
    state.day = day;
    state.tasks = Array.from(host.querySelectorAll("[data-task]:checked"), (box) => Number(box.dataset.task));
    status.textContent = save() ? "Đã lưu việc hôm nay." : "Không lưu được trên thiết bị.";
  };
  host.querySelector("[data-feedback]").onsubmit = (event) => {
    event.preventDefault();
    const value = host.querySelector("#lf-feedback").value.trim();
    if (!value) return;
    state.feedback = { ...state.feedback, [location.pathname]: value };
    status.textContent = save() ? "Đã lưu ghi chú trên thiết bị." : "Không lưu được ghi chú.";
  };
  function tick() {
    const seconds = Math.max(0, Math.ceil(((state.until || 0) - Date.now()) / 1000));
    clock.textContent = seconds
      ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`
      : state.until ? "Đã hết giờ" : "";
  }
  host.querySelector("[data-timer]").onsubmit = (event) => {
    event.preventDefault();
    state.until = Date.now() + Number(host.querySelector("#lf-focus-minutes").value) * 60000;
    save();
    tick();
  };
  host.querySelector("[data-reset]").onclick = () => {
    delete state.until;
    save();
    tick();
  };
  tick();
  const timer = setInterval(tick, 1000);
  return () => {
    clearInterval(timer);
    document.removeEventListener("keydown", escape);
    launch.remove();host.remove();
  };
}
