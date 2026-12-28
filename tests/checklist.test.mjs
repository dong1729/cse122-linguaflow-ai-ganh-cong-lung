import test from "node:test";
import assert from "node:assert/strict";
import { startingChecklist } from "../js/domain/analytics.js";

test("Checklist lấy lịch sử riêng từng tài khoản, giữ tiến độ sau tải lại", () => {
  const db = { progressLogs: [], quizResults: [] };
  const flags = (id) => startingChecklist(JSON.parse(JSON.stringify(db)), id).map(step => step.done);
  const log = (studentId, kind, status = "completed") => db.progressLogs.push({ studentId, kind, status });
  log(1, "video");
  log(1, "listening", "pending");
  log(2, "listening");
  assert.deepEqual(flags(1), [false, false, false]);
  log(1, "flashcard");
  log(1, "flashcard");
  assert.deepEqual(flags(1), [true, false, false]);
  log(1, "listening");
  assert.deepEqual(flags(1), [true, true, false]);
  db.quizResults.push({ studentId: 1, status: "completed", score: 0 });
  assert.deepEqual(flags(1), [true, true, true]);
  assert.deepEqual(flags(2), [false, true, false]);
  log(2, "quiz");
  assert.deepEqual(flags(2), [false, true, true]);
});
