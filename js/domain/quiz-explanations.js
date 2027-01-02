/** Lời giải từng lựa chọn của quiz. Ô để trống được tự sinh theo đáp án đúng.
 * Câu tự sinh phải tính lại khi đổi đáp án, nên trình soạn chỉ nạp lại phần giảng viên tự viết. */
const auto = (option, correct, explain) =>
  correct ? `Đúng: ${explain}` : `Sai: “${option}” không phù hợp. ${explain}`;

export function fillExplanations({ options, answer, explain }, written = []) {
  return options.map((option, i) => written[i]?.trim() || auto(option, i === answer, explain));
}

export function writtenExplanations({ options = [], explain = "", optionExplanations = [] }) {
  return options.map((option, i) => {
    const text = optionExplanations[i] || "";
    return text === auto(option, true, explain) || text === auto(option, false, explain) ? "" : text;
  });
}
