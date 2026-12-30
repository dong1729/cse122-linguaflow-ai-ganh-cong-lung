import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { migrate } from "../js/api.js";
import { importMemberCatalog } from "../js/domain/member-catalog.js";
import { buildReadingLibrary, relatedCards } from "../js/domain/reading-library.js";
import { acceptsWork } from "../js/domain/assessment.js";
import { makePlan } from "../js/domain/analytics.js";
import { resumeActivity } from "../js/learning/resume.js";

const NOW = Date.parse("2026-12-30T10:00:00Z");
const work = (over = {}) => ({ id: 1, status: "active", type: "writing", title: "Bài", studentIds: [1], teacherId: 5, dueAt: "2026-12-31T10:00:00Z", ...over });

test("chỉ bài đang mở và còn hạn mới được coi là bài cần làm", () => {
  assert.equal(acceptsWork(work(), NOW), true);
  assert.equal(acceptsWork(work({ dueAt: "2026-12-29T10:00:00Z" }), NOW), false);
  assert.equal(acceptsWork(work({ dueAt: "2026-12-29T10:00:00Z", allowLate: true }), NOW), true);
  assert.equal(acceptsWork(work({ opensAt: "2026-12-30T12:00:00Z" }), NOW), false);
  assert.equal(acceptsWork(work({ status: "archived" }), NOW), false);
});

test("Tổng quan không gợi ý bài đã khóa, chọn bài còn nhận gần hạn nhất", () => {
  const db = {
    listeningLessons: [], listeningProgress: [], submissions: [], videoProgress: [],
    assignments: [
      work({ id: 1, dueAt: "2026-12-20T10:00:00Z" }),
      work({ id: 2, dueAt: "2027-01-05T10:00:00Z" }),
      work({ id: 3, dueAt: "2027-01-02T10:00:00Z" }),
    ],
  };
  assert.equal(resumeActivity(db, { id: 1 }, NOW).upcoming.id, 3);
  db.assignments.length = 1;
  const only = resumeActivity(db, { id: 1 }, NOW);
  assert.equal(only.upcoming, undefined);
  assert.notEqual(only.tag, "BÀI ĐƯỢC GIAO");
});

test("gói ôn không có bước rỗng và luôn đủ 10 phút", () => {
  const card = { id: 7, status: "active" }, wrong = { question: "Q?", options: ["a", "b"], answer: 0 };
  const db = {
    flashcards: [card], quizzes: [], quizResults: [],
    cardReviews: [{ studentId: 1, cardId: 7, status: "review" }],
  };
  const kinds = () => makePlan(db, 1).steps.map((s) => s.kind);
  const total = () => makePlan(db, 1).steps.reduce((n, s) => n + s.minutes, 0);
  assert.deepEqual([kinds(), total()], [["cards", "reflection"], 10]);
  db.quizResults.push({ studentId: 1, quizId: 1, wrongQuestions: [wrong] });
  assert.deepEqual([kinds(), total()], [["cards", "quiz", "reflection"], 10]);
  db.cardReviews = [];
  assert.deepEqual([kinds(), total()], [["quiz", "reflection"], 10]);
});

test("mỗi bài đọc có tên riêng, không trùng nhau", async () => {
  const seed = JSON.parse(await readFile(new URL("../assets/data/db.json", import.meta.url), "utf8"));
  const titles = buildReadingLibrary(migrate(importMemberCatalog(seed))).map((p) => p.title);
  assert.equal(new Set(titles).size, titles.length, titles.join(" | "));
});

test("từ khó trong bài đọc không lặp khi nằm ở nhiều bộ thẻ", () => {
  const passage = { paragraphs: [{ text: "The deadline is near." }] };
  const flashcards = [{ id: 1, word: "deadline" }, { id: 2, word: "Deadline" }];
  assert.deepEqual(relatedCards({ flashcards }, passage).map((c) => c.id), [1]);
});
