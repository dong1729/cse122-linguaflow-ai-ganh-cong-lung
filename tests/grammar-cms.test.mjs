import { learning } from "../backend/learning.js";
import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { grammarCMS } from "../backend/grammar-cms.js";
import { copyGroup } from "../js/services/grammarService.js";
import { validate, normalized, grade } from "../js/types/grammar.js";
const admin = { id: 1, role: "admin" },
  teacher = { id: 2, role: "teacher" },
  student = { id: 3, role: "student" };
function fixture(t) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  learning(db);
  return grammarCMS(db);
}
test("Khoảng trắng trước dấu cuối câu không làm sai đáp án", () => {
  assert.equal(normalized("She goes to school ."), "she goes to school");
  assert.equal(normalized("Really ? !"), "really");
  const lesson = { exercises: [{ type: "rewrite", answer: "She doesn't like tea." }] };
  assert.equal(grade(lesson, ["She doesn’t like tea ."]).score, 1);
  assert.equal(grade(lesson, ["She doesn't likes tea."]).score, 0);
});
test("Grammar seed, attempts, private history and notes", (t) => {
  const api = fixture(t);
  const { groups, rev } = api(student);
  assert.equal(groups.length, 6);
  for (const g of groups) {
    assert.equal(g.lessons.length, 3);
    for (const l of g.lessons) {
      const { result } = api(student, {
        action: "attempt",
        lesson: l.id,
        rev,
        answers: l.exercises.map((q) => q.answer),
      });
      assert.equal(result.score, 3);
    }
  }
  const lesson = groups[0].lessons[0].id;
  api(student, { action: "note", lesson, rev, note: "private", star: true });
  assert.equal(api(student).notes[lesson].history.length, 1);
  for (const u of [teacher, admin, { ...student, id: 4 }])
    assert.deepEqual(api(u).notes, {});
  assert.throws(() => api(student, { action: "save", groups, rev }), {
    status: 403,
  });
  assert.throws(
    () => api(teacher, { action: "note", lesson, rev, note: "", star: true }),
    { status: 403 },
  );
  assert.throws(
    () =>
      api(student, { action: "note", lesson, rev, note: "", star: true }, true),
    { status: 403 },
  );
});
test("CMS isolation, publishing, stale saves and admin moderation", (t) => {
  const api = fixture(t),
    other = { ...teacher, id: 8 };
  const { groups, rev } = api(teacher);
  const copy = copyGroup(groups[0], teacher);
  groups.push(copy);
  const save = (u, groups, rev) => api(u, { action: "save", groups, rev });
  save(teacher, groups, rev);
  assert.equal(api(other).groups.length, 6);
  assert.equal(api(student).groups.length, 6);
  assert.equal(api(admin).groups.length, 7);
  assert.throws(() => save(teacher, groups, rev), { status: 409 });
  copy.status = "published";
  copy.lessons[1].status = "draft";
  save(teacher, groups, 2);
  assert.equal(api(student).groups.at(-1).lessons.length, 2);
  const foreign = api(other).groups;
  foreign.at(-1).title = "changed";
  assert.throws(() => save(other, foreign, 3), { status: 403 });
  assert.throws(() => save(other, foreign.slice(0, -1), 3), { status: 403 });
  save(admin, groups.slice(0, -1), 3);
  assert.throws(() => save(teacher, groups, 4), { status: 409 });
});
test("Reject duplicate keys and inconsistent quiz options", (t) => {
  const { groups } = fixture(t)(admin);
  assert.throws(() => validate([...groups, groups[0]]), { status: 400 });
  groups[0].lessons[0].exercises[0].answer = "no such option";
  assert.throws(() => validate(groups), { status: 400 });
});
test("Concurrent notes and same-day attempts preserve privacy and activity counts", (t) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  const records = learning(db),
    api = grammarCMS(db);
  const { groups, rev } = api(student),
    l = groups[0].lessons[0];
  const input = {
    action: "note",
    lesson: l.id,
    rev,
    star: true,
    note: "only mine",
  };
  api(student, input);
  assert.throws(() => api(student, input), { status: 409 });
  assert.equal(api(student, undefined, true, rev).viewOnly, true);
  for (let i = 0; i < 2; i++)
    api(student, {
      action: "attempt",
      rev,
      lesson: l.id,
      answers: l.exercises.map((q) => q.answer),
    });
  const logs = records.snapshot(student, { assignments: [] }).progressLogs;
  assert.equal(logs.length, 1);
  assert.equal(logs[0].correct, 3);
  assert.ok(!JSON.stringify(logs).includes("only mine"));
  assert.equal(api(student).notes[l.id].history.length, 2);
});
