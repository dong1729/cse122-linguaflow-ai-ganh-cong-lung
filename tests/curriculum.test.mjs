import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  adaptCurriculum,
  anchorDemoDates,
  mergeCatalog,
  CURRICULUM_VERSION,
} from "../js/domain/curriculum.js";
import { makePlan, studentOverview } from "../js/domain/analytics.js";
import { lookupWord, draftVocabulary } from "../js/domain/ai-mock.js";
import { lookupDictionary } from "../js/dictionary-api.js";
const raw = JSON.parse(
  readFileSync(new URL("../assets/data/db.json", import.meta.url)),
);
const runtime = adaptCurriculum(raw);
const legacy = JSON.parse(
  readFileSync(
    new URL("../assets/data/db.before-curriculum.json", import.meta.url),
  ),
);
const seed = JSON.parse(
  readFileSync(
    new URL("../assets/data/localstorage.seed.json", import.meta.url),
  ),
);
test("Complete JSON catalog is identical in both destinations and covers A2–C1", () => {
  assert.deepEqual(
    raw,
    JSON.parse(readFileSync(new URL("../db.json", import.meta.url))),
  );
  assert.equal(raw.curriculumVersion, CURRICULUM_VERSION);
  assert.ok(raw.topics.length >= 5);
  assert.ok(raw.vocabSets.length >= 5);
  assert.ok(raw.flashcards.length >= 20);
  assert.ok(raw.listeningLessons.length >= 3);
  assert.ok(raw.quizzes.length >= 3);
  assert.deepEqual(
    new Set(raw.vocabSets.map((s) => s.level)),
    new Set(["A2", "B1", "B2", "C1"]),
  );
  assert.ok(!JSON.stringify(raw).includes("..."));
  assert.ok(!JSON.stringify(raw).includes("…"));
});
test("All cards contain bilingual context, IPA, mistake notes and valid SRS defaults", () => {
  for (const c of raw.flashcards) {
    for (const key of [
      "word",
      "meaning_vi",
      "example_en",
      "example_vi",
      "common_mistake",
    ])
      assert.ok(c[key]?.trim(), `${c.id}/${key}`);
    assert.ok(/^\/.+\/$/.test(c.phonetic));
    assert.ok(["noun", "verb", "adj", "adv", "phrase"].includes(c.type));
    assert.ok(
      c.context_examples.some(
        (e) => e.context === "study" && e.example_en && e.example_vi,
      ),
    );
    assert.ok(
      c.context_examples.some(
        (e) => e.context === "work" && e.example_en && e.example_vi,
      ),
    );
    assert.ok(Array.isArray(c.synonyms));
    assert.ok(Array.isArray(c.antonyms));
    if (!c.antonyms.length) assert.ok(c.antonym_note);
    assert.equal(c.status, "new");
    assert.equal(c.easeFactor, 2.5);
    assert.equal(c.intervalDays, 0);
    assert.equal(c.repetitions, 0);
    assert.equal(c.nextReviewDate, null);
  }
});
test("Four-option quizzes have one key, three specific wrong explanations and balanced answers", () => {
  let count = 0;
  const answerCounts = [0, 0, 0, 0];
  for (const quiz of raw.quizzes)
    for (const q of quiz.questions) {
      count++;
      assert.equal(q.options.length, 4);
      assert.equal(new Set(q.options).size, 4);
      assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer <= 3);
      assert.ok(["vocabulary", "grammar", "listening"].includes(q.skill_tag));
      assert.ok(q.explain_correct);
      assert.equal(q.explain_wrong.length, 4);
      assert.equal(q.explain_wrong[q.answer], null);
      for (let i = 0; i < 4; i++)
        if (i !== q.answer) assert.ok(q.explain_wrong[i]?.length > 15);
      answerCounts[q.answer]++;
    }
  assert.equal(count, 20);
  assert.ok(answerCounts.every((n) => n > 0));
});
test("Listening blanks reconstruct exact segments; estimated timing is ordered and covers script", () => {
  for (const lesson of raw.listeningLessons) {
    assert.equal(
      lesson.script_text,
      lesson.transcript_segments.map((s) => s.text).join(" "),
    );
    assert.ok(lesson.duration_sec > 20);
    assert.ok(lesson.duration_is_estimate);
    let end = 0;
    for (const segment of lesson.transcript_segments) {
      assert.ok(segment.start_sec >= end - 0.01);
      assert.ok(segment.end_sec > segment.start_sec);
      end = segment.end_sec;
    }
    assert.ok(Math.abs(end - lesson.duration_sec) <= 0.5);
    for (const blank of lesson.dictation_blanks) {
      const segment = lesson.transcript_segments.find(
        (s) => s.id === blank.segment_id,
      );
      assert.ok(segment);
      assert.equal(blank.prompt.replace("_____", blank.answer), segment.text);
      assert.equal(blank.hint, blank.answer[0]);
      assert.ok(blank.explanation_vi);
    }
  }
});
test("All relationships, set counts and sample scores match the canonical source", () => {
  for (const set of raw.vocabSets) {
    assert.ok(raw.topics.some((t) => t.id === set.topicId));
    assert.equal(
      set.cardCount,
      raw.flashcards.filter((c) => c.setId === set.id).length,
    );
  }
  for (const lesson of raw.listeningLessons)
    assert.ok(raw.topics.some((t) => t.id === lesson.topicId));
  for (const quiz of raw.quizzes)
    if (quiz.listeningLessonId)
      assert.ok(
        raw.listeningLessons.some((l) => l.id === quiz.listeningLessonId),
      );
  for (const a of raw.assignments)
    if (a.resourceId)
      assert.ok(raw[a.resourceType].some((x) => x.id === a.resourceId));
  for (const r of raw.quizResults) {
    const q = raw.quizzes.find((q) => q.id === r.quizId);
    assert.ok(q);
    const correct = q.questions.filter(
      (question, i) => question.answer === r.answers[i],
    ).length;
    assert.equal(r.correct, correct);
    assert.equal(
      r.score,
      Math.round((correct / q.questions.length) * 100) / 10,
    );
    assert.deepEqual(
      r.wrongQuestions.map((q) => q.id),
      q.questions.filter((q, i) => q.answer !== r.answers[i]).map((q) => q.id),
    );
  }
  for (const r of raw.cardReviews) {
    assert.ok(raw.users.some((u) => u.id === r.studentId));
    assert.ok(raw.flashcards.some((c) => c.id === r.cardId));
    assert.ok(
      Math.abs(
        Date.parse(r.nextReviewDate) -
          Date.parse(r.reviewedAt) -
          r.intervalDays * 86400000,
      ) < 1000,
    );
  }
});
test("Adapter preserves rich content, separates publication/SRS and matches LocalStorage snapshot", () => {
  assert.deepEqual(seed.data, runtime);
  assert.equal(seed.storageKey, "linguaflow.db.v1");
  assert.deepEqual(adaptCurriculum(runtime), runtime);
  assert.ok(
    runtime.flashcards.every(
      (c) =>
        c.status === "active" &&
        c.learningStatus === "new" &&
        c.meaning === c.meaning_vi &&
        c.example === c.example_en,
    ),
  );
  for (const r of runtime.cardReviews) {
    assert.ok(["remembered", "review"].includes(r.status));
    assert.equal(r.ease, r.easeFactor);
    assert.equal(r.nextReviewAt, r.nextReviewDate);
  }
  for (const quiz of runtime.quizzes)
    for (const q of quiz.questions) {
      assert.ok(q.explain);
      assert.equal(q.optionExplanations.length, 4);
    }
  assert.equal(raw.flashcards[0].status, "new");
});
test("Dashboard, seeded plan and live AI-3 have meaningful data on first load", () => {
  const stats = studentOverview(
    runtime,
    1,
    new Date("2026-12-02T12:00:00+07:00"),
  );
  assert.ok(stats.minutes > 0);
  assert.ok(stats.average > 0);
  assert.ok(stats.learned > 0);
  assert.equal(stats.streak, 6);
  assert.ok(stats.weeks.some((w) => w.value > 0));
  const plan = makePlan(runtime, 1);
  assert.equal(plan.empty, false);
  assert.ok(plan.cardIds.length);
  assert.ok(plan.questions.length);
  assert.equal(
    plan.steps.reduce((sum, s) => sum + s.minutes, 0),
    10,
  );
  const seeded = runtime.reviewPlans[0];
  assert.equal(
    seeded.steps.reduce((sum, s) => sum + s.minutes, 0),
    10,
  );
  assert.ok(seeded.questions.every((q) => q.options.length === 4 && q.explain));
});
test("Catalog upgrade retains old edits and scores, is idempotent, detects ID conflicts", () => {
  const existing = structuredClone(legacy);
  existing.users[0].name = "Giữ tên đã sửa";
  existing.flashcards[0].meaning = "Giữ nghĩa riêng";
  const merged = mergeCatalog(existing, raw);
  assert.equal(merged.users[0].name, "Giữ tên đã sửa");
  assert.equal(merged.flashcards[0].meaning, "Giữ nghĩa riêng");
  assert.equal(merged.quizResults.length, existing.quizResults.length);
  assert.equal(merged.cardReviews.length, existing.cardReviews.length);
  assert.equal(merged.flashcards.length, existing.flashcards.length + 24);
  assert.deepEqual(mergeCatalog(merged, raw), merged);
  const conflict = structuredClone(existing);
  conflict.topics.push({ ...raw.topics[0], curriculumId: "unrelated" });
  assert.throws(() => mergeCatalog(conflict, raw), /Trùng ID/);
});
test("Demo dates anchor to first-use day without modifying editorial content or original JSON", () => {
  const anchored = anchorDemoDates(raw, "2030-01-15");
  assert.equal(anchored.metadata.demoAnchoredDate, "2030-01-15");
  assert.ok(
    anchored.progressLogs.some(
      (l) => l.studentId === 1 && l.date === "2030-01-15",
    ),
  );
  assert.equal(anchored.flashcards[0].createdAt, raw.flashcards[0].createdAt);
  assert.equal(raw.metadata.demoAnchoredDate, undefined);
  assert.equal(
    studentOverview(
      adaptCurriculum(anchored),
      1,
      new Date("2030-01-15T12:00:00+07:00"),
    ).streak,
    6,
  );
});
test("AI-1 uses authored curriculum contexts, real meanings and mistake notes for phrases too", () => {
  const card = runtime.flashcards.find((c) => c.word === "on time");
  const curly = { flashcards: [{ word: "o'clock", context_examples: {}, meaning: "giờ", synonyms: [], antonyms: [] }] };
  assert.equal(lookupWord("O’clock", curly).meaning, "giờ");
  const entry = lookupWord("on time", runtime);
  assert.equal(entry.known, true);
  assert.equal(entry.meaning, card.meaning_vi);
  const generated = draftVocabulary("on time", "A2", "work", runtime);
  assert.equal(
    generated.example,
    card.context_examples.find((c) => c.context === "work").example_en,
  );
  assert.equal(generated.confusion, card.common_mistake);
});
test("Dictionary helper validates input, URL, English definitions, 404, errors and timeout", async () => {
  let requested = "";
  const result = await lookupDictionary(" Collaborate ", {
    fetchImpl: async (url) => {
      requested = url;
      return {
        ok: true,
        status: 200,
        json: async () => [
          {
            word: "collaborate",
            phonetic: "/kəˈlæbəreɪt/",
            meanings: [
              {
                partOfSpeech: "verb",
                definitions: [
                  { definition: "work together", example: "We collaborate." },
                ],
              },
            ],
          },
        ],
      };
    },
  });
  assert.equal(
    requested,
    "https://api.dictionaryapi.dev/api/v2/entries/en/collaborate",
  );
  assert.equal(
    result.meanings[0].definitions[0].definition_en,
    "work together",
  );
  assert.ok(!("meaning_vi" in result));
  await assert.rejects(lookupDictionary("../bad"), /hợp lệ/);
  await assert.rejects(
    lookupDictionary("unknown", {
      fetchImpl: async () => ({ ok: false, status: 404 }),
    }),
    /Không tìm thấy/,
  );
  await assert.rejects(
    lookupDictionary("word", {
      fetchImpl: async () => ({ ok: false, status: 429 }),
    }),
    /429/,
  );
  await assert.rejects(
    lookupDictionary("word", {
      timeoutMs: 5,
      fetchImpl: (_u, { signal }) =>
        new Promise((_r, reject) =>
          signal.addEventListener("abort", () =>
            reject(Object.assign(new Error("aborted"), { name: "AbortError" })),
          ),
        ),
    }),
    /thời gian chờ/,
  );
});
