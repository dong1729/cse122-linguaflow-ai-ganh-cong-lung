# LinguaFlow · BTL-07 · Báo cáo ngày 28/12/2026

## Campus online · 28/12/2026

[Máy chủ Campus](https://linguaflow-campus-67ttnt02.onrender.com/) · [Thử 4 vai trò không cần mật khẩu](https://dong1729.github.io/cse122-linguaflow-ai-ganh-cong-lung/campus.html?v=f3e5cad) · [Minh chứng CI](https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/actions/runs/52223349621)

Render Free chạy Node 24 và SQLite từ 8db9542. Máy chủ có thể khởi động chậm và mất dữ liệu khi khởi động lại. Chỉ dùng dữ liệu giả. Bản này có FFmpeg, chưa cài Whisper hoặc khóa AI. GitHub Pages lưu riêng theo trình duyệt. Để thử độc lập, chọn Giảng viên, giao bài viết, đổi sang Sinh viên để nộp, quay lại Giảng viên để chấm rồi xem phản hồi ở vai Sinh viên.

Mốc 3 đã nộp 100%, mốc 4 đã nộp 80%, đang chờ duyệt. Kiểm thử Node đạt 292/292, Chrome mở 58 lượt trong 6 phiên. CI kiểm tra giao và chấm bài ở hai phiên, đăng nhập ba vai trò trên Docker 512 MB. Đã mở trang chủ Render trên Cốc Cốc. Đã xác minh đăng nhập trên dịch vụ thật. Còn thiết bị thật, review chéo và OBS.

## Kiểm tra trực tuyến ngày 28/12/2026

LMS đã ghi nhận mốc 1–4 lần lượt 90%, 90%, 100%, 80%, đều chờ duyệt. Đây là tiến độ tự đánh giá. Còn thẻ LF-M2-02 cần xác nhận của thành viên.

| Phiên Render | Các trang đã mở và đọc tiêu đề sau đăng nhập |
|---|---|
| Quản trị (6) | Tổng quan, người dùng, danh mục, hồ sơ đầu vào, điều hành, nguồn học liệu |
| Giảng viên (5) | Tổng quan, từ vựng, tạo nội dung, giao bài, chấm bài |
| Sinh viên (12) | Tổng quan, flashcard, nghe, quiz, nộp bài, ngữ pháp, từ điển, đọc, phát âm, nói, video, lộ trình |

Đã đăng xuất từng phiên. Kiểm tra tải trang chưa bao phủ mọi thao tác. [Kiểm thử roles](https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/actions/runs/52257690389) chạy riêng với dữ liệu tạm. Kịch bản kiểm tra quyền, xem trước, công bố và đồng bộ ngữ pháp, ghi chú, flashcard, thông báo và giao diện ở nhiều độ rộng. Không coi đây là review của sinh viên hoặc thử trên điện thoại thật.

## Hồ sơ trước khi triển khai

Lớp CSE122-67TTNT02 · AI Gánh Còng Lưng. Tỷ lệ dưới đây là ước lượng tiến độ, không phải điểm chấm.

### Mốc 3 · 95% trước CI

Bản Campus tích hợp trên nền dev ca3ee0e có 16 màn hình cốt lõi theo bốn vai trò, dữ liệu demo, tìm kiếm, lọc và CRUD. [Bộ kiểm thử](../../tests/app.test.mjs) kiểm tra tham chiếu dữ liệu, lưu qua lần tải lại và chặn xóa khi còn liên kết. Ca mới ghi hai lần cùng cặp sinh viên và bài tập, chấm điểm rồi đọc lại. Chỉ còn một bài của cặp đó, giữ nội dung mới, điểm và nhận xét. Các bài khác giữ nguyên.

Chạy Node 24.22.0 với `npm test` trong bản sao sạch trước và sau khi thêm ca mới. Trước tích hợp đạt 288/289, sau ca nộp lại đạt 289/290. Bản Campus gồm thông báo và biểu đồ tuần đạt 291/292. Các lần chạy, tests/hosted.test.mjs gặp EPERM khi listen 127.0.0.1. Cần chạy lại `node --test tests/hosted.test.mjs` trên máy cho mở cổng. Kết quả Mock API không xác nhận phân quyền máy chủ.

### Mốc 4 · 65% trước triển khai

Đã mở [trang học thử](https://dong1729.github.io/cse122-linguaflow-ai-ganh-cong-lung/) bằng Cốc Cốc và thấy nút Học thử ngay. Bản tĩnh không chứng minh toàn bộ Campus chạy trực tuyến. [Biên bản ngày 20/12](report.md) và [ma trận quyền](access-matrix.md) là bằng chứng đợt trước. Xem [báo cáo AI](../ai-usage-report.md) và [nhật ký](../prompts-log.md#prompt-145).

### Nhóm tự kiểm chứng trước khi bảo vệ

1. Chạy npm start trên máy nhóm. Giảng viên giao bài, sinh viên nộp, giảng viên phản hồi, sinh viên tải lại để kiểm tra. Thử tài khoản khác và đối chiếu quyền.
2. Thử lật thẻ, mở transcript, trả lời sai quiz để đọc giải thích và kiểm tra tiến độ trên điện thoại thật.
3. Theo [phân công](../team-assignment.md), mỗi người quay một video cho mỗi màn hình mình phụ trách, có mặt và giọng nói. Đối chiếu Figma, giải thích HTML, CSS và JS, sửa nhỏ, chạy lại, ghi commit thật. Đặt tên SV1-01-...mp4, SV2-... hoặc SV3-... và kiểm tra quyền xem.
4. Chưa xác minh đủ video OBS, quyền xem thiết kế và kiểm thử thiết bị thật. Trạng thái tích hợp xem trên GitHub.

## Đối chiếu [đề BTL-07](https://vietcodedi.id.vn/projects/topics/7?class=45) với bản Campus

Đây là đối chiếu mã và kịch bản để nhóm tự thử. [Kiểm kê](../screen-list.md) ghi tên tệp, [kiểm tra responsive](page-audit.md) là kết quả của bản cb9588d, chưa phải kiểm tra giao diện lại trên bản này.

| Màn | Thao tác nhóm cần trình diễn | Kết quả cần đối chiếu |
|---|---|---|
| G01 | Mở trang chủ, chọn học thử | Vào bài mẫu không yêu cầu tài khoản |
| G02 | Thử thẻ và quiz | Hiện nghĩa và phản hồi, không ghi vào tài khoản thật |
| G03 | Đăng ký với email sai rồi sửa | Kiểm tra đầu vào, vai trò và cấp độ. Mock cho chọn giảng viên, máy chủ cần người vận hành cấp |
| S01 | Làm hai quiz, tải lại | Điểm trung bình theo tuần, điểm từng lượt, số từ và streak |
| S02 | Lật thẻ, nghe IPA, đánh dấu cần ôn | Ví dụ và trạng thái ôn còn sau khi quay lại |
| S03 | Điền từ, mở transcript, nghe từng câu | Đối chiếu đáp án và đoạn nghe |
| S04 | Chọn một phương án sai | Giải thích ngay, kết quả lưu sau khi hoàn thành |
| S05 | Lưu nháp, nộp rồi xem lại | Bài đúng người, điểm và phản hồi sau khi chấm |
| T01 | Chọn lớp và xem hoạt động | Đối chiếu điểm với bài đã chấm |
| T02 | Tạo chủ đề, bộ từ, thẻ rồi sửa | Kiểm tra nghĩa, IPA và ràng buộc khi xóa |
| T03 | Soạn bài nghe và quiz | Kiểm tra trình độ, đáp án và giải thích trước khi công bố |
| T04 | Giao bài và đặt hạn | Phân biệt đã nộp, chưa nộp và nộp muộn |
| T05 | Cho điểm và phản hồi | Kiểm tra giới hạn điểm rồi đối chiếu với S05 |
| A01 | Xem số liệu sau khi có hoạt động | So với danh sách người dùng và học liệu |
| A02 | Lọc vai trò và khóa tài khoản thử | Kiểm tra đăng nhập lại, bảo vệ quản trị viên cuối |
| A03 | Tạo danh mục, thử tên trùng và lưu trữ | Không mất lịch sử, kiểm tra bản nháp thông báo |

Các giao diện chung được xem xét theo mục 7–9. Đăng nhập dùng hộp thoại, lỗi 403 hiển thị tại trang bị chặn, 404 có tệp riêng. Hồ sơ nằm trong khu học cá nhân, tùy chọn ở giao diện dùng chung, thông báo do quản trị viên cấu hình. Quên mật khẩu có hướng dẫn liên hệ, chưa có dịch vụ tự đặt lại qua email.

Dữ liệu demo gồm users, topics, vocabSets, flashcards, listeningLessons, quizzes, quizResults, assignments, submissions và progressLogs. Không đưa dữ liệu phiên, tệp mật khẩu hoặc bài nộp riêng lên GitHub. Ba luồng tự bảo vệ đề xuất là G02 → S02 → S01, T04 → S05 → T05 và A03 → T02 → A01. Nhóm phải xác nhận ai đã tự làm từng phần, kiểm tra tiếng Anh và thử khi mất kết nối AI.
