import test from "node:test";
import assert from "node:assert/strict";
import { splitSentences } from "../js/domain/sentences.js";
import { draftFromTranscript } from "../js/domain/ai-mock.js";

test("chia câu không cắt giữa danh xưng, giờ và số thập phân", () => {
  assert.deepEqual(
    splitSentences("Dr. Smith arrives at 9.30 a.m. on Monday.  He will meet the team.\n\nPlease bring your notes!"),
    ["Dr. Smith arrives at 9.30 a.m. on Monday.", "He will meet the team.", "Please bring your notes!"],
  );
  assert.deepEqual(splitSentences("It ends at 5 p.m. We go home. Mr. J. Lee paid $3.50, e.g. in cash."), [
    "It ends at 5 p.m.", "We go home.", "Mr. J. Lee paid $3.50, e.g. in cash.",
  ]);
});

test("chia câu bình thường và chuỗi rỗng", () => {
  assert.deepEqual(splitSentences('He said "Go home." Then he left. No. I will not. Really?! yes'), [
    'He said "Go home."', "Then he left.", "No.", "I will not.", "Really?!", "yes",
  ]);
  assert.deepEqual(splitSentences("no dots here"), ["no dots here"]);
  assert.deepEqual(splitSentences(""), []);
});

test("câu hỏi gợi ý từ transcript giữ nguyên câu có giờ và danh xưng", () => {
  const { questions } = draftFromTranscript("Dr. Smith arrives at 9.30 a.m. on Monday morning.", "listeningLessons");
  assert.equal(questions[0].prompt, "Dr. Smith arrives at 9.30 a.m. on Monday _____.");
});
