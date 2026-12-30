import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { sharedStore } from "../backend/shared.js";

test("sinh viên nhận nội dung mới sau khi giảng viên sửa học liệu trên máy chủ", async () => {
  const dir = await mkdtemp(join(tmpdir(), "lf-material-"));
  const store = sharedStore(dir);
  try {
    const account = (name, role) =>
      store.create({ name, email: `${role}@example.test`, password: randomBytes(12).toString("hex") }, role);
    const teacher = await account("Teacher", "teacher"), learner = await account("Learner", "student"), c = store.courses;
    const save = (entity, values) => c.write(teacher, [{ entity, values }]);
    const seen = (table, test) => c.snapshot(learner)[table].find(test);

    save("listeningLessons", { title: "Library", level: "A2", status: "active", transcript: "We meet at two. Bring a book.", questions: [{ id: 1, prompt: "We meet at _____", answer: "two" }] });
    const lesson = seen("listeningLessons", (r) => r.title === "Library");
    assert.deepEqual(lesson.transcript_segments.map((s) => s.text), ["We meet at two.", "Bring a book."]);
    save("listeningLessons", { id: lesson.id, transcript: "We meet at four.", questions: [{ id: 1, prompt: "We meet at _____", answer: "four" }] });
    const edited = seen("listeningLessons", (r) => r.id === lesson.id);
    assert.deepEqual(edited.transcript_segments.map((s) => s.text), ["We meet at four."]);
    assert.equal(edited.dictation_blanks[0].answer, "four");

    save("vocabSets", { title: "Campus", level: "A2" });
    const set = seen("vocabSets", (r) => r.title === "Campus");
    save("flashcards", { setId: set.id, word: "campus", meaning: "khu", example: "Old." });
    const card = seen("flashcards", (r) => r.word === "campus");
    save("flashcards", { id: card.id, setId: set.id, meaning: "khuôn viên", example: "New.", status: "archived" });
    const next = seen("flashcards", (r) => r.id === card.id);
    assert.deepEqual([next.meaning_vi, next.example_en, next.publicationStatus], ["khuôn viên", "New.", "archived"]);

    assert.throws(() => save("quizzes", { title: "Lỗi", questions: [{ question: "?" }] }), { status: 400 });
  } finally {
    store.close();
    await rm(dir, { recursive: true, force: true });
  }
});
