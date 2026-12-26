
<a id="prompt-129"></a>
## Prompt 129 · 19/12/2026 11:05:33 +0700 (thời điểm ghi) · Mốc 3

- Ý chính — Thêm ngữ pháp, đề luyện theo trường và nghe ngắn tham khảo DailyDictation.
- AI đã làm — Bản deliverables/LinguaFlow-Campus, js/domain/campus.js và backend/coursework.js bổ sung 8 chủ điểm, 4 đề ngữ pháp, 4 bài đọc mô phỏng ULIS/USSH và 12 bài nghe.
- Nhóm kiểm chứng — Rà đáp án, mức độ và định dạng tham khảo trước khi dùng để đánh giá.

<a id="prompt-130"></a>
## Prompt 130 · 19/12/2026 11:05:33 +0700 (thời điểm ghi) · Mốc 3

- Ý chính — Chia luyện nghe thành nghe hiểu chọn đáp án, viết lại câu và các kiểu khác.
- AI đã làm — js/learning/listening.js bổ sung chọn đáp án và sắp xếp câu, giữ chép câu, điền từ, chép đoạn. 277 kiểm thử đạt. API tài khoản sinh viên trả về đủ 12 bài nghe mới.
- Nhóm kiểm chứng — Thử phát giọng tiếng Anh, chấm và tải lại tiến độ từng kiểu trên Cốc Cốc.

<a id="prompt-131"></a>
## Prompt 131 · 19/12/2026 11:20:13 +0700 (thời điểm ghi) · Mốc 3

- Ý chính — Thực hiện master prompt ngữ pháp chuyên sâu và CMS giảng viên, rà soát phân cấp admin, giảng viên và học viên.
- AI đã làm — Bản deliverables/LinguaFlow-Campus, xem docs/grammar-cms.md. Tạo 6 nhóm, 18 bài, 54 bài tập, ghi chú, thẻ, CMS có xem trước và JSON. Kiểm tra quyền theo chủ sở hữu, bản nháp và chấm điểm. Giữ vai trò teacher hiện hữu.
- Minh chứng — Build máy chủ, kiểm tra kiểu module và phụ thuộc, npm test 280/280. Cốc Cốc tự động với SQLite tạm kiểm tra ba vai trò, màn hình 390 px, xem trước, xuất bản, JSON, điểm, ghi chú và thẻ.
- Nhóm kiểm chứng — Rà tiếng Anh, biến thể đáp án, quy định điểm hoàn thành, quyền nội dung theo lớp và thử đa máy trên máy chủ chung. Chưa xác nhận mọi màn hình hay triển khai công khai.

<a id="prompt-132"></a>
## Prompt 132 · 19/12/2026 11:38:46 +0700 (thời điểm ghi) · Mốc 3–4

- Ý chính — Sửa phân tích phụ đề, chia commit Campus, tạo PR, review và merge vào dev.
- AI đã làm — Tách commit trên feature/campus-cms-subtitles. Cài bộ đọc YouTube, sửa phát hiện công cụ, bổ sung nhập bản chép lời có mốc. Đã thử Cốc Cốc với video mẫu BBC tới bước xuất SRT, API nhập SRT/VTT và văn bản. Build máy chủ và 281 kiểm thử đạt.
- Nhóm kiểm chứng — Kiểm tra trạng thái PR trên GitHub, mạng YouTube, Whisper, dịch và Windows trên thiết bị nhóm.

<a id="prompt-133"></a>
## Prompt 133 · 19/12/2026 11:38:46 +0700 (thời điểm ghi) · Mốc 3–4

- Ý chính — Viết master prompt để Codex đánh giá từng trang, logic, quyền, đăng nhập, bảo mật, chống gian lận và hoàn thiện bản cuối.
- AI đã làm — Tạo docs/master-prompt-final.md từ danh mục 34 trang và hai trang gốc, quy định nhiệm vụ, minh chứng và tiêu chí nghiệm thu. Đây là prompt, chưa phải báo cáo nghiệm thu.
- Nhóm kiểm chứng — Đối chiếu đề LMS, quy định thi, quyền từng lớp và môi trường trước khi chạy.

<a id="prompt-134"></a>
## Prompt 134 · 20/12/2026 12:58:54 +0700 (thời điểm ghi) · Mốc 3–4

- Ý chính — Tiếp tục PR, review, merge dev, thực hiện master prompt.
- AI đã làm — Đã nhận xét và merge PR #3 vào dev tại 5036efb. Chạy kiểm thử gốc và khảo sát trang.
- Nhóm kiểm chứng — Thiết bị thật, nội dung, quyền lớp và minh chứng LMS.

