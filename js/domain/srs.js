/** Bộ lập lịch dễ giải thích (không tuyên bố là SM-2 chuẩn).
 * Again: 10 phút; Hard: tối thiểu 1 ngày; Good: nhân hệ số;
 * Easy: tối thiểu 4 ngày. Tính từ thời điểm đánh giá thực tế. */
export const RATINGS = ["again", "hard", "good", "easy"];
// Không hẹn xa hơn một năm: bấm Dễ nhiều lần từng đẩy ngày ôn vượt giới hạn của Date.
const MAX_DAYS = 365;
export function schedule(previous = {}, rating, now = new Date()) {
  if (!RATINGS.includes(rating)) throw Error("Mức ghi nhớ không hợp lệ.");
  const old = Number(previous.intervalDays) || 0;
  let ease = Number(previous.ease) || 2.5;
  const intervals = {
    again: 10 / 1440,
    hard: Math.max(1, old * 1.2),
    good: old < 1 ? 1 : old * ease,
    easy: Math.max(4, old * ease * 1.3),
  };
  if (rating === "hard") ease = Math.max(1.3, ease - 0.15);
  if (rating === "easy") ease = Math.min(3.2, ease + 0.15);
  const intervalDays =
    rating === "again"
      ? intervals.again
      : Math.min(MAX_DAYS, Math.round(intervals[rating] * 10) / 10);
  return {
    rating,
    ease,
    intervalDays,
    repetitions: (previous.repetitions || 0) + 1,
    lapses: (previous.lapses || 0) + (rating === "again" ? 1 : 0),
    status: ["again", "hard"].includes(rating) ? "review" : "remembered",
    reviewedAt: now.toISOString(),
    nextReviewAt: new Date(+now + intervalDays * 86400000).toISOString(),
  };
}
export function reviewQueue(
  cards,
  reviews,
  studentId,
  now = new Date(),
  dueOnly = false,
) {
  const own = reviews.filter((r) => r.studentId === studentId);
  const info = (card) => own.find((r) => r.cardId === card.id);
  return cards
    .filter(
      (card) =>
        !dueOnly ||
        !info(card)?.nextReviewAt ||
        new Date(info(card).nextReviewAt) <= now,
    )
    .sort((a, b) => {
      const ra = info(a),
        rb = info(b);
      const priority = (r) =>
        r?.status === "review"
          ? 0
          : !r || !r.nextReviewAt || new Date(r.nextReviewAt) <= now
            ? 1
            : 2;
      return (
        priority(ra) - priority(rb) ||
        new Date(ra?.nextReviewAt || 0) - new Date(rb?.nextReviewAt || 0) ||
        a.id - b.id
      );
    });
}
/** Tổng hợp trạng thái SRS của người học trên một tập thẻ. */
export function summarizeSrs(cards, reviews, studentId, now = new Date()) {
  const byCard = new Map();
  for (const r of reviews || [])
    if (r.studentId === studentId) byCard.set(r.cardId ?? r.id, r);
  let newCount = 0,
    learningCount = 0,
    reviewCount = 0,
    masteredCount = 0,
    dueCount = 0;
  for (const card of cards || []) {
    const r = byCard.get(card.id);
    const due = !r?.nextReviewAt || new Date(r.nextReviewAt) <= now;
    if (r && due) dueCount++;
    if (!r) newCount++;
    else if (r.status === "remembered" && (r.intervalDays || 0) >= 7)
      masteredCount++;
    else if (r.status === "review") learningCount++;
    else reviewCount++;
  }
  return {
    total: (cards || []).length,
    newCount,
    learningCount,
    reviewCount,
    masteredCount,
    dueCount,
  };
}
export function cardProgressTag(review, now = new Date()) {
  if (!review) return { key: "new", label: "Từ mới", tone: "gray" };
  if (review.status === "remembered" && (review.intervalDays || 0) >= 7)
    return { key: "mastered", label: "Thành thạo", tone: "green" };
  if (!review.nextReviewAt || new Date(review.nextReviewAt) <= now)
    return { key: "due", label: "Đến hạn ôn", tone: "amber" };
  if (review.status === "review")
    return { key: "learning", label: "Cần ôn lại", tone: "amber" };
  return { key: "review", label: "Đang nhớ", tone: "green" };
}
export function buildQuizChoices(card, pool, maxOptions = 4) {
  const correctMeaning = String(card.meaning || card.meaning_vi || "").trim();
  const distractors = [];
  const seen = new Set([correctMeaning.toLowerCase()]);
  const list = pool || [];
  const start = list.length ? Number(card.id || 0) % list.length : 0;
  for (let i = 0; i < list.length && distractors.length < maxOptions - 1; i++) {
    const item = list[(start + i) % list.length];
    const meaning = String(item.meaning || item.meaning_vi || "").trim();
    if (!meaning || seen.has(meaning.toLowerCase())) continue;
    seen.add(meaning.toLowerCase());
    distractors.push(meaning);
  }
  const choices = [...distractors];
  const slot = (Number(card.id || 0) + String(card.word || "").length) % (choices.length + 1);
  choices.splice(slot, 0, correctMeaning);
  return { choices, answerIndex: slot };
}
export function checkTypedRecall(expectedWord, typed) {
  const clean = (s) =>
    String(s || "")
      .trim()
      .toLowerCase()
      .replace(/[’‘]/g, "'")
      .replace(/\s+/g, " ");
  const expected = clean(expectedWord);
  const actual = clean(typed);
  return {
    correct: Boolean(actual) && actual === expected,
    expected: String(expectedWord || "").trim(),
    actual: String(typed || "").trim(),
  };
}
export function maskWordHint(word) {
  return String(word || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => (part.length <= 1 ? part : part[0] + "_".repeat(part.length - 1)))
    .join(" ");
}

