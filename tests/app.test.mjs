import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { adaptCurriculum } from "../js/domain/curriculum.js";
import { api } from "../js/api.js";
const db = adaptCurriculum(
  JSON.parse(readFileSync(new URL("../assets/data/db.json", import.meta.url))),
);
const storage = new Map();
globalThis.localStorage = {
  getItem: (k) => storage.get(k) || null,
  setItem: (k, v) => storage.set(k, v),
  removeItem: (k) => storage.delete(k),
};
globalThis.fetch = async () => ({
  ok: true,
  json: async () => structuredClone(db),
});
test("Required entities meet curriculum minimums, have unique IDs, dates and statuses", () => {
  for (const entity of [
    "users",
    "topics",
    "vocabSets",
    "flashcards",
    "listeningLessons",
    "quizzes",
    "quizResults",
    "assignments",
    "submissions",
    "progressLogs",
  ]) {
    const minimum = {
      users: 5,
      topics: 5,
      vocabSets: 5,
      flashcards: 20,
      listeningLessons: 3,
      quizzes: 3,
      quizResults: 5,
      assignments: 5,
      submissions: 5,
      progressLogs: 5,
    };
    assert.ok(db[entity].length >= minimum[entity], entity);
    assert.equal(new Set(db[entity].map((r) => r.id)).size, db[entity].length);
    for (const r of db[entity]) {
      assert.ok(Number.isFinite(Date.parse(r.createdAt)));
      assert.ok(Number.isFinite(Date.parse(r.updatedAt)));
      assert.ok(r.status);
    }
  }
});
test("Foreign keys and quiz grading data are consistent", () => {
  const has = (table, id) => db[table].some((r) => r.id === id);
  for (const s of db.vocabSets) assert.ok(has("topics", s.topicId));
  for (const c of db.flashcards) assert.ok(has("vocabSets", c.setId));
  for (const a of db.assignments) {
    assert.ok(has("users", a.teacherId));
    a.studentIds.forEach((id) => assert.ok(has("users", id)));
  }
  const pairs = new Set();
  for (const s of db.submissions) {
    assert.ok(has("assignments", s.assignmentId));
    assert.ok(has("users", s.studentId));
    assert.ok(
      db.assignments
        .find((a) => a.id === s.assignmentId)
        .studentIds.includes(s.studentId),
    );
    assert.ok(!pairs.has(`${s.assignmentId}:${s.studentId}`));
    pairs.add(`${s.assignmentId}:${s.studentId}`);
    assert.equal(s.status === "graded", s.score !== null);
  }
  for (const q of db.quizzes)
    for (const x of q.questions) {
      assert.ok(x.answer >= 0 && x.answer < x.options.length);
      assert.ok(x.explain);
    }
  for (const r of db.quizResults) {
    assert.ok(has("users", r.studentId));
    assert.ok(has("quizzes", r.quizId));
    assert.equal(r.score, (r.correct / r.total) * 10);
    assert.equal(
      r.correct,
      db.quizzes
        .find((q) => q.id === r.quizId)
        .questions.filter((q, i) => q.answer === r.answers[i]).length,
    );
  }
  for (const l of db.listeningLessons)
    for (const q of l.questions) {
      assert.ok(q.prompt.includes("_____"));
      assert.ok(l.transcript.includes(q.answer));
    }
});
test("16 HTML routes core plus extension routes have valid stylesheet and module paths", () => {
  const pages = [
    "index",
    "visitor-preview",
    "register",
    ...["dashboard", "flashcard", "listening", "quiz", "submission"].map(
      (s) => "student-" + s,
    ),
    ...[
      "dashboard",
      "vocab-manage",
      "content-build",
      "assignment",
      "grading",
    ].map((s) => "teacher-" + s),
    ...["dashboard", "user-management", "config"].map((s) => "admin-" + s),
  ];
  // Màn mở rộng ngoài 16 core, khai báo ở docs/screen-list.md.
  const extensionPages = ["content-sources"];
  assert.equal(pages.length, 16);
  for (const slug of [...pages, ...extensionPages]) {
    const path = slug === "index" ? "index.html" : `pages/${slug}.html`;
    const text = readFileSync(path, "utf8");
    assert.ok(text.includes(`data-page="${slug}"`));
    for (const match of text.matchAll(/(?:href|src)="([^"]+\.(?:css|js))"/g))
      assert.ok(
        existsSync(new URL(match[1], new URL("../" + path, import.meta.url))),
        match[1],
      );
  }
});
test("Mock API: create/update/delete, reload persistence, guard references, error recovery", async () => {
  await api.init();
  const row = await api.save("topics", { name: "Test topic", level: "B1" });
  assert.ok(row.id > 6);
  assert.ok(row.createdAt);
  await api.save("topics", { id: row.id, name: "Updated" });
  await api.init();
  assert.equal(
    (await api.list("topics")).find((r) => r.id === row.id).name,
    "Updated",
  );
  await api.remove("topics", row.id);
  assert.ok(!(await api.list("topics")).some((r) => r.id === row.id));
  await assert.rejects(
    api.remove("topics", db.topics[0].id),
    /đang được sử dụng/,
  );
  await assert.rejects(
    api.remove("quizzes", db.quizzes[0].id),
    /đang được sử dụng/,
  );
  api.simulateError();
  await assert.rejects(api.list("users"), /gián đoạn/);
  assert.equal((await api.list("users")).length, 6);
  const copy = api.snapshot();
  copy.users[0].name = "Bad";
  assert.notEqual(api.snapshot().users[0].name, "Bad");
  const setItem = localStorage.setItem;
  localStorage.setItem = () => {
    throw Error("quota");
  };
  await assert.rejects(
    api.save("topics", { name: "Quota fail" }),
    /Không lưu được/,
  );
  assert.ok(!api.snapshot().topics.some((t) => t.name === "Quota fail"));
  localStorage.setItem = setItem;
  await api.reset();
  const reset = api.snapshot();
  assert.equal(reset.topics.filter((topic) => topic.source !== "member-demo").length, db.topics.length);
  assert.equal(reset.topics.filter((topic) => topic.source === "member-demo").length, 3);
  assert.equal(reset.flashcards.filter((card) => card.source === "member-demo").length, 24);
});

test("Mock API: repeated submission and grading survive reload without changing another student's work", async () => {
  await api.init();
  const before = await api.list("submissions");
  const original = before[0];
  const key = { assignmentId: original.assignmentId, studentId: 2 };
  const matches = row => row.assignmentId === key.assignmentId && row.studentId === key.studentId;
  const sent = await api.save("submissions", { ...key, status: "submitted", text: "I study on Monday." });
  const revised = await api.save("submissions", { ...key, status: "submitted", text: "I study every Monday." });
  assert.equal(revised.id, sent.id);
  await api.save("submissions", { id: sent.id, status: "graded", score: 8, feedback: "Add an example." });
  await api.init();
  const after = await api.list("submissions");
  assert.deepEqual(after.filter(row => !matches(row)), before.filter(row => !matches(row)));
  const rows = after.filter(matches);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].text, revised.text);
  assert.equal(rows[0].score, 8);
  assert.equal(rows[0].feedback, "Add an example.");
  assert.equal(rows[0].status, "graded");
});