<a id="prompt-135"></a>
## Prompt 135 · 20/12/2026 12:58:54 +0700 (thời điểm ghi) · Mốc 3–4

- Ý chính — Tiếp tục.
- AI đã làm — Sửa ghi chú, tiến độ và điều hướng. Đạt 283 kiểm thử, khảo sát 58 lượt trên Cốc Cốc. Xem docs/final/report.md.
- Nhóm kiểm chứng — Thiết bị thật, nội dung, quyền lớp và minh chứng LMS.

<a id="prompt-136"></a>
## Prompt 136 · 20/12/2026 13:05:32 +0700 (thời điểm ghi) · Mốc 3–4

- Ý chính — Kiểm tra Whisper, dịch phụ đề, mất mạng và viết master prompt hoàn thiện website, phân quyền, bảo mật, chống gian lận.
- AI đã làm — Cài và xác minh mô hình cục bộ. Sửa tự dịch tiếp, thông báo lưu nháp và trạng thái nộp. Cốc Cốc kiểm tra mất mạng, lưu trữ đầy và mất phản hồi. 283 kiểm thử đạt. Bổ sung mục 9 trong master prompt và biên bản media-recovery.md.
- Nhóm kiểm chứng — Windows, micro và mạng thực, rà chất lượng dịch, tình huống lớp học và minh chứng LMS.

<a id="prompt-137"></a>
## Prompt 137 · 20/12/2026 21:36:15 +0700 (thời điểm ghi) · Mốc 3–4 · docs/final và PR #5

