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

test("sửa được bài giao khi học liệu đính kèm đã lưu trữ", () =>
  withStore(async (store, account) => {
    const t = await account("Teacher", "teacher"), a = await account("Learner", "student"), c = store.courses;
    c.write(t, [{ entity: "vocabSets", values: { title: "Old deck" } }, { entity: "vocabSets", values: { title: "Other deck" } }]);
    const set = c.snapshot(t).vocabSets.find((s) => s.title === "Old deck");
    const other = c.snapshot(t).vocabSets.find((s) => s.title === "Other deck");
    c.write(t, [{ entity: "assignments", values: {
      title: "Learn deck", type: "vocabulary", studentIds: [a.id], dueAt: later(1), resourceId: set.id, resourceType: "vocabSets" } }]);
    const row = c.snapshot(t).assignments[0];
    for (const s of [set, other]) c.write(t, [{ entity: "vocabSets", values: { id: s.id, status: "archived" } }]);

    c.write(t, [{ entity: "assignments", values: { ...row, dueAt: later(3) } }]);
    const saved = c.snapshot(t).assignments[0];
    assert.equal(saved.resourceId, set.id);
    assert.notEqual(saved.dueAt, row.dueAt);
    // Vẫn không được gắn mới một học liệu đã lưu trữ.
    assert.throws(() => c.write(t, [{ entity: "assignments", values: { ...saved, resourceId: other.id } }]), { status: 403 });
  }));

test("sửa được bài giao khi một sinh viên đã nộp rồi bị khóa tài khoản", () =>
  withStore(async (store, account) => {
    const admin = await account("Admin", "admin"), t = await account("Teacher", "teacher");
    const a = await account("Learnera", "student"), b = await account("Learnerb", "student"), out = await account("Outsider", "student");
    const c = store.courses;
    c.write(t, [{ entity: "assignments", values: { title: "Essay", type: "writing", studentIds: [a.id, b.id], dueAt: later(1) } }]);
    const row = c.snapshot(t).assignments[0];
    c.write(a, [{ entity: "submissions", values: { assignmentId: row.id, text: "I write about my campus life and study habits every week." } }]);
    for (const x of [a, out]) await store.saveAccount(admin, { id: x.id, status: "disabled" });

    c.write(t, [{ entity: "assignments", values: { ...row, dueAt: later(3) } }]);
    assert.deepEqual(c.snapshot(t).assignments[0].studentIds, [a.id, b.id]);
    // Tài khoản khóa chưa từng được giao thì vẫn bị từ chối.
    const latest = c.snapshot(t).assignments[0];
    assert.throws(() => c.write(t, [{ entity: "assignments", values: { ...latest, studentIds: [a.id, b.id, out.id] } }]), { status: 403 });
  }));
