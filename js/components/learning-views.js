import { esc } from "../ui.js";
/** Thành phần dùng chung giữa trang học và Live Preview của giảng viên. */
export function flashcardFace(card, back = false) {
  return back
    ? `<span class="eyebrow">NGHĨA & NGỮ CẢNH</span><h2>${esc(card.meaning)}</h2><p>${esc(card.example)}</p>${card.example_vi ? `<p class="small muted">${esc(card.example_vi)}</p>` : ""}`
    : `<span class="eyebrow">CHẠM HOẶC NHẤN SPACE</span><h2>${esc(card.word)}</h2><p>${esc(card.phonetic)}</p><span class="badge">${esc(card.type)}</span>`;
}
export function gapInputs(questions, { preview = false } = {}) {
  return questions
    .map(
      (q, i) =>
        `<label>${i + 1}. ${esc(q.prompt)}<input ${preview ? "data-preview-answer" : `name="gap${i}"`} ${preview ? "" : "required"} maxlength="120" autocomplete="off"></label>`,
    )
    .join("");
}
