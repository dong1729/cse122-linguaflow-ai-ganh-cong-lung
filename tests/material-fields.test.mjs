import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { withDerivedFields } from "../js/domain/material-fields.js";
import { adaptCurriculum } from "../js/domain/curriculum.js";

const seed = adaptCurriculum(JSON.parse(readFileSync(new URL("../assets/data/db.json", import.meta.url), "utf8")));
const lesson = seed.listeningLessons[0];
// Biểu mẫu của giảng viên chỉ gửi lại câu hỏi với ba trường này.
const formQuestions = lesson.questions.map(({ prompt, answer }, i) => ({ id: i + 1, prompt, answer }));
const save = (transcript, questions = formQuestions) =>
  withDerivedFields("listeningLessons", { id: lesson.id, transcript, questions }, lesson);

test("lưu bài nghe không đổi gì thì giữ nguyên câu, người nói và lời giải thích", () => {
  const saved = save(lesson.transcript);
  assert.deepEqual(saved.transcript_segments, lesson.transcript_segments);
  assert.equal(saved.questions[0].explain, lesson.dictation_blanks[0].explanation_vi);
  assert.equal(saved.dictation_blanks[1].segment_id, 3);
  assert.equal(saved.duration_sec, undefined);
});

test("sửa một câu giữ mã và người nói của câu đó, tính lại mốc thời gian", () => {
  const saved = save(lesson.transcript.replace("I am free after three.", "I am free after four o'clock."));
  assert.deepEqual(saved.transcript_segments.map((s) => [s.id, s.speaker]), lesson.transcript_segments.map((s) => [s.id, s.speaker]));
  assert.equal(saved.transcript_segments[1].text, "Yes, I am free after four o'clock.");
  assert.equal(saved.transcript_segments[0].end_sec, lesson.transcript_segments[0].end_sec);
  assert.ok(saved.transcript_segments[2].start_sec > lesson.transcript_segments[2].start_sec);
});

test("thêm câu cuối và xóa câu đầu không đổi mã các câu còn lại", () => {
  const [first, ...rest] = lesson.transcript_segments;
  const saved = save(lesson.transcript.replace(first.text, "").trim() + " See you there. Bye!");
  assert.deepEqual(saved.transcript_segments.slice(0, rest.length).map((s) => s.id), rest.map((s) => s.id));
  assert.deepEqual(saved.transcript_segments.slice(rest.length).map((s) => [s.id, s.text]), [[11, "See you there."], [12, "Bye!"]]);
});

test("bài nghe mới được chia câu và có thời lượng ước tính", () => {
  const saved = withDerivedFields("listeningLessons", { transcript: "Hello there. How are you?", questions: [{ id: 1, prompt: "Hello _____.", answer: "there" }] });
  assert.deepEqual(saved.sentences, ["Hello there.", "How are you?"]);
  assert.equal(saved.duration_sec, 2);
  assert.equal(saved.dictation_blanks[0].hint, "t");
});
