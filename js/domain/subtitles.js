// Phụ đề WebVTT viết "&" thành "&amp;", nên phải đổi lại trước khi cho sinh viên đọc và chép.
const ENTITIES = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&apos;": "'", "&nbsp;": " " };

// Tập con SRT/WebVTT cho câu học tập. Kiểm tra toàn bộ trước khi thay editor.
export function parseSubtitles(text, duration, {overlap=false,limit=200}={}) {
  if (!Number.isFinite(duration) || duration <= 0) throw Error("Nhập thời lượng hợp lệ trước khi nhập phụ đề.");
  const blocks = String(text).replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").split(/(\n\s*\n)/);
  const cues = [];
  let line = 1;
  const seconds = value => {
    const parts = value.replace(",", ".").split(":").map(Number);
    return parts.reduce((sum, part) => sum * 60 + part, 0);
  };
  for (const block of blocks) {
    // Mảng gồm cả đoạn trống ngăn cách, nhờ vậy số dòng báo lỗi đúng khi có nhiều dòng trống.
    const rows = block.split("\n");
    const number = line;
    line += rows.length - 1;
    if (!block.trim() || /^(WEBVTT|NOTE|STYLE|REGION)(\s|$)/.test(rows[0])) continue;
    const index = rows.findIndex(row => row.includes("-->"));
    const match = rows[index]?.match(/^(\d{2}:\d{2}(?::\d{2})?[.,]\d{3})\s+-->\s+(\d{2}:\d{2}(?::\d{2})?[.,]\d{3})(?:\s+.*)?$/);
    if (!match) throw Error(`Dòng ${number}: mốc thời gian không hợp lệ.`);
    for (const stamp of match.slice(1))
      if (stamp.split(":").slice(1).some(part => Number(part.replace(",", ".")) >= 60))
        throw Error(`Dòng ${number + index}: phút/giây phải nhỏ hơn 60.`);
    const start = seconds(match[1]), end = seconds(match[2]);
    const content = rows.slice(index + 1).join(" ").replace(/<[^>]*>/g, "").replace(/&(?:amp|lt|gt|quot|#39|apos|nbsp);/g, (s) => ENTITIES[s]).trim();
    if (!content || start >= end || end > duration || !overlap && start < (cues.at(-1)?.end || 0))
      throw Error(`Dòng ${number + index}: câu rỗng, mốc chồng lấn hoặc vượt thời lượng.`);
    cues.push({ id: crypto.randomUUID(), start, end, text: content, translation: "" });
  }
  if (!cues.length || cues.length > limit) throw Error(`Cần 1–${limit} câu phụ đề.`);
  return cues;
}
