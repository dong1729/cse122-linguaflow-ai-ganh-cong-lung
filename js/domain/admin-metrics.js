// Số liệu ở màn Tổng quan của quản trị viên, tách khỏi giao diện để kiểm thử được.
const DAY = 86400000;
export const happenedAt = (row) => row.completedAt || row.submittedAt || row.createdAt;

// days = 0 là toàn bộ thời gian.
export function activity(db, days, now = Date.now()) {
  const recent = (row) => !days || Date.parse(happenedAt(row)) >= now - days * DAY;
  const submitted = db.submissions.filter(recent);
  return [
    { name: "Lượt quiz", rows: db.quizResults.filter(recent) },
    { name: "Bài nộp", rows: submitted },
    { name: "Chờ chấm", rows: submitted.filter((s) => s.status === "pending") },
  ];
}

export function describe(db, row) {
  const item = row.quizId ? db.quizzes.find((q) => q.id === row.quizId) : db.assignments.find((a) => a.id === row.assignmentId);
  return (db.users.find((u) => u.id === row.studentId)?.name || "Không rõ học viên") + " · " + (item?.title || "Bài không còn trong danh sách");
}
