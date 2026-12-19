import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { sharedStore } from "../backend/shared.js";

// Kho SQLite tạm, tách khỏi local-data thật. Mật khẩu ngẫu nhiên, không dùng mật khẩu thật.
const account = (store, name, role) =>
  store.create({ name, email: `${name.toLowerCase()}@example.test`, password: randomBytes(12).toString("hex") }, role);
const essay = (who) => `${who} writes a short paragraph about campus life and study habits.`;

test("giao → nộp → chấm: quyền sở hữu và phạm vi dữ liệu", async () => {
  const dir = await mkdtemp(join(tmpdir(), "lf-course-"));
  const store = sharedStore(dir);
  try {
    const t1 = await account(store, "Teacherone", "teacher");
    const t2 = await account(store, "Teachertwo", "teacher");
    const a = await account(store, "Studenta", "student");
    const b = await account(store, "Studentb", "student");
    const c = store.courses;
    c.write(t1,[{entity:"quizzes",values:{title:"Private quiz",status:"draft",questions:[]}}]);
    assert.ok(c.snapshot(t1).quizzes.some(q=>q.title==="Private quiz"));
    assert.ok(!c.snapshot(t2).quizzes.some(q=>q.title==="Private quiz"));
    assert.ok(!c.snapshot(a).quizzes.some(q=>q.title==="Private quiz"));
    const due = new Date(Date.now() + 86400000).toISOString();

    c.write(t1, [{ entity: "assignments", values: { title: "Essay 1", type: "writing", studentIds: [a.id, b.id], dueAt: due } }]);
    const assignment = c.snapshot(t1).assignments.find((x) => x.title === "Essay 1");
    assert.equal(assignment.teacherId, t1.id);
    assert.equal(c.snapshot(t2).assignments.some((x) => x.id === assignment.id), false, "GV khác không thấy bài giao");

    c.write(a, [{ entity: "submissions", values: { assignmentId: assignment.id, text: essay("Student A") } }]);
    c.write(b, [{ entity: "submissions", values: { assignmentId: assignment.id, text: essay("Student B") } }]);
    const subA = c.snapshot(t1).submissions.find((s) => s.studentId === a.id);

    // B gửi kèm id bài của A: chỉ được sửa bài của chính B.
    c.write(b, [{ entity: "submissions", values: { id: subA.id, assignmentId: assignment.id, text: essay("Tampered by B") } }]);
    const after = c.snapshot(t1).submissions;
    assert.match(after.find((s) => s.studentId === a.id).text, /Student A/);
    assert.match(after.find((s) => s.studentId === b.id).text, /Tampered by B/);
    assert.deepEqual(c.snapshot(a).submissions.map((s) => s.studentId), [a.id], "SV chỉ thấy bài của mình");

    assert.throws(() => c.write(t2, [{ entity: "submissions", values: { id: subA.id, score: 9, feedback: "Good structure overall." } }]), { status: 403 });
    c.write(t2,[{entity:"assignments",values:{title:"Essay 2",type:"writing",studentIds:[a.id],dueAt:due}}]);
    const other=c.snapshot(t2).assignments[0];
    assert.throws(()=>c.write(t2,[{entity:"submissions",values:{id:subA.id,assignmentId:other.id,score:9,feedback:"Clear writing and logic."}}]),{status:403});
    c.write(t1, [{ entity: "submissions", values: { id: subA.id, score: 8.5, feedback: "Clear ideas, check articles." } }]);
    const graded = c.snapshot(a).submissions[0];
    assert.equal(graded.status, "graded");
    assert.equal(graded.score, 8.5);
    assert.throws(() => c.write(a, [{ entity: "submissions", values: { assignmentId: assignment.id, text: essay("Resubmit") } }]), { status: 403 });
    assert.throws(() => c.write(a, [{ entity: "assignments", values: { title: "Hack", studentIds: [a.id], dueAt: due } }]), { status: 403 });
  } finally {
    store.close();
    await rm(dir, { recursive: true, force: true });
  }
});

test("giảng viên không chuyển thẻ của người khác sang bộ của mình", async () => {
  const dir = await mkdtemp(join(tmpdir(), "lf-course-"));
  const store = sharedStore(dir);
  try {
    const t1 = await account(store, "Ownerone", "teacher");
    const t2 = await account(store, "Ownertwo", "teacher");
    const c = store.courses;
    c.write(t1, [{ entity: "vocabSets", values: { title: "Set of T1" } }]);
    c.write(t2, [{ entity: "vocabSets", values: { title: "Set of T2" } }]);
    const sets = c.snapshot(t1).vocabSets;
    const s1 = sets.find((s) => s.title === "Set of T1"), s2 = sets.find((s) => s.title === "Set of T2");
    c.write(t2, [{ entity: "flashcards", values: { setId: s2.id, word: "campus" } }]);
    const card = c.snapshot(t2).flashcards.find((f) => f.word === "campus" && f.setId === s2.id);
    assert.throws(() => c.write(t1, [{ entity: "flashcards", values: { id: card.id, setId: s1.id, word: "stolen" } }]), { status: 403 });
    assert.equal(c.snapshot(t2).flashcards.find((f) => f.id === card.id).word, "campus");
  } finally {
    store.close();
    await rm(dir, { recursive: true, force: true });
  }
});
