import test from "node:test";
import assert from "node:assert/strict";
import { compareShadowingText } from "../js/domain/shadowing-feedback.js";

test("exact words ignore capitalization and punctuation", () => {
  assert.deepEqual(compareShadowingText("Let's meet after class!", "let’s meet after class"), {
    matchedWords: 4, expectedWords: 4, missingWords: 0,
    differentWords: 0, extraWords: 0, textMatchPercent: 100,
  });
});

test("different, missing and extra words are reported separately", () => {
  const reference = "We will meet on campus";
  assert.equal(compareShadowingText(reference, "We can meet on campus").differentWords, 1);
  assert.equal(compareShadowingText(reference, "We will meet campus").missingWords, 1);
  assert.equal(compareShadowingText(reference, "We will meet on campus today").extraWords, 1);
});

test("empty input is rejected before comparison", () => {
  assert.throws(() => compareShadowingText(" ", "hello"), /Câu mẫu/);
  assert.throws(() => compareShadowingText("Hello", "  "), /Hãy gõ/);
});

test("oversized input uses existing bounded alignment", () => {
  assert.throws(() => compareShadowingText("hello", "word ".repeat(501)), /500 từ/);
});
