import {speakLines} from "./services/speech.js";
import {dayKey, shift} from "./domain/week.js";
export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [
  ...root.querySelectorAll(selector),
];
// Bộ icon nét mảnh dùng chung; mọi path đều kế thừa currentColor.
const ICONS = {
  map:'<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zm0 0v14m6-12v14"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
  pen:'<path d="m14 5 5 5M4 15 16 3a2 2 0 0 1 3 0l2 2a2 2 0 0 1 0 3L9 20l-6 1zM13 20h8"/>',
  graduation:'<path d="m2 9 10-5 10 5-10 5zM6 12v5q6 5 12 0v-5M22 9v7"/>',
  message:'<path d="M21 11.5a9 9 0 0 1-9 9 11 11 0 0 1-4-1L3 21l1.5-5A9 9 0 1 1 21 11.5Z"/>',
  gift:'<path d="M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8C1 8 7-5 12 8 17-5 23 8 12 8Z"/>',
  user:'<circle cx="12" cy="7" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
  video:
    '<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="m10 9 5 3-5 3z"/>',
  cards:
    '<rect x="3" y="6" width="14" height="15" rx="2"/><path d="M7 3h11a3 3 0 0 1 3 3v11"/>',
  headphones:
    '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="7" rx="2"/><rect x="17" y="14" width="4" height="7" rx="2"/>',
  checks:
    '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="m8 12 3 3 5-6"/>',
  clipboard:
    '<rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 4a3 3 0 0 1 6 0"/><path d="M9 12h6M9 16h4"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/>',
  sparkles:
    '<path d="m12 3 1.9 4.6 4.6 1.9-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9z"/><path d="M18 15.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z"/>',
  users:
    '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16.5 5.5a3 3 0 0 1 0 5.8"/><path d="M18 14.5a5.5 5.5 0 0 1 3.5 5.5"/>',
  settings:
    '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4v-.2a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.6-1H3v-4h.1a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.3 7 7 4.2l.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.6V3h4v.2a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1z"/>',
  book: '<path d="M4 4h5a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H4z"/><path d="M20 4h-5a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h6z"/>',
  layers:
    '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 12 9 5 9-5"/><path d="m3 16 9 5 9-5"/>',
  chart:
    '<path d="M4 20V9M10 20V4M16 20v-7M22 20H2"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  flame:
    '<path d="M12 21c3.9 0 6.5-2.6 6.5-6.1 0-2.5-1.4-4.6-3.1-6.3-.4 1.6-1.4 2.6-2.6 3.1.2-2.7-1-5.2-3.3-7.2.1 3.1-1.2 4.6-2.6 6.1-1.1 1.2-1.9 2.5-1.9 4.3C5.5 18.4 8.1 21 12 21z"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  logout:
    '<path d="M9 4H5v16h4"/><path d="m15 8 4 4-4 4"/><path d="M19 12H9"/>',
  "arrow-right": '<path d="M4 12h15"/><path d="m13 6 6 6-6 6"/>',
  "arrow-left": '<path d="M20 12H5"/><path d="m11 6-6 6 6 6"/>',
  play: '<path d="M7 5.5 18 12 7 18.5z"/>',
  inbox:
    '<path d="M4 13h4l2 3h4l2-3h4"/><path d="M4 13 6 4h12l2 9v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/>',
  target:
    '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".6"/>',
  alert:
    '<path d="M12 3 2.5 20h19z"/><path d="M12 9v5"/><path d="M12 17h.01"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  bookOpen:
    '<path d="M12 6.5C10.5 5 8 4.5 4 4.5v13c4 0 6.5.5 8 2 1.5-1.5 4-2 8-2v-13c-4 0-6.5.5-8 2z"/><path d="M12 6.5v13"/>',
  volume:
    '<path d="M11 5 6.5 9H3v6h3.5L11 19z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 6a9 9 0 0 1 0 12"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  wave: '<path d="M3 12h2l2-6 3 12 3-16 3 18 2-8h3"/>',
  star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z"/>',
  trophy:
    '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 5H5a3 3 0 0 0 3 3M16 5h3a3 3 0 0 1-3 3"/><path d="M12 13v4M8.5 21h7l-1-3h-5z"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 6.5"/>',
};
export const icon = (name, cls = "") => {
  const body = ICONS[name];
  if (!body)
    return `<span class="stat-icon-text ${cls}" aria-hidden="true">${String(name ?? "")}</span>`;
  return `<svg class="icon ${cls}" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
};
// Mọi chuỗi từ người dùng đều phải escape trước khi chèn vào HTML.
export const esc = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export const href = (slug) =>
  new URL(
    slug === "index" ? "../index.html" : `../pages/${slug}.html`,
    import.meta.url,
  ).pathname;
export const date = (value) =>
  value ? new Date(value).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }) : "—";
export const statusNames = {
  active: "Hoạt động",
  published: "Đã công bố",
  draft: "Bản nháp",
  pending: "Chờ chấm",
  graded: "Đã chấm",
  completed: "Hoàn thành",
  disabled: "Vô hiệu hóa",
  pending_activation: "Chờ kích hoạt",
  archived: "Lưu trữ",
  submitted: "Đã nộp",
  notSubmitted: "Chưa nộp",
  closed: "Hết hạn",
  review: "Cần ôn",
  remembered: "Ghi nhớ",
};
export const badge = (status) =>
  `<span class="badge ${["graded", "completed", "active", "remembered", "published"].includes(status) ? "green" : ["pending", "draft", "review", "pending_activation"].includes(status) ? "amber" : ["disabled"].includes(status) ? "red" : "gray"}">${esc(statusNames[status] || status)}</span>`;
export const empty = (
  title = "Chưa có dữ liệu",
  text = "Thử thay đổi bộ lọc hoặc tạo bản ghi đầu tiên.",
  action = "",
) =>
  `<div class="empty"><div class="symbol">${icon("inbox")}</div><h2>${esc(title)}</h2><p>${esc(text)}</p>${action}</div>`;
// Danh sách trống có hai nguyên nhân: bộ lọc không khớp, hoặc chưa có dữ liệu.
// Trường hợp đầu có nút xóa bộ lọc, trường hợp sau chỉ ra việc cần làm.
export function showEmpty(box, filters, { noMatch, title, text }, render) {
  if (!filters.some((s) => $(s)?.value)) {
    box.innerHTML = empty(title, text);
    return;
  }
  box.innerHTML = empty(
    noMatch,
    "Thử từ khóa khác hoặc xóa bộ lọc để xem lại toàn bộ danh sách.",
    '<button class="btn mt" type="button" data-clear-filters>Xóa bộ lọc</button>',
  );
  $("[data-clear-filters]", box).onclick = () => {
    filters.forEach((s) => {
      if ($(s)) $(s).value = "";
    });
    render();
    $(filters[0]).focus();
  };
}
// Giờ Việt Nam, không kèm giây: "09:41 6/1/2027".
export const dateTime = (date) =>
  new Date(date).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", day: "numeric", month: "numeric", year: "numeric",
  });
// Danh sách và chi tiết nằm cạnh nhau ở màn rộng, xếp chồng ở màn hẹp.
export const isWide = () => matchMedia("(min-width: 1025px)").matches;
// Màn hẹp: chọn một mục thì đưa phần chi tiết lên trước mắt, khỏi phải tự cuộn qua danh sách.
export const showDetail = (el) => {
  if (!isWide()) el.scrollIntoView({ block: "start" });
};
export const link = (slug, text, primary = false) =>
  `<a class="btn ${primary ? "primary" : ""}" href="${href(slug)}">${text}</a>`;
export const heading = (title, subtitle, action = "", eyebrow = "") =>
  `<div class="page-heading"><div>${eyebrow ? `<p class="eyebrow">${eyebrow}</p>` : ""}<h1>${title}</h1><p>${subtitle}</p></div>${action}</div>`;
export const stat = (label, value, note, iconName = "target") =>
  `<div class="card"><span class="stat-icon">${icon(iconName)}</span><div class="stat-label">${label}</div><div class="stat-value">${value}</div><div class="stat-note">${note}</div></div>`;
export const progress = (value, label = "Tiến độ") =>
  `<div class="progress" role="progressbar" aria-label="${esc(label)}" aria-valuenow="${value}" aria-valuemin="0" aria-valuemax="100"><span style="width:${value}%"></span></div>`;
export const options = (rows, selected) =>
  rows
    .map(
      (row) =>
        `<option value="${esc(row.id ?? row)}" ${String(row.id ?? row) === String(selected) ? "selected" : ""}>${esc(row.name ?? row.title ?? row)}</option>`,
    )
    .join("");
// Máy chủ có thể không gửi chủ đề đã lưu trữ cho giảng viên. Vẫn phải có lựa chọn
// cho chủ đề hiện tại, nếu không form sẽ tự chuyển sang chủ đề đầu danh sách.
export const topicChoices = (topics, currentId) => {
  const rows = topics.filter((t) => t.status === "active" || t.id === currentId);
  return !currentId || rows.some((t) => t.id === currentId)
    ? rows
    : [{ id: currentId, name: "Chủ đề hiện tại (đã lưu trữ)" }, ...rows];
};
export const field = (name, label, value = "", type = "text", extra = "") =>
  `<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${extra}></label>`;
export const select = (name, label, rows, value, extra = "") =>
  `<label>${label}<select name="${name}" ${extra}>${options(rows, value)}</select></label>`;
export const textarea = (name, label, value = "", extra = "") =>
  `<label>${label}<textarea name="${name}" ${extra}>${esc(value)}</textarea></label>`;
let timer;
// Suy ra tông thông báo từ câu chữ để mọi lời gọi toast() cũ vẫn có phản hồi đúng màu.
function inferTone(message) {
  const text = String(message);
  if (/^Đã|thành công|hoàn thành|đã lưu|chính xác/i.test(text)) return "success";
  if (
    /không|chưa|lỗi|hãy|sai|thiếu|đầy|gián đoạn|thất bại|không thể|vượt quá|trùng/i.test(
      text,
    )
  )
    return "error";
  return "info";
}
export function toast(message, tone = "") {
  const el = $("#toast");
  if (!el) return;
  el.dataset.tone = tone || inferTone(message);
  el.innerHTML = `<span class="toast-dot" aria-hidden="true"></span><span>${esc(message)}</span>`;
  el.classList.add("visible");
  clearTimeout(timer);
  timer = setTimeout(() => el.classList.remove("visible"), 4500);
}
// Rung nhẹ phần tử khi thiếu dữ liệu/sai định dạng; tôn trọng prefers-reduced-motion.
export function nudge(element) {
  if (!element) return;
  element.classList.remove("nudge");
  void element.offsetWidth;
  element.classList.add("nudge");
  element.addEventListener("animationend", () => element.classList.remove("nudge"), {
    once: true,
  });
}
let fxAt = 0;
export function celebrate(count = 12) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const now = Date.now();
  if (now - fxAt < 320) return;
  fxAt = now;
  let layer = $("#fx-layer");
  if (!layer) {
    layer = document.createElement("div");
    layer.id = "fx-layer";
    layer.setAttribute("aria-hidden", "true");
    document.body.append(layer);
  }
  const x = innerWidth / 2,
    y = innerHeight * 0.42;
  for (let i = 0; i < count; i += 1) {
    const bit = document.createElement("i");
    bit.className = "fx-bit";
    bit.style.left = `${x}px`;
    bit.style.top = `${y}px`;
    bit.style.setProperty("--dx", `${Math.round((Math.random() - 0.5) * 240)}px`);
    bit.style.setProperty("--dy", `${Math.round(-40 - Math.random() * 150)}px`);
    bit.style.setProperty("--rot", `${Math.round((Math.random() - 0.5) * 540)}deg`);
    bit.style.animationDelay = `${Math.random() * 90}ms`;
    bit.style.width = `${6 + Math.random() * 6}px`;
    bit.style.height = bit.style.width;
    layer.append(bit);
    setTimeout(() => bit.remove(), 1200);
  }
}
// Hiển thị lỗi ngay dưới biểu mẫu và rung nhẹ để không bỏ sót trường thiếu.
export function showFormError(form, message) {
  const error = form && $(".form-error", form);
  if (error) error.textContent = message;
  nudge(form);
  return error;
}
export function showModal(title, body, onSubmit, submitLabel = "Lưu thay đổi") {
  const dialog = $("#modal");
  dialog.setAttribute("aria-label", title);
  $("#modal-body").innerHTML =
    `<div class="modal-head"><h2>${esc(title)}</h2><button class="icon-btn" type="button" data-close aria-label="Đóng">×</button></div><form id="editor">${body}<p class="form-error" role="alert"></p><div class="modal-actions"><button class="btn" type="button" data-close>Hủy</button><button class="btn primary" type="submit">${esc(submitLabel)}</button></div></form>`;
  $$("[data-close]", dialog).forEach((b) => (b.onclick = () => dialog.close()));
  $("#editor").onsubmit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget,
      button = $("[type=submit]", form);
    let failed;
    if(button.disabled)return;
    button.disabled = true;
    button.textContent = "Đang xử lý…";
    try {
      await onSubmit(Object.fromEntries(new FormData(form)), form);
      dialog.close();
    } catch (error) {
      failed = error;
      showFormError(form, error.message);
    } finally {
      button.textContent = submitLabel;
      button.disabled = false;
    }
    // Nút bị khóa lúc chờ nên mất tiêu điểm. Trả về ô sai nếu biết, không thì về nút.
    if (failed) (form.elements[failed.field] || button).focus();
  };
  dialog.showModal();
}
// Vẽ lại trang làm mất nút vừa bấm. Đóng hộp thoại xong thì đưa tiêu điểm về nút tương ứng.
export function focusAfterClose(selector, fallback = "#search") {
  $("#modal").addEventListener("close", () => ($(selector) || $(fallback))?.focus(), { once: true });
}
export function confirmAction(title, description, action, submitLabel) {
  showModal(title, `<p>${esc(description)}</p>`, async () => {
    await action();
  }, submitLabel);
}
export function chart(logs) {
  const days = Array.from({ length: 7 }, (_, i) => {
    return shift(dayKey(Date.now()), i - 6);
  });
  const sums = days.map((day) =>
    Math.round(logs.filter((x) => x.date === day).reduce((sum, x) => sum + (Number(x.minutes) || 0), 0) * 10) / 10,
  );
  const max = Math.max(15, ...sums);
  return `<div class="chart" role="img" aria-label="Thời gian luyện trong 7 ngày: ${sums.join(", ")} phút">${days.map((d, i) => `<div class="chart-col"><span class="chart-value">${sums[i]}′</span><div class="chart-bar" style="height:${(sums[i] / max) * 125}px"></div><small>${d.slice(8)}/${d.slice(5, 7)}</small></div>`).join("")}</div>`;
}
export async function speak(text) {
  const ok=await speakLines([text]);
  if(ok===false)toast("Chưa phát được. Chọn giọng tiếng Anh khác trong Hồ sơ hoặc đọc bản chữ.");
  return ok;
}
export async function busy(button, task) {
  button.disabled = true;
  button.setAttribute("aria-busy", "true");
  try {
    await task();
  } catch (error) {
    toast(error.message);
  } finally {
    button.removeAttribute("aria-busy");
    button.disabled = false;
  }
}
// Truyền levels = [] cho danh sách không có cấp độ để không hiện ô lọc thừa.
export function toolbar(extra = "", levels = ["A2", "B1", "B2", "C1"]) {
  const filter = levels.length
    ? `<label class="sr-only" for="level-filter">Lọc cấp độ</label><select id="level-filter"><option value="">Tất cả cấp độ</option>${options(levels)}</select>`
    : "";
  return `<div class="toolbar"><label class="sr-only" for="search">Tìm kiếm</label><input id="search" type="search" placeholder="Tìm kiếm…">${filter}${extra}</div>`;
}
export function bindFilters(render) {
  ["#search", "#level-filter", "#status-filter"].forEach((s) => {
    const el = $(s);
    if (el) el.addEventListener(s === "#search" ? "input" : "change", render);
  });
}
// Lưu rồi vẽ lại trang sẽ tạo ô lọc mới. Đọc giá trị trước khi vẽ lại để đặt lại sau đó.
export const readFilters = (selectors) => selectors.map((s) => [s, $(s)?.value ?? ""]);
export function applyFilters(saved = []) {
  saved.forEach(([s, value]) => {
    if ($(s)) $(s).value = value;
  });
}
export function searchable(text) {
  return String(text).trim().toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").replace(/đ/g,"d").replace(/\s+/g," ");
}
export function matches(row, text) {
  return (
    (!$("#search")?.value ||
      searchable(text).includes(searchable($("#search").value))) &&
    (!$("#level-filter")?.value || row.level === $("#level-filter").value) &&
    (!$("#status-filter")?.value || row.status === $("#status-filter").value)
  );
}
