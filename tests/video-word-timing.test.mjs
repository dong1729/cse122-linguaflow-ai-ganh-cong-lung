import test from "node:test";
import assert from "node:assert/strict";
import { approximateWordIndex, transcriptWords } from "../js/domain/video-word-timing.js";

test("Approximate highlight follows the sentence time window and preserves contractions", () => {
  const cue = { start: 10, end: 14, text: "We're ready now." };
  assert.deepEqual(transcriptWords(cue.text), ["We're", "ready", "now"]);
  assert.equal(approximateWordIndex(cue, 9.9), -1);
  assert.equal(approximateWordIndex(cue, 10), 0);
  assert.equal(approximateWordIndex(cue, 12), 1);
  assert.equal(approximateWordIndex(cue, 13.9), 2);
  assert.equal(approximateWordIndex(cue, 14), -1);
  assert.equal(approximateWordIndex({ ...cue, text: "" }, 11), -1);
});
