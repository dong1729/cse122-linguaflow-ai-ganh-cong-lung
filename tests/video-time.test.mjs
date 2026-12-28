import test from "node:test";
import assert from "node:assert/strict";
import { formatVideoDuration } from "../js/domain/video-time.js";

test("Video catalog formats short and long durations", () => {
  for (const [seconds, expected] of [
    [0, "0:00"], [59, "0:59"], [60, "1:00"], [125, "2:05"],
    [3600, "1:00:00"], [3661, "1:01:01"], [125.9, "2:05"],
  ]) {
    assert.equal(formatVideoDuration(seconds), expected);
  }
});

test("Video catalog handles invalid durations", () => {
  for (const seconds of [-5, NaN, Infinity, -Infinity, null, undefined, "125"]) {
    assert.equal(formatVideoDuration(seconds), "0:00");
  }
});
