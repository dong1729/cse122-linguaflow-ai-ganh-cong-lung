import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { grammarCMS } from "../backend/grammar-cms.js";
import { copyGroup } from "../js/services/grammarService.js";
import { validate } from "../js/types/grammar.js";
const admin = { id: 1, role: "admin" },
  teacher = { id: 2, role: "teacher" },
  student = { id: 3, role: "student" };
function fixture(t) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  return grammarCMS(db);
}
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
