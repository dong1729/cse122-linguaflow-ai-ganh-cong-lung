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
