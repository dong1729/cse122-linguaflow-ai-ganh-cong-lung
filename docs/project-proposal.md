# Đề xuất dự án — LinguaFlow

| Thuộc tính | Nội dung |
|---|---|
| Mã đề | CSE122 — BTL-07 |
| Lớp / nhóm | CSE122-67TTNT02 / AI Gánh Còng Lưng |
| Thành viên | NGUYỄN HOÀ ĐÔNG (nhóm trưởng), PHAM XUAN PHU, NGUYEN ANH DUONG |
| Phiên bản | Mốc 1 — 02/12/2026; chờ nhóm rà soát |
| Căn cứ | S1 mục 3–12 và S2; xem source-register.md |

## 1. Ngữ cảnh và người dùng

Sinh viên đại học học tiếng Anh trong lớp đông, mức đầu vào A2–C1 không đồng đều; thời gian nghe/nói trên lớp hạn chế. Người học cần luyện từ/nghe ngoài giờ và được giải thích lỗi ngay. Giảng viên cần tổ chức học liệu, giao bài, xem tiến độ, chấm và phản hồi theo cùng một chuỗi dữ liệu. Quản trị viên vận hành người dùng và danh mục để các vai trò dùng dữ liệu nhất quán.

LinguaFlow là nguyên mẫu frontend phục vụ chứng minh nghiệp vụ, cách truyền đạt kiến thức và năng lực HTML/CSS/JS của nhóm. Bản frontend phục vụ bài tập đi kèm backend Node/SQLite đang phát triển cho đăng nhập, kho học liệu và giao–nộp–chấm.

## 2. Phát biểu vấn đề P1–P4

| Mã | Vấn đề theo đề | Hệ quả | Hướng giải quyết và bằng chứng kiểm tra |
|---|---|---|---|
| P1 | Từ vựng học rời rạc, thiếu ôn đúng thời điểm, thiếu ngữ cảnh/âm thanh | Khó nhớ và khó dùng từ trong câu | Thẻ hai mặt, IPA, câu ví dụ, nút nghe, đánh dấu nhớ/cần ôn; kiểm tra dữ liệu riêng từng SV |
| P2 | Thiếu bài nghe ngoài giờ phân cấp, có transcript và phản hồi | Người học nghe thụ động, khó nhận ra lỗi | Chọn bài theo level, nghe/điền từ, hiện transcript, nghe từng nhịp và xem đáp án |
| P3 | Chấm bài nói/viết thủ công tốn thời gian, khó phát hiện điểm yếu sớm | Phản hồi chậm, khó ưu tiên hỗ trợ | Giao–nộp–chấm, lọc trạng thái và thống kê; điểm nói trong mock dựa trên kịch bản, không tuyên bố phát hiện phát âm thật |
| P4 | Thiếu bức tranh tổng thể về tiến độ và điểm yếu | Khó điều chỉnh cách học, động lực thấp | Dashboard từ đã học, quiz, phút luyện, streak và biểu đồ; không có dữ liệu phải hiện Empty, không tạo điểm giả |

## 3. Mục tiêu O1–O7 và tiêu chí đo

| Mã | Mục tiêu bám đề | Tiêu chí chấp nhận | Liên hệ |
|---|---|---|---|
| O1 | Chuyển bài toán dạy–học thành hành trình frontend rõ ràng | Có sitemap, actor, 5 luồng prototype và điểm quay lại | P1–P4 |
| O2 | Đủ giao diện theo 4 vai trò | Bảng 16 màn hình; mỗi màn có Desktop/Mobile, chủ sở hữu và liên kết frame | P1–P4 |
| O3 | CRUD/trạng thái nghiệp vụ có ý nghĩa | Có quy tắc thêm/sửa/xóa/lưu trữ, giao/nộp/chấm; chặn xóa bản ghi đang được tham chiếu | P1–P3 |
| O4 | Dùng JS/DOM cho tương tác học tập và biểu mẫu | Thẻ lật, audio mô phỏng, log phút, search/filter, validation; có Loading/Empty/Error | P1–P4 |
| O5 | Dùng Mock API/LocalStorage | Danh mục chung, tiến độ riêng; reload giữ dữ liệu; ghi lỗi không báo thành công | P1–P4 |
| O6 | Đề xuất 3 ý tưởng AI mô phỏng (tùy chọn nâng cao) | Nêu AI-1/2/3 và vòng đời input–review–save, có phương án thủ công; không buộc tích hợp LLM | P1/P3/P4 |
| O7 | Làm việc nhóm qua bảng việc và Git/GitHub | Task gắn owner, branch, commit/PR, review và minh chứng thật; nền tảng bảng việc Mốc 1 theo S2 là LMS | Tổ chức nhóm |

