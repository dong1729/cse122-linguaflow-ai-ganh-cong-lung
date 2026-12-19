import { test } from "node:test";
import assert from "node:assert/strict";
import { getHomeLessons, getHomeStats } from "../js/modules/public-home.js";
import { suggestedLevel } from "../js/modules/home-explorer.js";
import { publicCards } from "../js/modules/home-tryout.js";

test("trang khách chỉ giới thiệu học liệu đã công bố ở đúng cấp độ", () => {
  const db = {
    vocabSets: [
      { title: "Private draft", level: "A2", status: "draft" },
      { title: "Campus words", level: "A2", status: "active" },
    ],
    listeningLessons: [{ title: "B1 only", level: "B1", status: "active" }],
    quizzes: [{ title: "Quick quiz", level: "A2", status: "published" }],
  };
  assert.deepEqual(
    getHomeLessons(db, "A2").map(([, lesson]) => lesson?.title),
    ["Campus words", undefined, "Quick quiz"],
  );
  assert.ok(getHomeLessons(db, "C1").every(([, lesson]) => !lesson));
});

test("Gợi ý của 5 câu thử khớp bộ lọc học liệu", () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(suggestedLevel), ["A2", "A2", "B1", "B1", "B2", "C1"]);
});

test("Thẻ công khai phải thuộc bộ từ đang công bố", () => {
  const card = { setId: 1, status: "active", word: "study", meaning: "học" };
  const db = {
    vocabSets: [
      { id: 1, status: "published" },
      { id: 2, status: "draft" },
    ],
    flashcards: [card, { ...card, status: "archived" }, { ...card, setId: 2 }, { ...card, setId: 3 }],
  };
  assert.deepEqual(publicCards(db), [card]);
  assert.equal(getHomeStats(db)[1][1], 1);
  assert.deepEqual(publicCards({}), []);
});
