// Số liệu ở màn Tổng quan của quản trị viên, tách khỏi giao diện để kiểm thử được.
const DAY = 86400000;
export const happenedAt = (row) => row.completedAt || row.submittedAt || row.createdAt;

// days = 0 là toàn bộ thời gian.
export function activity(db, days, now = Date.now()) {
  const recent = (row) => !days || Date.parse(happenedAt(row)) >= now - days * DAY;
  const newest = (rows) => rows.filter(recent).sort((a, b) => Date.parse(happenedAt(b)) - Date.parse(happenedAt(a)) || b.id - a.id);
  const submitted = newest(db.submissions);
  return [
    { name: "Lượt quiz", rows: newest(db.quizResults) },
    { name: "Bài nộp", rows: submitted },
    { name: "Chờ chấm", rows: submitted.filter((s) => s.status === "pending") },
  ];
}

// Trạng thái của thẻ từ là mức ghi nhớ (new, review, remembered), nên thẻ chưa lưu trữ đều tính là hoạt động.
export function contentCounts(name, rows) {
  const archived = rows.filter((r) => r.status === "archived").length;
  const active = name === "flashcards" ? rows.length - archived : rows.filter((r) => r.status === "active").length;
  return { total: rows.length, active, archived };
}

export function describe(db, row) {
  const item = row.quizId ? db.quizzes.find((q) => q.id === row.quizId) : db.assignments.find((a) => a.id === row.assignmentId);
  return (db.users.find((u) => u.id === row.studentId)?.name || "Không rõ học viên") + " · " + (item?.title || "Bài không còn trong danh sách");
}
