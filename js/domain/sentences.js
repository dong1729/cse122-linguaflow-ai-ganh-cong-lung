// Danh xưng (kèm chữ cái đầu tên) và "e.g." luôn đi với từ phía sau, nên dấu chấm ở đây không kết thúc câu.
const KEEP_GOING = /(?:^|[\s("'“‘])(?:(?:Mr|Mrs|Ms|Dr|Prof|St)\.(?:\s?[A-Z]\.)*|vs\.|e\.g\.|i\.e\.)$|^(?:[A-Z]\.\s?)+$/;
// Những chữ này có thể đứng cuối câu: chỉ nối tiếp khi từ sau viết thường ("9 a.m. on Monday").
const MAYBE_END = /(?:^|\s|\d)(?:a\.m|p\.m|etc|approx|U\.S|U\.K)\.$/i;

/** Chia đoạn tiếng Anh thành câu. Không cắt ở "Dr. Smith", "9.30 a.m. on Monday" hay số thập phân. */
export function splitSentences(text) {
  const out = [];
  for (const line of String(text || "").split(/\r?\n+/)) {
    // Cắt tại khoảng trắng sau dấu câu; dấu câu có thể nằm trong ngoặc kép: He said "Go home." Then he left.
    const parts = line.trim().split(/(?<=[.!?…]["'”’)]*)\s+/).filter(Boolean);
    let sentence = "";
    parts.forEach((part, i) => {
      sentence = sentence ? `${sentence} ${part}` : part;
      const next = parts[i + 1];
      const goesOn = KEEP_GOING.test(sentence) || (MAYBE_END.test(sentence) && /^[a-z]/.test(next || ""));
      if (next && goesOn) return;
      out.push(sentence);
      sentence = "";
    });
  }
  return out;
}
