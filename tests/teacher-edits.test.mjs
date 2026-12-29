import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { sharedStore } from "../backend/shared.js";
import { classOverview } from "../js/domain/analytics.js";

// Kho SQLite tạm và mật khẩu ngẫu nhiên, tách khỏi local-data thật.
async function withStore(run) {
  const dir = await mkdtemp(join(tmpdir(), "lf-teacher-edits-"));
  const store = sharedStore(dir);
  const account = (name, role) =>
    store.create({ name, email: `${name.toLowerCase()}@example.test`, password: randomBytes(12).toString("hex") }, role);
  try {
    await run(store, account);
  } finally {
    store.close();
    await rm(dir, { recursive: true, force: true });
  }
}
const later = (days) => new Date(Date.now() + days * 86400000).toISOString();

test("nộp muộn tính theo hạn lúc nộp, không theo hạn giảng viên sửa sau đó", () => {
  const db = {
    users: [{ id: 1, role: "student", status: "active", name: "An" }],
    assignments: [{ id: 9, teacherId: 5, status: "active", type: "writing", studentIds: [1], dueAt: "2026-12-10T10:00:00Z" }],
    submissions: [{
      id: 3, assignmentId: 9, studentId: 1, status: "pending", submittedAt: "2026-12-12T10:00:00Z",
      brief: { dueAt: "2026-12-20T10:00:00Z" },
    }],
    quizResults: [], quizzes: [], progressLogs: [], listeningLessons: [],
  };
  assert.equal(classOverview(db, 5).rows[0].late, 0);
  db.submissions[0].brief.dueAt = "2026-12-11T10:00:00Z";
  assert.equal(classOverview(db, 5).rows[0].late, 1);
  // Bài nộp cũ chưa lưu đề kèm theo thì vẫn dùng hạn của bài giao.
  delete db.submissions[0].brief;
  assert.equal(classOverview(db, 5).rows[0].late, 1);
});
