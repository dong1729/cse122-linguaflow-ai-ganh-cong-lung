import test from "node:test";
import assert from "node:assert/strict";
import { acceptsWork } from "../js/domain/assessment.js";

const NOW = Date.parse("2026-12-30T10:00:00Z");
const work = (over = {}) => ({ id: 1, status: "active", type: "writing", title: "Bài", studentIds: [1], teacherId: 5, dueAt: "2026-12-31T10:00:00Z", ...over });

test("chỉ bài đang mở và còn hạn mới được coi là bài cần làm", () => {
  assert.equal(acceptsWork(work(), NOW), true);
  assert.equal(acceptsWork(work({ dueAt: "2026-12-29T10:00:00Z" }), NOW), false);
  assert.equal(acceptsWork(work({ dueAt: "2026-12-29T10:00:00Z", allowLate: true }), NOW), true);
  assert.equal(acceptsWork(work({ opensAt: "2026-12-30T12:00:00Z" }), NOW), false);
  assert.equal(acceptsWork(work({ status: "archived" }), NOW), false);
});
