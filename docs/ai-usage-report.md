# Sử dụng AI · Mốc 2

Codex hỗ trợ phát triển mã, biên soạn học liệu mẫu, nhập các màn web vào Figma, rà soát PR #1, chạy kiểm thử và tổng hợp báo cáo. Yêu cầu chính là đối chiếu đề BTL-07, tích hợp nhánh phát triển, bảo toàn tính năng mở rộng, phân công trên LMS và chuẩn bị minh chứng.

Codex tích hợp mã IPA đã có tại máy, chỉnh CSS của luồng khách và chọn vai trò, đồng thời soạn tài liệu. Các commit do AI thao tác dưới tài khoản Git hiện có cần được phân biệt với phần sinh viên tự thực hiện. Chưa có đủ bằng chứng để quy phần mã tự sửa cho từng thành viên.

Kết quả và giới hạn kiểm tra nằm trong [báo cáo Mốc 2](milestone-2-submission.md). Nhóm cần kiểm chứng nội dung tiếng Anh, quyền học liệu, việc dùng micro và các tình huống lỗi, sau đó cập nhật phần tự sửa bằng liên kết PR, commit và OBS của từng người.

- [Prompt 129](prompts-log.md#prompt-129) · 19/12/2026 11:05:33 +0700 — Bản deliverables/LinguaFlow-Campus, js/domain/campus.js và backend/coursework.js bổ sung 8 chủ điểm, 4 đề ngữ pháp, 4 bài đọc mô phỏng ULIS/USSH và 12 bài nghe. Nhóm cần rà đáp án, mức độ và định dạng tham khảo trước khi dùng để đánh giá.

- [Prompt 130](prompts-log.md#prompt-130) · 19/12/2026 11:05:33 +0700 — js/learning/listening.js bổ sung chọn đáp án và sắp xếp câu, giữ chép câu, điền từ, chép đoạn. 277 kiểm thử đạt. API tài khoản sinh viên trả về đủ 12 bài nghe mới. Nhóm cần thử phát giọng tiếng Anh, chấm và tải lại tiến độ từng kiểu trên Cốc Cốc.

- [Prompt 131](prompts-log.md#prompt-131) · 19/12/2026 11:20:13 +0700 — AI xây dựng CMS ngữ pháp, 18 bài, 54 câu, phân quyền và kiểm thử ba vai trò trên Campus. 280/280 kiểm thử đạt. Nhóm rà học thuật và thử theo lớp.

- [Prompt 132](prompts-log.md#prompt-132) · 19/12/2026 11:38:46 +0700 — Tách commit trên feature/campus-cms-subtitles. Cài bộ đọc YouTube, sửa phát hiện công cụ, bổ sung nhập bản chép lời có mốc. Đã thử Cốc Cốc với video mẫu BBC tới bước xuất SRT, API nhập SRT/VTT và văn bản. Build máy chủ và 281 kiểm thử đạt.

- [Prompt 133](prompts-log.md#prompt-133) · 19/12/2026 11:38:46 +0700 — Tạo docs/master-prompt-final.md từ danh mục 34 trang và hai trang gốc, quy định nhiệm vụ, minh chứng và tiêu chí nghiệm thu. Đây là prompt, chưa phải báo cáo nghiệm thu.

- [Prompt 134](prompts-log.md#prompt-134) · 20/12/2026 12:58:54 +0700 — Đã nhận xét và merge PR #3 vào dev tại 5036efb. Chạy kiểm thử gốc và khảo sát trang. Nhóm cần thử thiết bị thật.

- [Prompt 135](prompts-log.md#prompt-135) · 20/12/2026 12:58:54 +0700 — Sửa ghi chú, tiến độ và điều hướng. Đạt 283 kiểm thử, khảo sát 58 lượt trên Cốc Cốc. Xem docs/final/report.md. Nhóm cần thử thiết bị thật.

- [Prompt 136](prompts-log.md#prompt-136) · 20/12/2026 13:05:32 +0700 — Thử Whisper, dịch và khôi phục khi mất mạng trên macOS, cập nhật prompt nghiệm thu. Nhóm thử máy khác.
