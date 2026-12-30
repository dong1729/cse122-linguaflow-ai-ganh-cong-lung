import test from "node:test";
import assert from "node:assert/strict";
import { chart } from "../js/ui.js";
import { studentOverview } from "../js/domain/analytics.js";

// 02:00 ngày 30/12 ở Việt Nam vẫn là ngày 29/12 ở Los Angeles.
const NOW = new Date("2026-12-29T19:00:00Z");

test("biểu đồ và số từ theo tuần giữ ngày Việt Nam khi máy đặt múi giờ khác", (t) => {
  const zone = process.env.TZ;
  process.env.TZ = "America/Los_Angeles";
  t.after(() => { if (zone === undefined) delete process.env.TZ; else process.env.TZ = zone; });
  t.mock.timers.enable({ apis: ["Date"], now: NOW });
  const logs = [{ studentId: 1, kind: "flashcard", date: "2026-12-30", minutes: 9, learnedCardIds: [7] }];
  const html = chart(logs);
  assert.match(html, />9′</);
  assert.match(html, /<small>30\/12<\/small><\/div><\/div>$/);
  const db = { progressLogs: logs, quizResults: [], cardReviews: [], submissions: [], assignments: [], quizzes: [], listeningLessons: [] };
  const seen = studentOverview(db, 1, NOW);
  assert.deepEqual(seen.weeks.map((w) => w.value), [0, 0, 0, 1]);
  assert.equal(seen.streak, 1);
});