Mốc 1 nghiệm thu bộ phân tích/thiết kế và tổ chức công việc. Các chức năng code hiện có phục vụ đối chiếu; chưa dùng để thay thế việc nhóm tự dựng mockup, review, commit hoặc giải thích.

## 4. Vai trò và phạm vi

Khách: giới thiệu, học thử, đăng ký student/teacher. Sinh viên: dashboard, từ vựng, nghe, quiz, nộp bài. Giảng viên: dashboard lớp, quản lý từ vựng, dựng nghe/quiz, giao bài, chấm/feedback. Admin: dashboard hệ thống, quản lý tài khoản, cấu hình danh mục.

Bắt buộc: 16 màn hình cốt lõi, shared shell/auth/dialog, responsive, điều hướng xuyên suốt, dữ liệu liên kết, validation, CRUD có ý nghĩa và các trạng thái thích hợp. Không tính một modal hay một trạng thái lỗi thành màn hình cốt lõi mới để đủ số lượng.

Bản mở rộng hiện có: SRS, dictation, AI mô phỏng, kiểm tra nháp, cảnh báo kỹ năng và học liệu soạn sẵn. Đây là phạm vi bổ sung sau phần cốt lõi; không chuyển yêu cầu AI thành điều kiện bắt buộc của đề gốc.

Phần phát triển tiếp gồm xác thực backend và đồng bộ giữa các phiên trình duyệt. Upload audio, chấm phát âm, thanh toán và gửi email chưa được nghiệm thu.

## 5. Bốn cơ chế truyền đạt trực quan

| Cơ chế | Trình tự học | Giá trị sư phạm | Khung cần thiết kế |
|---|---|---|---|
| Flashcard | Xem từ/IPA → nhớ lại → lật xem nghĩa/ví dụ → nghe → đánh dấu | Truy hồi chủ động, gắn âm và ngữ cảnh; SRS là mở rộng | Mặt trước/sau; chưa học/cần ôn/ghi nhớ; không có thẻ đến hạn |
| Nghe chủ động | Chọn level → nghe → điền từ → kiểm tra → đối chiếu transcript/từng câu | Tập trung chi tiết, phát hiện và sửa sai có hỗ trợ | Player, input, hint, transcript ẩn/hiện, kết quả đúng/sai, audio không khả dụng |
| Quiz phản hồi ngay | Đọc câu → chọn → xem lý do từng phương án → nộp/lưu lượt | Sửa hiểu nhầm bằng giải thích thay vì chỉ báo điểm | Chưa chọn/đã chọn, đúng/sai, chưa đủ câu, lưu lỗi, tổng kết |
| Tiến độ trực quan | Xem từ đã nhớ/quiz/phút/streak → đọc biểu đồ → chọn việc tiếp theo | Tự điều chỉnh và duy trì thói quen | Có dữ liệu/không đủ dữ liệu, bảng thay thế biểu đồ, CTA luyện tiếp |

## 6. AI mô phỏng tùy chọn

AI-1: từ và ngữ cảnh → gợi ý ví dụ/đồng nghĩa/lỗi thường gặp → người học sửa/chấp nhận ghi chú cá nhân. AI-2: bài viết/kịch bản và rubric/từ khóa → phân tích quy tắc/khung điểm → giảng viên sửa/xác nhận → công bố riêng. AI-3: từ cần ôn/câu quiz sai → gói ôn 10 phút → người học nhận/chỉnh/từ chối.

