import { esc } from "../../../ui.js";
import { kinds } from "../../../types/grammar.js";
const tabs = [
  "Lý thuyết & bản chất",
  "Ví dụ & ngoại lệ",
  "Luyện tập",
  "Ghi chú & đánh dấu",
];
function section(b) {
  if (["Công thức", "Bảng so sánh"].includes(b.type))
    return `<h3>${b.type}</h3><table><tbody>${b.text
      .split("\n")
      .map((row) => {
        const [head, ...rest] = row.split("→");
        return `<tr><th scope="row" lang="en">${esc(head)}</th><td>${esc(rest.join("→"))}</td></tr>`;
      })
      .join("")}</tbody></table>`;
  if (b.type === "Ví dụ")
    return `<blockquote><b lang="en">${esc(b.text)}</b><p>${esc(b.translation)}</p><small>${esc(b.reason)}</small></blockquote>`;
  return `<div class="gc-box"><strong>${b.type === "Lỗi thường gặp" ? "⚠ Lỗi sai người Việt hay mắc" : esc(b.type)}</strong><p>${esc(b.text)}</p></div>`;
}
export function view(l, tab, n, preview, viewOnly) {
  const sections = l.sections.filter(
    (s) =>
      Number(["Ví dụ", "Ngoại lệ", "Lỗi thường gặp"].includes(s.type)) === tab,
  );
  const readonly = preview || viewOnly;
  const panel = [
    sections.map(section).join("") || "<p>Chưa có nội dung.</p>",
    sections.map(section).join("") || "<p>Chưa có ví dụ.</p>",
    `<form id="gc-practice">${l.exercises
      .map(
        (
          q,
          i,
        ) => `<fieldset><legend>${i + 1} · ${kinds[q.type]}</legend><p>${esc(q.prompt)}</p>
 ${q.type === "choice" ? q.options.map((v) => `<label class="gc-option"><input required type="radio" name="a${i}" value="${esc(v)}"> ${esc(v)}</label>`).join("") : `<input name="a${i}" aria-label="Đáp án câu ${i + 1}" required maxlength="500" placeholder="${i === 0 ? "Đáp án" : "Nhập câu trả lời…"}">`}
 <details><summary>Gợi ý</summary>${esc(q.hint)}</details><div id="gc-mark${i}" aria-live="polite"></div></fieldset>`,
      )
      .join("")}
 ${l.exercises.length ? `<button class="btn primary" ${viewOnly ? "disabled" : ""}>${preview ? "Chấm thử" : "Chấm và lưu điểm"}</button>` : "Chưa có câu hỏi."}
 <div id="gc-score" role="status"></div></form>
 <details><summary id="gc-history">Lịch sử · ${n.history?.length || 0} lượt</summary><ol id="gc-attempts">${historyRows(n)}</ol></details>`,
    `<form id="gc-notes"><fieldset ${readonly ? "disabled" : ""}><legend>Sổ tay cá nhân</legend>
 <label class="gc-option"><input name="star" type="checkbox" ${n.star ? "checked" : ""}> Đánh dấu bài khó</label>
 <textarea aria-label="Ghi chú" rows="7" name="note" maxlength="4000" placeholder="Điều mình hay nhầm…">${esc(n.note || "")}</textarea>
 <div class="row"><button class="btn primary">Lưu ghi chú</button><button class="btn" type="button" data-do="card">Thêm vào Flashcard</button>
 ${readonly ? "" : '<a href="student-flashcard.html?set=personal">Ôn thẻ cá nhân ↗</a>'}</div></fieldset></form>`,
  ];
  return `<small>${l.level} · ${l.minutes} phút ${n.completed ? " · ✓ Hoàn thành" : ""}</small><h2>${esc(l.title)}</h2><p>${esc(l.goal)}</p>
 <div class="gc-tabs">${tabs.map((v, i) => `<button data-do="tab" data-i="${i}" aria-pressed="${tab === i}">${v}</button>`).join("")}</div>${panel[tab]}`;
}
export function historyRows(n) {
  return (n.history || [])
    .map(
      (h) =>
        `<li>${h.score}/${h.total} · ${new Date(h.at).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}</li>`,
    )
    .join("");
}
export function feedback(l, result) {
  result.marks.forEach((ok, i) => {
    const q = l.exercises[i];
    document.querySelector("#gc-mark" + i).innerHTML =
      `<div class="gc-box"><b>${ok ? "✓ Đúng" : "Cần xem lại"} · ${esc(q.answer)}</b><p>${esc(q.reason)}</p></div>`;
  });
  document.querySelector("#gc-score").textContent =
    `Kết quả ${result.score}/${result.total}`;
}