- Người dùng · Ý chính — Thực hiện master prompt, rà soát và hoàn thiện Campus, chia commit theo tính năng, đẩy GitHub, tạo PR, review rồi merge vào dev. Có thể dùng thêm mô hình từ FreeLLMAPI.
- AI đã làm — Đối chiếu dev 933ba9b, mã Recovery, bản Campus trên máy, đề BTL-07 đã lưu và docs/master-prompt-final.md. Tách thay đổi theo tính năng, thử trên SQLite tạm và mở [PR #5](https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/pull/5).
- Nhóm kiểm chứng — Đọc diff và phân biệt thay đổi do AI thực hiện với phần tự làm của sinh viên.

<a id="prompt-137a"></a>
## Prompt 137a · 20/12/2026 21:36:15 +0700 (thời điểm ghi) · Mốc 3–4 · docs/final và PR #5

- Tác vụ AI trung gian · Ý chính — Rà soát độc lập việc phục hồi thi thử, lưu nháp, nhiều tab và mất phản hồi.
- AI đã làm — Thử lại gói lưu cũ, giữ câu vừa sửa, kiểm tra hạn, phiên bản và biên nhận trong backend/exams.js, views/exams.js, exams.test.mjs và exam-session.cjs.
- Nhóm kiểm chứng — Thử mạng di động thật và chính sách thi trước khi sử dụng ngoài luyện tập.

<a id="prompt-137b"></a>
## Prompt 137b · 20/12/2026 21:36:15 +0700 (thời điểm ghi) · Mốc 3–4 · docs/final và PR #5

- Tác vụ AI trung gian · Ý chính — Đối chiếu giao, nộp, chấm lại và cách ly dữ liệu giữa hai giảng viên và sinh viên.
- AI đã làm — Sửa coursework.js, recordings.js và các màn lớp học. Thử hai lớp, chuyển lớp, giờ Việt Nam và đồng hồ trình duyệt chạy nhanh bảy ngày.
- Nhóm kiểm chứng — Thử lớp thật và xác nhận quy tắc cho tài khoản chưa xếp lớp.

<a id="prompt-137c"></a>
## Prompt 137c · 20/12/2026 21:36:15 +0700 (thời điểm ghi) · Mốc 3–4 · docs/final và PR #5

- Tác vụ AI trung gian · Ý chính — Kiểm tra phụ đề, lưu video riêng tư, thiếu công cụ và mất kết nối.
- AI đã làm — Rà studio.js, video-studio.js và video-vietnamese.js. Thử Whisper, video im lặng, SRT, VTT, lưu lại khi mất biên nhận, dịch chậm và sửa tay.
- Nhóm kiểm chứng — Nghe lại giọng khác, duyệt nghĩa dịch và kiểm tra máy Windows.

<a id="prompt-137d"></a>
## Prompt 137d · 20/12/2026 21:36:15 +0700 (thời điểm ghi) · Mốc 3–4 · docs/final và PR #5

- Thử FreeLLMAPI · Ý chính — Tìm một lỗi ngữ pháp trong câu mẫu She walk to school every Friday.
- AI đã làm — Thử đường dẫn coach với dữ liệu tổng hợp. Mô hình trả về thay walk bằng walks và có giải thích. Không áp dụng vào bài sinh viên.
- Nhóm kiểm chứng — Giảng viên kiểm tra gợi ý trước khi dùng trong học liệu.

<a id="prompt-137e"></a>
## Prompt 137e · 20/12/2026 21:36:15 +0700 (thời điểm ghi) · Mốc 3–4 · docs/final và PR #5

- Thử FreeLLMAPI · Ý chính — Dịch hai câu tự tạo về lớp tiếng Anh thứ Sáu và việc học ở thư viện rồi tạo câu hỏi có bằng chứng.
- AI đã làm — Thử studio-ai với hai câu mẫu. Mô hình trả hai nghĩa, một câu hỏi và bốn lựa chọn. Không gửi tệp hay bài nộp thật, không lưu kết quả vào thư viện.
- Nhóm kiểm chứng — Duyệt cách dịch và phương án gây nhiễu.

<a id="prompt-138"></a>
## Prompt 138 · 20/12/2026 21:36:15 +0700 (thời điểm ghi) · Mốc 3–4 · docs/final và PR #5

- Người dùng · Nguyên văn — tiếp tục
- AI đã làm — Tiếp tục sửa và review PR #5. Bản sạch cb9588d đạt 289 kiểm thử Node, 58 lượt mở trang với 6 phiên Cốc Cốc và kiểm thử CMS. Kiểm tra cú pháp 324 tệp. Lập [biên bản](final/report.md), ma trận quyền, bảng lỗi và gói ảnh. Đã sao lưu, thử phục hồi riêng và chạy lại máy chủ 5207. Tại thời điểm ghi, PR chờ bước xác nhận merge trên GitHub.
- Nhóm kiểm chứng — Kiểm tra trạng thái PR trên GitHub, nội dung, thiết bị thật, Figma, video OBS và LMS. Chưa xác nhận sinh viên tự sửa hoặc phê duyệt.

<a id="prompt-139"></a>
## Prompt 139 · 26/12/2026 23:41:46 +0700 (thời điểm ghi) · Mốc 3 · nhánh feature/sv2-review-fixes

- Người dùng (PHAM XUAN PHU) · Nguyên văn — hãy commit thêm vào link đấy và  hãy nhập vai là một người giám khảo chấm và bạn cần xem đang thiếu những cái gì rồi đưa ra ý kiến để tôi duyệt xem có được không
- Người dùng · Nguyên văn, sau khi xem 5 đề xuất — cập nhật cho tôi cả commit
- Người dùng · Nguyên văn, xác nhận làm cả 5 mục qua fork và PR — ok
- AI (Claude) đã làm — Sửa js/session-ui.js để nền tối khu Tự học dùng đúng màu; sửa đường dẫn trong scripts/build-demo.mjs trên Windows; bật hộp thư thử trong scripts/start-team.mjs; thêm scripts/demo-class.mjs và tests/demo-class.test.mjs; cập nhật README, DOC-TRUOC.txt và bổ sung tài liệu Mốc 1 cùng wireframe mà README dẫn tới.
- Kết quả — npm test trên Windows có 290 kiểm thử, 289 đạt, 1 bỏ qua. Đã mở các màn sinh viên và giảng viên ở 1440 px, 390 px, sáng và tối; đăng ký thử từ bài đánh giá tới đăng nhập; chạy lại kịch bản classroom, signin, study-campus. Chưa thử thiết bị thật, macOS và Docker.
- Nhóm kiểm chứng — Đọc hiểu từng commit, tự sửa thêm phần của mình, thành viên khác review PR trước khi gộp. Rà lại câu tiếng Anh trong lớp mẫu. Tài liệu Mốc 1 bổ sung là bản ghi ngày 02–05/12/2026.

<a id="prompt-140"></a>
## Prompt 140 · 26/12/2026 23:55:05 +0700 (thời điểm ghi) · Mốc 3 · PR #6

- Người dùng (PHAM XUAN PHU) · Nguyên văn — sửa commit nưã ghi chú thích vào đấy
- AI (Claude) đã làm — Hiểu là sửa tiếp lỗi mũi tên quá to ở trang Ngữ pháp khu Tự học và ghi chú thích. Đặt kích thước cho .gram-head .chev trong assets/member-experience/css/tools.css kèm chú thích tiếng Việt. Thêm phần giải thích từng commit vào mô tả PR #6, không viết lại lịch sử commit.
- Kết quả — Mũi tên còn 16 × 16 px ở 1440 px (sáng, tối) và 390 px, bấm mở chủ điểm được, không tràn ngang.
- Nhóm kiểm chứng — Mở trang Ngữ pháp, đọc chú thích và tự giải thích lại từng commit.
