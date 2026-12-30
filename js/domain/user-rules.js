// Quy tắc của màn Người dùng, tách khỏi giao diện để kiểm thử được. Máy chủ vẫn kiểm tra lại.
const fail = (message, field) => { throw Object.assign(Error(message), { field }); };

// Trả về tên và email đã chuẩn hóa, hoặc báo lỗi kèm tên ô để giao diện đưa tiêu điểm về đó.
export function cleanUser(users, id, data) {
  const name = data.name.trim(), email = data.email.trim().toLowerCase();
  if (name.length < 2) fail("Tên cần ít nhất 2 ký tự.", "name");
  // Trình duyệt chấp nhận "a@b", còn máy chủ thì không. Dùng cùng một mẫu với máy chủ.
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail("Email cần có tên miền, ví dụ ten@truong.edu.vn.", "email");
  if (users.some((u) => u.id !== id && u.email.toLowerCase() === email)) fail("Email này đã tồn tại.", "email");
  return { ...data, name, email };
}

// Tài khoản đã có bài giao, bài nộp, lượt quiz hoặc bộ từ thì không đổi vai trò.
export function hasHistory(db, id) {
  return db.assignments.some((a) => a.teacherId === id || a.studentIds.includes(id)) ||
    db.submissions.some((s) => s.studentId === id) ||
    db.quizResults.some((r) => r.studentId === id) ||
    db.vocabSets.some((s) => s.ownerId === id);
}

export function checkAccess(db, currentId, row, data) {
  const losesAdmin = data.role !== "admin" || data.status !== "active";
  if (row.id === currentId && losesAdmin)
    fail("Không thể tự thu hồi quyền hoặc khóa tài khoản đang sử dụng.");
  const admins = db.users.filter((u) => u.role === "admin" && u.status === "active").length;
  if (row.role === "admin" && row.status === "active" && losesAdmin && admins <= 1)
    fail("Hệ thống cần ít nhất một quản trị viên hoạt động.");
  if (row.id && data.role !== row.role && hasHistory(db, row.id))
    fail("Tài khoản có lịch sử học tập hoặc sở hữu học liệu. Hãy tạo tài khoản mới cho vai trò khác.", "role");
}
