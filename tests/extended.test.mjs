import { adaptCurriculum } from "../js/domain/curriculum.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { schedule, reviewQueue } from "../js/domain/srs.js";
import {
  analyzeDraft,
  compareDictation,
  gradeQuiz,
  isLate,
  keywordsFrom,
  studyMinutes,
  cueMinutes,
} from "../js/domain/assessment.js";
import { makePlan, classOverview, skillsFor } from "../js/domain/analytics.js";
import {
  draftVocabulary,
  draftFromTranscript,
  preliminaryGrade,
  simulateAI,
} from "../js/domain/ai-mock.js";
import { api, migrate } from "../js/api.js";
const db = adaptCurriculum(
  JSON.parse(readFileSync(new URL("../assets/data/db.json", import.meta.url))),
);
const now = new Date("2026-12-02T03:00:00Z");
test("SRS: four ratings, monotonic intervals, due dates and learner isolation", () => {
  const old = { intervalDays: 4, ease: 2.5, repetitions: 2 };
  const results = ["again", "hard", "good", "easy"].map((r) =>
    schedule(old, r, now),
  );
  assert.deepEqual(
    results.map((r) => r.intervalDays),
    [10 / 1440, 4.8, 10, 13],
  );
  assert.equal(results[0].nextReviewAt, "2026-12-02T03:10:00.000Z");
  assert.equal(results[0].status, "review");
  assert.equal(results[2].status, "remembered");
  assert.equal(results[2].repetitions, 3);
  assert.throws(() => schedule(old, "bad"));
  const cards = [{ id: 1 }, { id: 2 }, { id: 3 }],
    reviews = [
      { studentId: 1, cardId: 2, status: "review", nextReviewAt: "2026-12-01" },
      {
        studentId: 1,
        cardId: 1,
        status: "remembered",
        nextReviewAt: "2026-12-20",
      },
      { studentId: 2, cardId: 3, status: "review" },
    ];
  assert.deepEqual(
    reviewQueue(cards, reviews, 1, now, true).map((c) => c.id),
    [2, 3],
  );
  assert.deepEqual(
    reviewQueue(cards, reviews, 1, now, false).map((c) => c.id),
    [2, 3, 1],
  );
});
test("Dictation aligns missing/extra words, tolerates punctuation and case", () => {
  assert.deepEqual(compareDictation("We read books.", "we READ books!"), {
    correct: 3,
    wrong: 0,
    missing: 0,
    extra: 0,
    total: 3,
    accuracy: 100,
  });
  const missing = compareDictation(
    "The library closes at eight.",
    "The library at eight",
  );
  assert.equal(missing.correct, 4);
  assert.equal(missing.missing, 1);
  const extra = compareDictation("We study English", "We really study English");
  assert.equal(extra.correct, 3);
  assert.equal(extra.extra, 1);
  assert.equal(compareDictation("A nice day", "A bad day").wrong, 1);
});
test("Draft checks exact keyword boundaries and sample errors; does not grade empty audio", () => {
  const a = analyzeDraft(
    "I am agree. She go to the library every day.",
    ["agree", "library", "train"],
    80,
  );
  assert.equal(a.found.length, 2);
  assert.equal(a.errors.length, 2);
  assert.ok(a.missing.includes("train"));
  assert.ok(!analyzeDraft("training", ["train"]).found.length);
  assert.deepEqual(keywordsFrom("team, TEAM;learn\nwork"), [
    "team",
    "learn",
    "work",
  ]);
  assert.throws(() => preliminaryGrade("", { keywords: [] }));
});
test("Quiz validates incomplete answers and stores independent wrong-question snapshots", () => {
  const q = db.quizzes[0];
  assert.throws(() => gradeQuiz(q, [null, 1]));
  const answers = q.questions.map((question) => question.answer);
  const invalid = [...answers];
  invalid[0] = 4;
  assert.throws(() => gradeQuiz(q, invalid));
  answers[0] = (answers[0] + 1) % 4;
  const r = gradeQuiz(q, answers);
  assert.equal(r.score, 8);
  assert.equal(r.wrongQuestions.length, 1);
  r.wrongQuestions[0].question = "changed";
  assert.notEqual(q.questions[0].question, "changed");
});
test("Teacher analytics uses assignment denominator, late submission and unknown skill", () => {
  const a = classOverview(db, 5, now);
  assert.equal(a.total, 24);
  assert.equal(a.completed, 6);
  assert.equal(a.completion, 25);
  assert.ok(a.rows.find((r) => r.student.id === 1).late > 0);
  assert.ok(isLate(db.submissions[0], db.assignments[0]));
  assert.equal(
    skillsFor(db, 999).every((s) => s.score === null),
    true,
  );
  assert.equal(classOverview(db, 999, now).total, 0);
});
test("AI-1 unknown entries do not invent IPA; transcript questions use source text", async () => {
  const unknown = draftVocabulary("xyzword", "B2", "work", db);
  assert.equal(unknown.known, false);
  assert.equal(unknown.phonetic, "");
  assert.throws(() => draftVocabulary("1", "A2", "study", db));
  const r = draftFromTranscript(
    "The library closes at eight in the evening.",
    "listeningLessons",
  );
  assert.ok(r.questions.length);
  assert.ok(r.questions[0].prompt.includes("_____"));
  assert.ok(r.transcript.includes(r.questions[0].answer));
  assert.throws(() => draftFromTranscript("Hi", "quizzes"));
  await assert.rejects(
    simulateAI(() => true, { fail: true }),
    /tạm lỗi/,
  );
});
test("AI-3 has empty state, combines review cards and quiz errors into ten minutes", () => {
  assert.ok(makePlan(db, 999).empty);
  const copy = structuredClone(db);
  copy.cardReviews = [
    { studentId: 1, cardId: db.flashcards[0].id, status: "review" },
  ];
  const p = makePlan(copy, 1);
  assert.ok(!p.empty);
  assert.deepEqual(p.cardIds, [db.flashcards[0].id]);
  assert.equal(
    p.steps.reduce((s, x) => s + x.minutes, 0),
    10,
  );
  assert.ok(p.questions.length > 0);
});
test("Migration preserves legacy edits; atomic transaction survives failure and upserts natural keys", async () => {
  const legacy = structuredClone(db);
  delete legacy.reviewPlans;
  delete legacy.drafts;
  legacy.users[0].name = "Kept";
  const m = migrate(legacy);
  assert.equal(m.users[0].name, "Kept");
  assert.deepEqual(m.drafts, []);
  const storage = new Map();
  globalThis.localStorage = {
    getItem: (k) => storage.get(k) || null,
    setItem: (k, v) => storage.set(k, v),
    removeItem: (k) => storage.delete(k),
  };
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => structuredClone(legacy),
  });
  await api.init();
  await api.save("cardReviews", { studentId: 1, cardId: 1, status: "review" });
  await api.save("cardReviews", {
    studentId: 1,
    cardId: 1,
    status: "remembered",
  });
  assert.equal(
    api
      .snapshot()
      .cardReviews.filter((r) => r.studentId === 1 && r.cardId === 1).length,
    1,
  );
  const before = api.snapshot();
  await assert.rejects(
    api.transaction((current, put) => {
      put("topics", { name: "Must not save" });
      throw Error("fail");
    }),
  );
  assert.equal(api.snapshot().topics.length, before.topics.length);
  // Mô phỏng tab khác đã tạo chủ đề trước khi tab hiện tại lưu.
  const outside = JSON.parse(storage.get("linguaflow.db.v1"));
  outside.topics.push({ ...outside.topics[0], id: 77, name: "Other tab" });
  storage.set("linguaflow.db.v1", JSON.stringify(outside));
  await api.save("topics", { name: "Our tab", level: "B1" });
  assert.ok(api.snapshot().topics.some((r) => r.name === "Other tab"));
  assert.ok(api.snapshot().topics.some((r) => r.name === "Our tab"));
  await api.transaction((current, put) => {
    const sub = current.submissions[1];
    put("submissions", {
      ...sub,
      score: 8,
      feedback: "Reviewed by teacher",
      status: "graded",
    });
  });
  await api.init();
  assert.equal(api.snapshot().submissions[1].score, 8);
});

