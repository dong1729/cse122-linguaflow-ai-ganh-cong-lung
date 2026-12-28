import test from "node:test";
import assert from "node:assert/strict";
import { weeklyQuizScores } from "../js/domain/analytics.js";
import { barChart } from "../js/components/charts.js";

test("Weekly quiz distinguishes missing attempts from zero and uses Vietnam midnight", () => {
  const now = new Date("2026-12-28T11:00:00+07:00");
  const rows = weeklyQuizScores([
    {completedAt:"2026-12-21T16:59:59Z", score:0},
    {completedAt:"2026-12-21T17:00:00Z", score:7},
    {createdAt:"2026-12-28T01:00:00Z", score:10},
    {createdAt:"2026-11-30T01:00:00Z", score:1},
    {createdAt:"2026-12-29T01:00:00Z", score:1},
    {createdAt:"invalid", score:2},
  ], now);
  assert.deepEqual(rows.map(w => w.value), [null,null,0,8.5]);
  assert.deepEqual(rows.map(w => w.count), [0,0,1,2]);
  assert.match(barChart(rows,"Quiz",10), /Tuần 2: chưa có dữ liệu, Tuần 3: 0/);
});
