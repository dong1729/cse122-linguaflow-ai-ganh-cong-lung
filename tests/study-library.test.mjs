import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  buildReadingLibrary,
  relatedCards,
  passageText,
} from "../js/domain/reading-library.js";
import { buildGrammarTopics } from "../js/domain/grammar-library.js";

const db = JSON.parse(
  readFileSync(new URL("../assets/data/db.json", import.meta.url)),
);

test("Reading library covers A2–C1 and reuses active sources", () => {
  const passages = buildReadingLibrary(db);
  assert.deepEqual(
    passages.map((passage) => passage.level),
    ["A2", "B1", "B2", "C1"],
  );
  assert.ok(passages.every((passage) => passage.paragraphs.length > 0));
  assert.ok(passages.every((passage) => passage.wordCount > 20));
  assert.ok(passages.every((passage) => passage.minutes >= 1));
  assert.equal(passages.find((p) => p.level === "B2").questions.length, 5);
});

test("Reading questions are complete four-option questions", () => {
  for (const passage of buildReadingLibrary(db)) {
    assert.ok(passage.questions.length >= 2, passage.title);
    for (const question of passage.questions) {
      assert.equal(question.options.length, 4, question.question);
      assert.ok(Number.isInteger(question.answer));
      assert.ok(question.answer >= 0 && question.answer < 4);
      assert.ok(question.explain_correct.trim(), question.question);
      assert.ok(question.question.trim());
    }
  }
});

test("Reading related cards come from the passage and keep IPA", () => {
  const passages = buildReadingLibrary(db);
  const first = passages[0];
  const cards = relatedCards(db, first);
  assert.ok(cards.length > 0);
  assert.ok(
    cards.every((card) =>
      passageText(first).toLowerCase().includes(card.word.toLowerCase()),
    ),
  );
  assert.ok(cards.every((card) => /^\/.+\/$/.test(card.phonetic)));
});

test("Grammar topics resolve real quiz questions with unique ids", () => {
  const topics = buildGrammarTopics(db);
  assert.equal(topics.length, 4);
  assert.deepEqual(
    topics.map((topic) => topic.level),
    ["A2", "A2", "B1", "B2"],
  );
  const questionIds = topics.flatMap((topic) =>
    topic.questions.map((question) => question.id),
  );
  assert.equal(new Set(questionIds).size, questionIds.length);
  for (const topic of topics) {
    assert.equal(topic.questions.length, 2, topic.title);
    assert.ok(topic.rules.length >= 2);
    assert.ok(topic.examples.length >= 1);
    for (const question of topic.questions) {
      assert.equal(question.options.length, 4);
      assert.ok(question.answer >= 0 && question.answer < 4);
      assert.ok(question.explain_correct.trim());
    }
  }
});

test("Grammar builder ignores a missing quiz reference instead of inventing content", () => {
  const withoutQuizzes = buildGrammarTopics({ ...db, quizzes: [] });
  assert.deepEqual(withoutQuizzes, []);
});
