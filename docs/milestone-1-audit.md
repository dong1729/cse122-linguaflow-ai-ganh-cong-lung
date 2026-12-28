# Kiểm tra toàn dự án theo checklist Mốc 1

Ngày kiểm tra: 02/12/2026 · hạn theo brief: **06/12/2026** · Asia/Ho_Chi_Minh. Phạm vi: toàn bộ cây dự án, tài liệu, inventory, dữ liệu, Git cục bộ và bộ kiểm tra hiện có. Không truy cập GitHub/Figma/LMS; “chưa có minh chứng trong repo” không đồng nghĩa các tài sản đó không tồn tại bên ngoài.

**Kết luận: hồ sơ cục bộ đã được bổ sung; Mốc 1 chưa đủ bằng chứng để đánh dấu hoàn thành/nộp.** Không dùng phần trăm chung vì tài liệu có sẵn và nghiệm thu thực tế là hai tiêu chí khác nhau.

## Đã có và khoảng trống sau lần hoàn thiện này

| Hạng mục | Bằng chứng trong repo | Kết luận / còn thiếu |
|---|---|---|
| Nhóm/lớp/đề tài | README, proposal, team-assignment, AGENTS | Đủ thông tin 3 người theo brief; chưa có xác nhận phân công của từng người |
| Phân tích | project-proposal: P1–P4, O1–O7, actor, scope, data, validation, 4 cách học, AI tùy chọn | Có bản nháp đầy đủ; cần nhóm đọc và duyệt |
| Cấu trúc repo | README, pages, css, js, assets/data/db.json, docs, design, templates | Có; không có css/responsive.css riêng (Mốc 2), CSS responsive đang nằm trong stylesheet hiện có |
| Kiểm kê màn | screen-manifest và screen-list | Đúng 16 core: 3/5/5/3, 9 nhóm common UI, owner/reviewer/task/CRUD/state; common 404 còn là view dự kiến |
| Wireframe | 32 SVG và gallery | Có 16 Desktop + 16 Mobile; chỉ low-fi, chưa phải mockup/prototype Figma đã review |
| Hướng dẫn thiết kế | wireframe-spec, component-spec, prototype-flows | Có grid/tokens/variants, 5 flow, mobile/keyboard; bổ sung ma trận 9 state và Rejected |
| Thiết kế online | figma-link.txt chưa có URL được xác nhận | Thiếu link/file và kiểm kê frame/review trong bộ hồ sơ; mockups chỉ có README |
| Git | HEAD main, 0 commit, không remote tại thời điểm kiểm tra | Git cục bộ có; chưa có bằng chứng dev/feature/commit/PR/GitHub/quyền thành viên |
| Bảng việc | 32 thẻ MD/CSV/JSON, owner/reviewer/DoD/phụ thuộc | Đã thay D0–D6 bằng lịch nội bộ 02–06/12; chưa có link/ảnh bảng LMS |
| AI usage | prompts-log, ai-usage-report, AGENTS | Có nhật ký và giới hạn hồi tố; phần SV tự sửa vẫn chưa được ghi nhận |
| Chốt mốc | checklist, closeout-plan, review-log, evidence-index, report | Biểu mẫu và kế hoạch đã đủ để nhóm điền; chưa có quyết định duyệt thật |
| Kiểm tra ứng dụng | 16 HTML, API/module, seed và test suite | Tài sản sẵn có cho Mốc 2–3; không thay thế thiết kế hoặc minh chứng Mốc 1 |
| OBS | git workflow, mentor guide, phân công | Có hướng dẫn; chưa có video được xác nhận. Theo brief thuộc Mốc 4, không tự coi thiếu video là lỗi chặn Mốc 1 nếu LMS không yêu cầu sớm |

## Lỗ hổng phát hiện và phần đã sửa

1. Lịch cũ D0–D6 và câu “chưa có deadline” không còn phản ánh brief mới: cập nhật source register, proposal, phân công, README, checklist và cả nguồn sinh 32 task. Giữ rõ ngày nội bộ là đề xuất; giờ đóng bài LMS chưa biết.
2. Rejected mới có trong AI panel nhưng chưa rõ trong state gallery và common inventory: bổ sung state/copy/phạm vi, không bịa trạng thái trả bài mới cho submissions.
3. Chưa có một bảng audit tổng hợp, sổ minh chứng hoặc biên bản review/quyết định: bổ sung tài liệu này và biểu mẫu có trường cần điền, không ký duyệt thay thành viên.
4. Checker chỉ kiểm tra bộ tệp cũ: mở rộng kiểm tra tài liệu bổ sung, hạn nội bộ/phụ thuộc và state coverage.
5. Báo cáo/README chưa hướng dẫn lộ trình chốt theo 06/12: cập nhật bản báo cáo trung thực và liên kết tài liệu.

## Thứ tự xử lý việc còn thiếu

- **P0 — trước khi chốt:** SV1 lấy giờ đóng bài/cách nộp LMS; cả nhóm xác nhận phân công; cung cấp/kiểm tra repo + quyền; SV3 kiểm kê file thiết kế đúng phiên bản; SV1 nhập/đối chiếu 32 thẻ lên board.
- **P0 — trước nghiệm thu thiết kế:** từng owner hoàn thiện frame Desktop/Mobile và state, SV2 nối 5 flow; reviewer chạy walkthrough và ghi lỗi/quyết định. Gắn URL thật vào evidence-index và figma-link.txt.
- **P1 — trước nộp:** xử lý lỗi chặn, kiểm tra quyền xem, ghi phần tự sửa, duyệt báo cáo 6 dòng rồi nộp LMS. Không ghi “đã nộp” khi chưa có biên nhận.
- **Sau Mốc 1:** tiếp tục responsive Mốc 2, nghiệp vụ JS/API Mốc 3, OBS/demo Mốc 4 theo AGENTS; không để mở rộng AI làm chậm hồ sơ bắt buộc.

Xem [kế hoạch chốt](milestone-1-closeout-plan.md), [minh chứng](milestone-1-evidence-index.md), [review](milestone-1-review-log.md), [kết quả kiểm tra](milestone-1-verification.md).
