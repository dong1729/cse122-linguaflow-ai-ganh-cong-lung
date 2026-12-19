// Mốc học liệu hiện có chỉ theo câu. Chia đều thời lượng để tạo nhịp tô từ ước lượng;
// không coi đây là thời gian chính xác của từng từ trong video gốc.
export const transcriptWords = (text) =>
  String(text || "").match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g) || [];

export function approximateWordIndex(segment, time) {
  const count = transcriptWords(segment?.text).length;
  if (!count || !Number.isFinite(time) || time < segment.start || time >= segment.end)
    return -1;
  const portion = (time - segment.start) / (segment.end - segment.start);
  return Math.min(count - 1, Math.floor(portion * count));
}
