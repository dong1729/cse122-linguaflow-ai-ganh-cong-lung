import test from "node:test";
import assert from "node:assert/strict";
import { learnerMetrics, longestStreak, XP_RULES } from "../js/domain/analytics.js";

// Kho tối thiểu cho studentOverview(); id 2 là sinh viên khác để kiểm tra không đọc chéo.
const base = () => ({
  users: [{ id: 1, role: "student", status: "active" }, { id: 2, role: "student", status: "active" }],
  progressLogs: [],
  quizResults: [],
  cardReviews: [],
  submissions: [],
  assignments: [],
  quizzes: [],
  listeningLessons: [],
});
const NOW = new Date("2026-12-12T10:00:00");

test("hồ sơ chưa học có XP, chuỗi, số từ bằng 0 và chưa có độ chính xác", () => {
  const m = learnerMetrics(base(), 1, NOW);
  assert.equal(m.xp, 0);
  assert.equal(m.streak, 0);
  assert.equal(m.learned, 0);
  assert.equal(m.quizAccuracy, null);
});

test("XP cộng thẻ đã nhớ, quiz, chuỗi và XP lượt luyện khu tự học", () => {
  const db = base();
  db.cardReviews.push({ studentId: 1, cardId: 5, status: "remembered" });
  db.quizResults.push({ studentId: 1, quizId: 1, score: 8, status: "completed" });
  db.progressLogs.push(
    { studentId: 1, kind: "listening", source: "member-practice", status: "completed", xp: 30, minutes: 0, date: "2026-12-11" },
    { studentId: 1, kind: "reading", source: "member-practice", status: "completed", xp: 20, minutes: 0, date: "2026-12-12" },
    { studentId: 2, kind: "reading", source: "member-practice", status: "completed", xp: 999, minutes: 0, date: "2026-12-12" },
  );
  const m = learnerMetrics(db, 1, NOW);
  assert.equal(m.streak, 2);
  assert.equal(m.learned, 1);
  assert.equal(m.quizAccuracy, 80);
  assert.equal(m.xp, XP_RULES.card + XP_RULES.quiz + 2 * XP_RULES.streakDay + 50);
});

test("XP mỗi lượt luyện bị giới hạn và bỏ qua giá trị âm/sai kiểu", () => {
  const db = base();
  db.progressLogs.push(
    { studentId: 1, kind: "exam", source: "member-practice", status: "completed", xp: 100000, minutes: 0, date: "2026-12-01" },
    { studentId: 1, kind: "exam", source: "member-practice", status: "completed", xp: -40, minutes: 0, date: "2026-12-01" },
    { studentId: 1, kind: "exam", source: "member-practice", status: "completed", xp: "abc", minutes: 0, date: "2026-12-01" },
  );
  assert.equal(learnerMetrics(db, 1, NOW).practiceXp, XP_RULES.practiceCap);
});

test("chuỗi dài nhất bỏ qua ngày trùng và ngắt khi thiếu ngày", () => {
  assert.equal(longestStreak(["2026-12-01", "2026-12-02", "2026-12-02", "2026-12-04"]), 2);
  assert.equal(longestStreak(["2026-11-30", "2026-12-01", "2026-12-02"]), 3);
  assert.equal(longestStreak([]), 0);
});
