# Phạm vi quyền đã kiểm tra

| API | Khách | Sinh viên | Giảng viên | Quản trị | Bằng chứng |
|---|---|---|---|---|---|
| GET /api/admin/users | 401 | 403 | 403 | 200 | acceptance.cjs |
| GET /api/sources | 401 | 403 | 200 | 200 | acceptance.cjs |
| GET /api/grammar/curriculum | 401 | Bài công khai | Nhóm riêng và bài công khai | Toàn bộ | acceptance.cjs, grammar-cms.test.mjs |
| POST /api/grammar/curriculum | Cần phiên | Ghi chú và điểm cá nhân | Sửa nhóm sở hữu | Quản lý mọi nhóm | grammar-cms.test.mjs |
| POST /api/coursework | Cần phiên | Nộp bài của mình | Giao và chấm đúng chủ | Quản lý học liệu | coursework-permissions.test.mjs |
| Lượt luyện đề | Cần phiên | Theo mã sinh viên từ phiên | Không làm thay | Không làm thay | exams.test.mjs |

Máy chủ đọc phiên SQLite, kiểm tra vai trò và tư cách chủ sở hữu. Phép thử sáu phiên dùng một khách, hai sinh viên, hai giảng viên và một admin. Mỗi tài khoản đã đăng xuất phải bị từ chối khi đọc coursework. Kiểm tra phạm vi theo lớp thật và nguồn chung còn cần người phụ trách xác nhận. Xem thêm [quyền CMS](../grammar-cms.md).
