# Ngữ pháp chuyên sâu · Mốc 3

Bản Campus mở rộng từ dev 30a1d3f. Chạy Node.js 24 bằng START-WINDOWS.bat hoặc START-MAC.command. Mở http://127.0.0.1:5207/pages/student-grammar.html sau khi đăng nhập. Mật khẩu từng máy nằm trong local-data/team/team-password.txt và không nằm trong ZIP.

## Quyền trên máy chủ

| Chức năng | Học viên | Giảng viên | Quản trị |
|---|---|---|---|
| Giáo trình ngữ pháp | Đọc nhóm và bài đã xuất bản | Đọc bản đã xuất bản, sửa nhóm mình sở hữu, nhân bản mẫu | Quản lý mọi nhóm, kể cả mẫu và bản nháp |
| Bài tập ngữ pháp | Nộp, xem lịch sử cá nhân | Chấm thử khi xem trước | Chấm thử khi xem trước |
| Ghi chú và đánh dấu | Riêng từng tài khoản | Không truy cập của học viên | Không xem qua CMS |
| Giao và nộp bài | Nộp bài được giao khi còn quyền | Giao và chấm bài thuộc mình | Giám sát hệ thống, không tự động chấm thay giảng viên |
| Học liệu thông thường | Xem nội dung đang hoạt động | Quản lý học liệu mình tạo | Quản trị học liệu và cấu hình |
| Nguồn học liệu chung | Xem thư viện | Quản lý nguồn chung | Quản lý nguồn chung |
| Tài khoản, nhật ký, chính sách tính năng | Không | Không | Quản lý, có kiểm tra lịch sử và admin cuối cùng |

Giảng viên dùng teacher@linguaflow.test. Vai trò teacher tương ứng instructor trong yêu cầu. Admin dùng admin@linguaflow.test. Học viên dùng student@linguaflow.test.

## Thử một vòng xuất bản

1. Vào Giáo trình ngữ pháp. Chọn Nhân bản nhóm để sửa hoặc + Nhóm. Bản sao luôn là bản nháp.
2. Chọn bài ở cây bên trái. Sửa tên, mục tiêu, thời lượng, khối kiến thức và bài tập. Công thức dùng mỗi dòng một cặp phân cách bằng →. Đáp án trắc nghiệm phải khớp một lựa chọn.
3. Chọn Xem trước như học viên và chấm thử. Bài xuất bản cần khối kiến thức và cả ba dạng bài. Chọn Xuất bản cho cả bài lẫn nhóm, rồi Lưu giáo trình. Xóa cần xác nhận và chỉ ghi vào máy chủ khi lưu.
4. Dùng trình duyệt hoặc hồ sơ riêng đăng nhập học viên trên cùng máy chủ. Trang tự kiểm tra bản mới khi lấy lại tiêu điểm hoặc mỗi 5 giây. Nếu đang nhập, trang đề nghị tải lại để tránh mất dữ liệu. Chép nội dung đang gõ trước khi tải lại.
5. Làm bài, mở Ghi chú & đánh dấu, lưu ghi chú và thêm thẻ. Lịch sử giữ 100 lượt gần nhất mỗi bài. Hoàn thành ghi nhận khi nộp đủ câu, không yêu cầu đạt điểm tối thiểu. Viết lại câu đối chiếu một đáp án mẫu, bỏ qua hoa thường, khoảng trắng thừa và dấu kết câu.
6. Xuất JSON để sao lưu phần giáo trình được phép xem. Nhập JSON tạo nhóm nháp mới với mã mới. Không nhập lịch sử cá nhân. Nếu có người lưu trước, xuất bản sao rồi tải lại trước khi hợp nhất.

Dữ liệu nằm trong shared.sqlite của máy chủ đang chạy. Các máy tự chạy ZIP riêng sẽ có kho khác nhau. Bản web tĩnh không chạy CMS. Nội dung mẫu do AI soạn, nhóm cần rà lại học thuật trước khi dùng chấm điểm chính thức.

## Tệp và kiểm thử

- js/data/grammarSeed.js, js/types/grammar.js và js/types/grammar-env.d.ts chứa dữ liệu, quy tắc kiểm tra và khai báo kiểu.
- js/components/grammar/ gồm index.js, student/view.js và instructor/editor.js. Giao diện dùng css/grammar-cms.css, pages/student-grammar.html, js/main.js và js/session-ui.js.
- js/services/grammarService.js gọi server.js và backend/grammar-cms.js. backend/shared.js, backend/coursework.js xử lý ràng buộc tài khoản và học liệu. scripts/build-server.mjs đóng gói CMS.
- Bổ sung khai báo kiểu tại js/domain/campus.js, js/domain/reward-engine.js, js/services/shared-backend.js và js/services/speech.js.
- Chạy npm test. Kiểm thử liên vai trò nằm trong tests/grammar-cms.test.mjs và tests/coursework-permissions.test.mjs. tests/browser/grammar-cms.cjs dùng Playwright và biến BROWSER_PATH trỏ tới trình duyệt cài sẵn. Dùng cổng 5359 trống cho kiểm thử. Chạy node scripts/build-server.mjs với đường dẫn thư mục mới bên ngoài dự án để xuất gói máy chủ.
