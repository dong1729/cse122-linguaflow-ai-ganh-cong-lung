// Quy tắc tính toán: dấu nháy, lịch ôn, kế hoạch tuần và phản hồi luyện viết.
import { test } from "node:test";
import assert from "node:assert/strict";
import { analyzeDraft, compareDictation } from "../js/domain/assessment.js";
import { normalizeAnswer } from "../js/domain/video.js";
import { schedule } from "../js/domain/srs.js";
import { agenda, makeWeek } from "../js/domain/week.js";
import { evaluateWritingPractice } from "../js/domain/ai-mock.js";
import { parseSubtitles } from "../js/domain/subtitles.js";

test("Lỗi phụ đề chỉ đúng số dòng khi có nhiều dòng trống", () => {
  const good = "WEBVTT\n\n\n\n00:01.000 --> 00:02.000\nHello";
  assert.equal(parseSubtitles(good, 60).length, 1);
  assert.throws(() => parseSubtitles(good + "\n\n\nsai mốc\nBye", 60), /Dòng 9:/);
});

test("Dấu nháy cong của điện thoại được coi như dấu nháy thẳng", () => {
  const result = compareDictation("I don't think it's late.", "I don’t think it’s late");
  assert.equal(result.accuracy, 100);
  assert.deepEqual(analyzeDraft("We don’t agree.", ["don't"]).found, ["don't"]);
  assert.equal(normalizeAnswer("Don’t"), normalizeAnswer("don't"));
});

test("SRS: bấm Dễ nhiều lần vẫn ra ngày hợp lệ, tối đa một năm", () => {
  let review = {};
  for (let i = 0; i < 40; i++) review = { ...review, ...schedule(review, "easy") };
  assert.equal(review.intervalDays, 365);
  assert.ok(Number.isFinite(Date.parse(review.nextReviewAt)));
});

test("Kế hoạch tuần bỏ qua bài đã khóa nộp, vẫn giữ bài cho nộp muộn", () => {
  const now = Date.parse("2026-12-30T05:00:00Z"); // 12:00 giờ Việt Nam
  const row = (id, more) => ({ id, title: "Bài " + id, status: "active", studentIds: [1], dueAt: "2026-12-30T03:00:00Z", ...more });
  const slots = (assignment) => {
    const facts = agenda({ assignments: [assignment] }, 1, now);
    const day = makeWeek({ today: "2026-12-30", facts }).find((d) => d.today);
    return { closed: facts.assignments[0].closed, planned: day.slots.some((s) => s.kind === "lesson") };
  };
  assert.deepEqual(slots(row(1)), { closed: true, planned: false });
  assert.deepEqual(slots(row(2, { allowLate: true })), { closed: false, planned: true });
  assert.deepEqual(slots(row(3, { dueAt: "2026-12-30T12:00:00Z" })), { closed: false, planned: true });
});

test("Luyện viết email: tên người viết dưới lời kết không bị bắt lỗi", () => {
  const text = "Dear Ms Lan,\n\nI am writing to ask about the project because I missed the class yesterday. Could you send me the notes?\n\nKind regards,\nMinh";
  const spec = { genre: "email", targetMin: 10, targetMax: 60 };
  const result = evaluateWritingPractice(text, spec);
  assert.deepEqual(result.errors, []);
  assert.ok(!result.improvements.some((s) => s.includes("câu kết lịch sự")));
  assert.ok(evaluateWritingPractice(text.replace("Kind regards,\nMinh", "See you"), spec).errors.length);
  assert.ok(evaluateWritingPractice(text.replace("because I missed", "because i’ve missed"), spec).errors.some((s) => s.includes("viết hoa")));
});

test("Lịch học bỏ qua thẻ đã lưu trữ và thẻ của bộ từ đã ẩn", () => {
  const now = Date.parse("2026-12-30T05:00:00Z");
  const cardReviews = [1, 2, 3].map((cardId) => ({ studentId: 1, cardId, nextReviewAt: "2026-12-29T03:00:00Z" }));
  const facts = agenda({
    cardReviews,
    vocabSets: [{ id: 10, status: "active" }, { id: 20, status: "archived" }],
    flashcards: [{ id: 1, setId: 10, status: "active" }, { id: 2, setId: 10, status: "archived" }, { id: 3, setId: 20, status: "active" }],
  }, 1, now);
  assert.deepEqual(facts.reviews, { "2026-12-30": 1 });
});
