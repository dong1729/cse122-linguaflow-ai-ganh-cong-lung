import test from "node:test";
import assert from "node:assert/strict";
import { readObject, remember } from "../js/services/device-memory.js";

const memory = (saved = {}) => () => ({
  getItem: (key) => saved[key] ?? null,
  setItem: (key, value) => { saved[key] = String(value); },
});
const blocked = () => { throw new DOMException("denied", "SecurityError"); };
const full = () => ({ setItem() { throw new DOMException("full", "QuotaExceededError"); } });

test("đọc lại đúng thứ đã ghi", () => {
  const store = memory();
  assert.equal(remember("a", { line: 2 }, store), true);
  assert.deepEqual(readObject("a", store), { line: 2 });
});

test("bản ghi thiếu, hỏng hoặc sai kiểu được coi như chưa có", () => {
  for (const raw of [undefined, '{"', "null", "[]", "5", '"x"'])
    assert.equal(readObject("a", memory({ a: raw })), null, String(raw));
});

test("trình duyệt chặn lưu hoặc hết chỗ thì không ném lỗi", () => {
  assert.equal(readObject("a", blocked), null);
  assert.equal(remember("a", "1", blocked), false);
  assert.equal(remember("a", "1", full), false);
});
