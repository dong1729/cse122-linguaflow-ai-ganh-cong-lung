import { esc } from "../../../ui.js";
import { blocks, levels, kinds, editable } from "../../../types/grammar.js";
export const button = (a, label, i = "") =>
  `<button class="btn sm" type="button" data-do="${a}" data-i="${i}">${label}</button>`;
const moves = (type, i = "") =>
  button(type + "Up", "↑", i) +
  button(type + "Down", "↓", i) +
  button(type + "Delete", "Xóa", i);
const statuses = { draft: "Bản nháp", published: "Xuất bản" };
export function editor(g, l, user) {
  if (!g) return "<p>Chọn thêm nhóm để bắt đầu.</p>";
  if (!editable(user, g))
    return `<h2>${esc(g.title)}</h2><p>Giáo trình chỉ đọc. Tạo bản riêng để chỉnh sửa mà vẫn giữ nguyên bản gốc.</p>${button("cloneGroup", "Nhân bản nhóm để sửa")}`;
  const field = (prefix, obj, key, title, choices) => {
    const attr = `data-field="${prefix}.${key}"`;
    const value = obj[key] ?? "";
    const text = esc(Array.isArray(value) ? value.join("\n") : value);
    const control = choices
      ? `<select ${attr}>${Object.entries(choices)
          .map(
            ([k, v]) =>
              `<option value="${esc(k)}" ${value === k ? "selected" : ""}>${esc(v)}</option>`,
          )
          .join("")}</select>`
      : key === "minutes"
        ? `<input type="number" min="1" max="240" ${attr} value="${text}">`
        : key === "title"
          ? `<input ${attr} maxlength="140" value="${text}">`
          : `<textarea rows="2" ${attr}>${text}</textarea>`;
    return `<label>${title}${control}</label>`;
  };
  const opts = (arr) => Object.fromEntries(arr.map((k) => [k, k]));
  const base = `<div class="row"><h2>Nhóm</h2>${moves("group")}${button("cloneGroup", "Nhân bản nhóm")}</div>
 ${field("g", g, "title", "Tên nhóm")}${field("g", g, "status", "Hiển thị nhóm", statuses)}${button("addLesson", "+ Thêm bài")}`;
  if (!l) return base;
  return (
    base +
    `<div class="row"><h2>Bài học</h2>${moves("lesson")}${button("cloneLesson", "Nhân bản bài")}</div>
 ${field("l", l, "title", "Tên bài")}<div class="gc-cols">${field("l", l, "level", "Trình độ", opts(levels))}${field("l", l, "minutes", "Số phút")}${field("l", l, "status", "Hiển thị bài", statuses)}</div>${field("l", l, "goal", "Mục tiêu")}
 <h3>Khối kiến thức</h3>${l.sections
   .map((b, i) => {
     const f = (...args) => field("sections." + i, b, ...args);
     return `<fieldset><legend>Khối ${i + 1}</legend>${moves("section", i)}${f("type", "Loại", opts(blocks))}${f("text", ["Công thức", "Bảng so sánh"].includes(b.type) ? "Mỗi dòng một cặp, ngăn bằng →" : "Nội dung")}${b.type === "Ví dụ" ? f("translation", "Bản dịch") + f("reason", "Giải thích") : ""}</fieldset>`;
   })
   .join("")}${button("addSection", "+ Thêm khối")}
 <h3>Bài tập</h3>${l.exercises
   .map((q, i) => {
     const f = (...args) => field("exercises." + i, q, ...args);
     return `<fieldset><legend>Câu ${i + 1}</legend>${moves("exercise", i)}${f("type", "Dạng", kinds)}${f("prompt", "Đề bài")}${q.type === "choice" ? f("options", "Các lựa chọn, mỗi dòng một đáp án") : ""}${f("answer", "Đáp án đúng")}${f("hint", "Gợi ý")}${f("reason", "Giải thích")}</fieldset>`;
   })
   .join("")}${button("addExercise", "+ Thêm câu hỏi")}`
  );
}
