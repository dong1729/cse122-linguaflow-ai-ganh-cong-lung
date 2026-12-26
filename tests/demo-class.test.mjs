import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { sharedStore } from "../backend/shared.js";
import { seedDemoClass, demoStudents } from "../scripts/demo-class.mjs";

test("lớp mẫu: đủ dữ liệu cho 5 màn giảng viên, chạy lại không nhân đôi", async () => {
  const dir = await mkdtemp(join(tmpdir(), "lf-class-"));
  const store = sharedStore(dir);
  const make = (name, role) => store.create({ name, email: role + "@example.test", password: randomBytes(12).toString("hex") }, role);
  try {
    const demo = { teacher: await make("Teacher", "teacher"), student: await make("Student", "student") };
    assert.equal(await seedDemoClass(store, demo), true);
    const s = store.courses.snapshot(demo.teacher);
    const owned = (rows) => rows.filter((r) => r.ownerId === demo.teacher.id);
    const [set] = owned(s.vocabSets);
    assert.equal(s.flashcards.filter((c) => c.setId === set.id).length, 4);
    assert.equal(owned(s.quizzes).length, 1);
    for (const l of owned(s.listeningLessons)) for (const q of l.questions) assert.ok(l.transcript.includes(q.answer));
    assert.equal(s.assignments.length, 3);
    assert.ok(s.assignments.every((a) => Date.parse(a.dueAt) > Date.now()));
    assert.deepEqual(s.submissions.map((r) => r.status).sort(), ["graded", "graded", "pending", "pending"]);

    // Sinh viên demo thấy bài được giao nhưng không thấy bài nộp của bạn khác.
    const mine = store.courses.snapshot(demo.student);
    assert.equal(mine.assignments.length, 3);
    assert.equal(mine.submissions.length, 0);

    // Mở máy chủ lần sau: giữ nguyên dữ liệu, không tạo thêm tài khoản.
    assert.equal(await seedDemoClass(store, demo), false);
    assert.equal(store.accounts().length, 2 + demoStudents.length);
    assert.equal(store.courses.snapshot(demo.teacher).assignments.length, 3);
  } finally {
    store.close();
    await rm(dir, { recursive: true, force: true });
  }
});
