import { test } from "node:test";
import assert from "node:assert/strict";
import { buildCatalog, filterCatalog, countBySkill, readFilters, normalize } from "../js/domain/lesson-catalog.js";

const db = {
  topics: [{ id: 1, name: "Academic & Campus Life", description: "Bài tập nhóm" }],
  vocabSets: [
    { id: 10, title: "Campus words", level: "B1", topicId: 1, status: "active", cardCount: 4 },
    { id: 11, title: "Hidden draft", level: "B1", topicId: 1, status: "draft" },
  ],
  flashcards: [],
  listeningLessons: [{ id: 20, title: "Library plan", level: "A2", status: "active", duration_sec: 125 }],
  quizzes: [{ id: 30, title: "Tư duy phản biện", level: "C1", status: "published", questions: [{}, {}] }],
};

test("danh mục khách chỉ gồm bài đã công bố, kèm thông tin hiển thị", () => {
  const items = buildCatalog(db);
  assert.deepEqual(items.map((i) => i.key), ["flashcards-10", "dictation-20", "quiz-30"]);
  assert.equal(items[0].topic, "Academic & Campus Life");
  assert.equal(items[0].meta, "4 thẻ từ");
  assert.equal(items[1].meta, "~2 phút nghe");
  assert.equal(items[2].meta, "2 câu hỏi");
});

test("lọc theo kỹ năng, trình độ và từ khóa không dấu", () => {
  const items = buildCatalog(db);
  assert.equal(filterCatalog(items, { skill: "dictation" }).length, 1);
  assert.equal(filterCatalog(items, { level: "B1" }).length, 1);
  assert.equal(filterCatalog(items, { query: "tu duy" })[0].key, "quiz-30");
  assert.equal(filterCatalog(items, { query: "campus" }).length, 1);
  assert.equal(filterCatalog(items, { skill: "quiz", level: "A2" }).length, 0);
  assert.deepEqual(countBySkill(items), { all: 3, flashcards: 1, dictation: 1, quiz: 1 });
  assert.equal(normalize("Đọc HIỂU"), "doc hieu");
});

test("bộ lọc từ URL bỏ giá trị lạ", () => {
  assert.deepEqual(readFilters("?skill=quiz&level=B2&q=x"), { skill: "quiz", level: "B2", query: "x" });
  assert.deepEqual(readFilters("?skill=<script>&level=Z9"), { skill: "all", level: "all", query: "" });
  assert.equal(buildCatalog(undefined).length, 0);
});
