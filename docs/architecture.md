# Kiến trúc và luồng dữ liệu

Bản mở rộng chuyên sâu hiện dùng thêm `docs/extended-architecture.md`; tài liệu đó mô tả transaction, migration, đồng bộ tab, AI và các module mới.

Stack hiện tại là HTML/CSS native + JavaScript ES module + Mock API/LocalStorage, không framework, không build và không dependency npm lúc chạy. Bảng stack, lý do giữ, điều kiện đổi, cách chạy và kiểm chứng nằm ở mục “Stack, dependency và lý do giữ” trong `README.md`; mọi thay đổi công nghệ phải giữ khóa `linguaflow.db.v1`, `schemaVersion`, ID seed, route và các luồng nghiệp vụ hiện có.

## 1. Nguyên tắc

Đây là ứng dụng đa trang thật: mỗi URL có tệp HTML riêng. HTML khai báo `data-page` và `data-role`; `main.js` đọc hai thuộc tính, dựng shell rồi gọi module vai trò. Bố cục chung giúp sửa sidebar, trạng thái và responsive tại một nơi. Nội dung được render bằng DOM từ dữ liệu, không nhúng bản sao bảng dữ liệu trong từng trang.

## 2. Mock API + LocalStorage

```text
Lần mở đầu: assets/data/db.json → fetch → database trong bộ nhớ
                                       → LocalStorage (linguaflow.db.v1)
Lần sau:    LocalStorage → api.init() → module vai trò → DOM
Thao tác:   form → validation → api.save/remove → delay 180ms
                    → clone dữ liệu → ghi LocalStorage → thay bộ nhớ → render
```

`api.list` và `api.save` trả Promise, có độ trễ và lỗi mô phỏng. Module giao diện không ghi cơ sở dữ liệu vào LocalStorage trực tiếp. `snapshot` trả bản sao để tránh vô tình sửa dữ liệu chưa lưu. Khi hết dung lượng, ghi thất bại sẽ giữ nguyên cơ sở dữ liệu trong bộ nhớ.

Dữ liệu gốc là nguồn reset; không ghi ngược vào `db.json`. `schemaVersion=1` giúp phát hiện kho dữ liệu không tương thích. Không cần chạy JSON Server. `db.json` là mẫu dữ liệu độc lập có thể dùng để viết adapter API về sau.

## 3. Quan hệ

- topics 1–n vocabSets, vocabSets 1–n flashcards.
- users (teacher) 1–n vocabSets/listeningLessons/quizzes qua ownerId.
- users (student) 1–n quizResults, progressLogs, submissions.
- assignments có teacherId, danh sách studentIds, resourceId tùy chọn cho bộ từ.
- assignments 1–n submissions; một bài nộp được cập nhật theo cặp assignmentId/studentId.
- quizResults trỏ quizId và lưu answers, correct, total, score, completedAt.
- cardReviews lưu trạng thái theo studentId/cardId, tách khỏi nội dung flashcard.
- config lưu mô tả cấp độ và loại bài; không tự tạo động cơ luyện tập mới.

Mỗi thực thể chính có 6–8 bản ghi mẫu, id số, createdAt/updatedAt, status. cardReviews ban đầu rỗng để người dùng tạo bằng thao tác học thật.

## 4. Quy tắc nghiệp vụ

- Guest không có tiến độ được lưu. Đăng ký cho student/teacher, không cho admin.
- Chỉ tài khoản active mới đăng nhập; trang sai vai trò hiện màn hình chọn đúng tài khoản.
- Teacher quản lý nội dung do mình sở hữu và bài do mình giao. Chủ đề là danh mục chung.
- Draft/archived không xuất hiện ở danh sách bài luyện mới. Lưu trữ giữ lịch sử.
- Xóa chủ đề có bộ từ, bộ từ có thẻ/bài giao, quiz có kết quả bị chặn.
- Tài khoản được xóa logic bằng archived để giữ liên kết và lịch sử. Không tự thu hồi quyền admin đang dùng hoặc khóa admin cuối.
- Tài khoản có lịch sử/ học liệu không đổi vai trò để tránh mất quan hệ dữ liệu.
- Bài giao phải có tiêu đề, yêu cầu, sinh viên và hạn tương lai; bài từ vựng cần bộ từ.
- Bài chưa chấm còn hạn được cập nhật; bài đã chấm hoặc hết hạn khóa form.
- Grade từ 0–10; feedback ít nhất 10 ký tự. Công bố điểm chuyển pending → graded.
- Quiz yêu cầu trả lời toàn bộ; điểm = số đúng / tổng × 10, làm tròn 1 chữ số.
- Mọi chuỗi nhập từ người dùng đi qua esc trước khi hiển thị trong HTML.

## 5. Trạng thái UI

Loading: khởi tạo và tải Mock API. Empty: chưa có dữ liệu hoặc lọc không có kết quả. Success: toast sau lưu. Error: màn hình có Thử lại; modal có lỗi validation; nút cuối trang thử lỗi mạng. Disabled: khi đang lưu, thẻ đầu/cuối, bài hết hạn/đã chấm. Pending/completed/archived hiển thị badge. Dialog dùng phần tử native để có quản lý focus và Escape.

## 6. Hướng nâng cấp

Thay api.js bằng fetch tới backend, chuyển xác thực và phân quyền sang máy chủ. Bổ sung bảng lớp, phân quyền đăng ký giảng viên, lưu tệp vào object storage, log hoạt động và phiên bản schema. Nguyên mẫu hiện tại có một lớp mô phỏng; chưa phải LMS đa trường.
