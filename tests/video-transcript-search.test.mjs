import test from "node:test";
import assert from "node:assert/strict";
import { findTranscriptCues } from "../js/learning/video-transcript-search.js";

const cues = [
  { text: "I study in the library.", translation: "Tôi học trong thư viện." },
  { text: "We prepare for an interview.", translation: "Chúng tôi chuẩn bị phỏng vấn." },
  { text: "The library is open today.", translation: "Thư viện mở cửa hôm nay." },
];

test("Transcript search finds English and Vietnamese matches without changing cue indexes", () => {
  assert.deepEqual(findTranscriptCues(cues, " LIBRARY "), [0, 2]);
  assert.deepEqual(findTranscriptCues(cues, "phỏng vấn"), [1]);
  assert.deepEqual(findTranscriptCues(cues, ""), []);
  assert.deepEqual(findTranscriptCues(cues, "không có"), []);
});
