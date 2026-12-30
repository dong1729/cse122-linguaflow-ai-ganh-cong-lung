# Thử tay ba màn quản trị

Dành cho SV3 trước khi quay video và cho người review. Chạy `npm run team`, đăng nhập tài khoản quản trị, làm lần lượt.

## A02 Người dùng · `js/modules/admin.js`

| Bước | Kết quả đúng | Mã liên quan |
|---|---|---|
| Lọc Sinh viên, sang trang 2, khóa một tài khoản | Bộ lọc và trang giữ nguyên, tiêu điểm ở dòng vừa khóa | `refreshUsers`, `pageOf` |
| Thêm người dùng với email đã có | Báo trùng, con trỏ ở ô Email | `cleanUser` |
| Nhập email `a@b` | Báo thiếu tên miền | `cleanUser` |
| Bấm Tạo mật khẩu ngẫu nhiên | Hiện 16 ký tự, không có `l`, `o`, `0`, `1` | `tempPassword` |
| Tìm dòng của chính mình | Nút khóa tắt và có ghi lý do | `checkAccess` |

## A03 Cấu hình · `js/modules/taxonomy.js`, `js/announcement.js`

| Bước | Kết quả đúng | Mã liên quan |
|---|---|---|
| Thêm chủ đề trùng tên, khác chữ hoa | Báo đã tồn tại, con trỏ ở ô Tên | `validateCategory` |
| Soạn thông báo rồi lưu một danh mục | Bản đang soạn còn nguyên | `unsaved` |
| Soạn thông báo rồi đóng trang | Trình duyệt hỏi lại | `beforeunload` |
| Bấm Bỏ thay đổi | Trở về bản máy chủ đang lưu | `data-reset` |

## A01 Tổng quan · `js/domain/admin-metrics.js`

| Bước | Kết quả đúng | Mã liên quan |
|---|---|---|
| Bấm Bài nộp rồi đổi kỳ | Mục vẫn mở, mới nhất ở đầu, tối đa 20 mục | `activity` |
| Bấm số ở Tài khoản đang khóa | Mở màn Người dùng đã lọc đúng trạng thái | `?status=` |

## Kiểm thử tự động

```
node --test tests/user-rules.test.mjs tests/user-list.test.mjs tests/admin-metrics.test.mjs tests/temp-password.test.mjs tests/taxonomy-messages.test.mjs
node tests/browser/admin-screens.cjs
node tests/browser/admin-server.cjs
```

Hai tệp cuối cần Playwright. Đặt `LF_BROWSER` là đường dẫn Chrome nếu Playwright không tự tìm thấy.
