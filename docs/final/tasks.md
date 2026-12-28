# Nhiệm vụ nghiệm thu

| Mã | Mức | Quan sát và cách kiểm tra | Xử lý và kết quả | Đề xuất xác nhận |
|---|---|---|---|---|
| LF-01 | P1 | Hai tab mở cùng ghi chú, tab lưu sau có thể ghi đè | Phiên bản ghi chú riêng, từ chối bản cũ với 409. Kiểm thử grammar-cms đạt | SV1 |
| LF-02 | P1 | Hoàn tất ngữ pháp chỉ ghi vào lịch sử riêng | Ghi hoạt động cùng giao dịch SQLite, mỗi bài một bản ghi mỗi ngày, giữ từng lượt riêng. Không tự cộng phút học | SV1 |
| LF-03 | P2 | Trạng thái chỉ đọc thay đổi trong khi phiên bản bài không đổi | Đồng bộ quyền khi kiểm tra lại. Máy chủ vẫn kiểm soát thao tác ghi | SV3 |
| LF-04 | P2 | Kiểm thử cũ không tìm thấy liên kết Lab, route onboard không nằm trong danh sách chuyển tiếp | Khôi phục định danh, bổ sung route. Lab đạt | SV1 |
| LF-05 | P2 | Thử đăng xuất thiếu JSON và thử Reader thiếu admin | Sửa cấu hình thử, xác minh logout 200 rồi đọc 401, Reader đạt | SV3 |
| LF-06 | P2 | Phụ đề, micro và dịch phụ thuộc môi trường | Whisper và dịch mẫu đạt trên macOS. Thử trên máy thứ hai và xác nhận thông báo khi thiếu công cụ | SV2 |
| LF-07 | P2 | Màn hình và nghiệp vụ chuyên biệt | Còn mở. Thử zoom 200%, sáng tối, bàn phím điện thoại và lớp thật. Mất mạng khi nộp đã thử trên Cốc Cốc | Cả nhóm |

## Rà soát bổ sung cho PR #5

Mức độ dưới đây là mức tác động trước sửa. Các tên kịch bản trỏ tới tests/browser/update03, các phép thử Node trỏ tới tests. Đây là phân công đề xuất để sinh viên kiểm chứng, không ghi nhận công của sinh viên khi chưa có bằng chứng.

|Mã và mức|Màn, vai trò và cách tái hiện|Quan sát trước sửa và nguyên nhân|Sửa đổi và tiêu chí sau sửa|Minh chứng và trạng thái|Đề xuất|
|---|---|---|---|---|---|
|LF-08 P0|Admin khóa người dùng khi student-grammar đang tải hoặc đổi tài khoản ở tab thứ hai|Giao diện cũ có thể còn hiển thị khi cookie đã đổi. Xóa DOM trong lúc tải gây lỗi innerHTML|server.js, js/session-guard.js và js/main.js đối chiếu tài khoản, ẩn và khóa trang cũ, thu hồi phiên khi khóa|account-session đạt cả đường dẫn gốc và /lingflow/. Xác nhận phiên cũ nhận 401 và đăng nhập lại được sau mở khóa|SV3|
|LF-09 P0|Giảng viên giao bài ngoài lớp, sinh viên chuyển lớp sau nộp hoặc mở đề cũ|Danh sách chưa đối chiếu mã lớp và quyền đọc bản ghi. Đồng hồ máy nhanh có thể khóa nhầm|backend/coursework.js, recordings.js, submission.js và js/teaching kiểm tra lớp, phiên bản đề và giờ máy chủ. Giữ lịch sử điểm, khóa sửa bài cũ|coursework-permissions và classroom đạt với hai lớp giả lập, UTC và máy sinh viên nhanh 7 ngày. Từ chối thay đổi trái quyền|SV2|
|LF-10 P1|Sinh viên lưu Video Studio rồi mất phản hồi, đổi lời thoại trong lúc dịch|Thử lại có thể tạo hai bài, dịch cũ không còn khớp, tệp im lặng thiếu hướng dẫn|backend/studio.js và js/learning/video-*.js nhận diện lần lưu, giữ sửa tay và giải thích cách nhập phụ đề|studio-acceptance, offline, subtitle-retry và media-fallback đạt. Xem media-recovery.md|SV2|
|LF-11 P0|Sinh viên mở #/exams, mất phản hồi sau khi lưu, chọn tiếp hoặc tải lại sau nộp|Phiên bản mới của chính lượt lưu bị coi là xung đột. Chưa khôi phục biên nhận|backend/exams.js và assets/member-experience/js/views/exams.js chỉ xác nhận lại bản giống hệt, tuần tự hóa thay đổi và phục hồi biên nhận|exams, offline và exam-session đạt. Một kết quả, giữ lựa chọn mới, từ chối tab cũ|SV1|
|LF-12 P1|Mở đồng thời dashboard và trang ngữ pháp hoặc giao bài trên Node|Ảnh kiểm tra hiện lỗi onclick. Sự kiện ghi kho mẫu chạy trước khi có main. Tên và email phiên thật còn bị chép vào kho mẫu|js/main.js bỏ sao chép hồ sơ, tách thông báo kho demo khỏi Node và chờ nội dung trước khi đo|account-session và acceptance đạt. Kiểm tra không có email trong kho demo và không báo đồng bộ giả|SV1|
|LF-13 P2|Từ chối micro, thiếu bộ dịch hoặc nhập trùng câu nghe|Cần phân biệt lỗi thiết bị, thiếu công cụ và thao tác sai|Kiểm tra thông báo thử lại, nhập thủ công và chặn vị trí trùng. Bổ sung hướng dẫn khởi động|media-fallback, ipa và listening-campus đạt trên trình duyệt thử. Thiết bị thật còn mở|SV1|

**Còn mở** — LF-06 và LF-07 cần máy thứ hai, micro thật, phóng to bằng trình duyệt, bàn phím di động và đo tương phản. Đã thử phối màu tối, khung 720 CSS px và giao diện khi thiếu công cụ. Nhóm còn cần kiểm tra nội dung tiếng Anh, Figma và OBS theo [báo cáo](report.md).
