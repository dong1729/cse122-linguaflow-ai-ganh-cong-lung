import test from "node:test";
import assert from "node:assert/strict";
import { parseSubtitles } from "../js/domain/subtitles.js";
test("SRT/VTT import handles BOM, CRLF, multiline and rejects invalid timeline atomically", () => {
  const cues = parseSubtitles("\uFEFF1\r\n00:00:00,000 --> 00:00:02,000\r\nHello\r\nworld\r\n\r\n2\r\n00:00:03,000 --> 00:00:04,000\r\nBye", 5);
  assert.equal(cues[0].text, "Hello world");
  assert.notEqual(cues[0].id, cues[1].id);
  assert.equal(parseSubtitles("WEBVTT\n\n00:00.000 --> 00:02.000\nHello", 5).length, 1);
  assert.throws(() => parseSubtitles("1\n00:00:00,000 --> 00:00:08,000\nToo long", 5), /Dòng/);
  assert.throws(() => parseSubtitles("1\n00:00:65,000 --> 00:01:09,000\nBad", 90), /60/);
});

import {readCaptions,buildLesson} from "../js/domain/studio.js";
test("timestamped transcript accepts separate lines, preserves explicit duration and rejects broken order",()=>{
  const text="0:00\nWelcome to campus.\n0:04 Let's explore the library.\n00:00:09\nOur tour is over.";
  const rows=readCaptions(text,12);
  assert.deepEqual(rows.map(r=>[r.start,r.end]),[[0,4],[4,9],[9,12]]);
  assert.equal(buildLesson(rows,12).segments.length,3);
  assert.equal(readCaptions(text,0).at(-1).end,13);
  for(const raw of ["0:04 Hi\n0:03 Bye","0:01\n0:05 Hi","0:61 Hi","0:03 Hello\n0:09 Goodbye"])
    assert.throws(()=>readCaptions(raw,8));
});

test("phụ đề đổi ký tự mã hóa về chữ thường", () => {
  const [cue] = parseSubtitles("1\n00:00:01,000 --> 00:00:02,000\nSalt &amp; pepper, it&#39;s <i>good</i>.", 10);
  assert.equal(cue.text, "Salt & pepper, it's good.");
});
