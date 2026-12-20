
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
