import test from "node:test";
import assert from "node:assert/strict";
import { fillExplanations, writtenExplanations } from "../js/domain/quiz-explanations.js";

test("đổi đáp án thì lời giải tự sinh tính lại, lời giảng viên viết giữ nguyên", () => {
  const base = { options: ["drinks", "drink", "drinking"], answer: 0, explain: "Ngôi thứ ba số ít." };
  const saved = fillExplanations(base, ["", " ", "Thiếu trợ động từ is."]);
  assert.deepEqual(saved, ["Đúng: Ngôi thứ ba số ít.", "Sai: “drink” không phù hợp. Ngôi thứ ba số ít.", "Thiếu trợ động từ is."]);
  const written = writtenExplanations({ ...base, optionExplanations: saved });
  assert.deepEqual(written, ["", "", "Thiếu trợ động từ is."]);
  const next = fillExplanations({ ...base, answer: 1 }, written);
  assert.match(next[0], /^Sai: “drinks”/);
  assert.match(next[1], /^Đúng:/);
  assert.equal(next[2], "Thiếu trợ động từ is.");
});

test("câu mới chưa có dữ liệu không gây lỗi", () => assert.deepEqual(writtenExplanations({}), []));
