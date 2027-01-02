import test from "node:test";
import assert from "node:assert/strict";
import {activity,contentCounts,describe} from "../js/domain/admin-metrics.js";

const now=Date.parse("2026-12-31T00:00:00Z"),ago=days=>new Date(now-days*86400000).toISOString();
const db={
  users:[{id:1,name:"An"}],quizzes:[{id:5,title:"Quiz 1"}],assignments:[{id:5,title:"Bài viết 1"}],
  quizResults:[{id:1,studentId:1,quizId:5,completedAt:ago(40)},{id:2,studentId:1,quizId:5,completedAt:ago(2)}],
  submissions:[{id:3,studentId:1,assignmentId:5,submittedAt:ago(10),status:"pending"},{id:4,studentId:9,assignmentId:8,createdAt:ago(1),status:"graded"}],
};
const counts=days=>activity(db,days,now).map(g=>g.rows.length);

test("Số liệu theo kỳ đếm đúng quiz, bài nộp và bài chờ chấm", () => {
  assert.deepEqual(activity(db,0,now).map(g=>g.name),["Lượt quiz","Bài nộp","Chờ chấm"]);
  assert.deepEqual(counts(0),[2,2,1]);
  assert.deepEqual(counts(30),[1,2,1]);
  assert.deepEqual(counts(7),[1,1,0]);
});

test("Chi tiết ghi tên học viên và bài, kể cả khi đã bị xóa", () => {
  assert.equal(describe(db,db.quizResults[0]),"An · Quiz 1");
  assert.equal(describe(db,db.submissions[0]),"An · Bài viết 1");
  assert.equal(describe(db,db.submissions[1]),"Không rõ học viên · Bài không còn trong danh sách");
});

test("Hoạt động mới nhất đứng đầu và không đổi thứ tự dữ liệu gốc", () => {
  const [quiz,submitted]=activity(db,0,now);
  assert.deepEqual(quiz.rows.map(r=>r.id),[2,1]);
  assert.deepEqual(submitted.rows.map(r=>r.id),[4,3]);
  assert.deepEqual(db.quizResults.map(r=>r.id),[1,2]);
});

test("Thẻ từ đang học vẫn tính là hoạt động", () => {
  const rows=["new","review","remembered","archived"].map(status=>({status}));
  assert.deepEqual(contentCounts("flashcards",rows),{total:4,active:3,archived:1});
  assert.deepEqual(contentCounts("quizzes",[{status:"active"},{status:"draft"},{status:"archived"}]),{total:3,active:1,archived:1});
});