test("Audio fallback WAV assets contain PCM samples, not header-only files", () => {
  for (const name of [
    "routine",
    "deadline",
    "destination",
    "collaborate",
    "sustainable",
    "hypothesis",
    "curious",
    "habit",
  ]) {
    const wav = readFileSync(
      new URL(`../assets/audio/word-${name}.wav`, import.meta.url),
    );
    assert.equal(wav.toString("ascii", 0, 4), "RIFF");
    assert.equal(wav.toString("ascii", 8, 12), "WAVE");
    let offset = 12,
      dataBytes = 0;
    while (offset + 8 <= wav.length) {
      const chunk = wav.toString("ascii", offset, offset + 4),
        size = wav.readUInt32LE(offset + 4);
      if (chunk === "data") {
        dataBytes = size;
        break;
      }
      offset += 8 + size + (size % 2);
    }
    assert.ok(dataBytes > 2000, `${name} must contain audible samples`);
  }
});

test("Phút học: ít nhất 1, không vượt giới hạn của bài và không ra NaN", () => {
  const start = 1_000_000;
  assert.equal(studyMinutes(start, 30, start + 5_000), 1);
  assert.equal(studyMinutes(start, 30, start + 12 * 60_000), 12);
  assert.equal(studyMinutes(start, 30, start + 2 * 86_400_000), 30);
  assert.equal(studyMinutes(undefined, 30), 1);
});

test("Phút chép chính tả tính theo giây của từng câu, bỏ thời gian để trang mở", () => {
  const start = 1_000_000;
  assert.equal(cueMinutes(start, start + 15_000), 0.25);
  assert.equal(cueMinutes(start, start + 3_600_000), 5);
  assert.equal(cueMinutes(undefined), 0);
});