Vòng đời cần thiết kế: Input → Validation → Processing → Result → Explanation → Accept/Edit/Reject/Retry/Manual → Save. Có dữ liệu rỗng, mức không chắc chắn và lỗi; không tự bịa IPA hoặc công bố điểm. AI-2 không đánh giá giọng thật từ tên tệp audio. Các nút thử lỗi chỉ phục vụ demo.

## 7. Thực thể và luồng dữ liệu

- users: role, level, status; topics → vocabSets → flashcards.
- listeningLessons: script, segments, blanks; quizzes: questions/options/answer/explanations.
- assignments: teacherId, studentIds, type, level, deadline, keywords, resourceId.
- submissions: assignmentId/studentId, nội dung, metadata audio, status, score, feedback.
- quizResults và progressLogs: kết quả/lịch sử riêng từng SV.
- cardReviews, personalWords, drafts, reviewPlans: SRS/từ cá nhân/nháp/gói ôn riêng.
- config: danh mục cấp độ và loại bài luyện.

```text
assets/data/db.json → adapter/migration → Mock API → LocalStorage
Giảng viên tạo/giao → assignments/học liệu → sinh viên đọc/làm/nộp
Sinh viên nộp → submissions.pending → giảng viên chấm → submissions.graded
Điểm + feedback → dashboard và bài tập sinh viên
Thao tác học → quizResults/cardReviews/progressLogs → biểu đồ/gói ôn
```

LocalStorage chung theo origin; SessionStorage giữ tài khoản demo của từng tab. Ghi dữ liệu đọc kho mới nhất và dùng transaction; tab khác nhận thông báo tải dữ liệu mới để không tự mất bản đang soạn. Tiến độ không nằm trên bản ghi thẻ dùng chung. `db.json` giữ schema chính thức; adapter tách trạng thái xuất bản và SRS để tương thích giao diện.

## 8. Quy tắc nghiệp vụ và validation

Không cho email trùng; đăng ký không tự cấp quyền admin. Chỉ tài khoản active vào màn hình đúng vai trò. Từ/bài học phải có dữ liệu bắt buộc và level hợp lệ. Quiz có đủ lựa chọn khác nhau và một đáp án đúng. Hạn bài mới phải ở tương lai, có SV nhận; nghe/từ vựng cần học liệu tương ứng. Nộp muộn chỉ được phép nếu bài giao cho phép. Bài đã chấm bị khóa sửa. Điểm 0–10, feedback có nội dung cụ thể. Lưu trữ giữ lịch sử; xóa bản ghi còn tham chiếu phải bị chặn.

Loading không báo thành công trước khi ghi xong; lỗi giữ bản nháp và có Retry. Dữ liệu nhập được escape khi render. Form có label, lỗi cạnh trường, focus và điều khiển bàn phím. Màu không phải tín hiệu duy nhất cho đúng/sai.

## 9. Kế hoạch và điều kiện chốt Mốc 1

Thứ tự đề xuất: thống nhất phạm vi → kiểm kê/phân công → foundations/components → wireframe 16 × Desktop/Mobile → mockup/trạng thái → prototype → review chéo → liên kết task/Git/thiết kế → báo cáo. Hạn Mốc 1 theo brief mới là 06/12/2026 (UTC+07:00); lịch nội bộ 02–06/12 nằm ở [closeout plan](milestone-1-closeout-plan.md), thay cho D0–D6 cũ. Chưa xác minh giờ đóng bài trên LMS.

Điều kiện chốt: nhóm xác nhận tài liệu; đủ inventory và chủ sở hữu; link repo có quyền truy cập; link thiết kế đúng quyền xem; đủ frame/chuyển cảnh/state; task được nhập lên LMS và có bằng chứng; báo cáo không nhận phần AI là phần SV tự viết. Checklist và việc còn thiếu nằm ở milestone-1-checklist.md.
