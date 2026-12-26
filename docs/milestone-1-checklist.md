# Checklist chốt Mốc 1 — LinguaFlow

CSE122-67TTNT02 · AI Gánh Còng Lưng · 02/12/2026. Hạn theo brief: **06/12/2026**, UTC+07:00; giờ đóng bài LMS chưa xác minh. Mục tiêu là kiểm soát bằng chứng, không dùng tài liệu AI sinh để tự đánh dấu công việc nhóm đã được duyệt.

## 1. Trạng thái chuẩn bị cục bộ

- [x] Có README, proposal, phân công và nguồn đối chiếu.
- [x] Có inventory đúng 16 core + common UI, CRUD/state/owner/reviewer/task.
- [x] Có pages/, css/, js/, assets/data/db.json và tài liệu AI usage.
- [x] Có wireframe/component/prototype spec Desktop/Mobile và 32 SVG khởi đầu.
- [x] Có 32 thẻ đề xuất dạng Markdown/CSV/JSON, nhánh/DoD/phụ thuộc/hạn tương đối.
- [x] Có .gitignore, PR template, task template và hướng dẫn Git/GitHub.
- [x] Đã khởi tạo Git cục bộ bằng `git init -b main`.
- [ ] Có commit đầu được nhóm review và tạo nhánh dev thực tế.

Kho cục bộ mới khởi tạo, HEAD ở main chưa có commit. Agent không stage/commit/push, không cấu hình danh tính Git thay thành viên. Quy ước main/dev/feature đã được viết; không nhận dev hoặc PR đã tồn tại khi chưa tạo.

## 2. Phần cần nhóm xác nhận

- [ ] Cả ba xác nhận tên, trách nhiệm chính và trách nhiệm chéo.
- [ ] Kiểm tra thông báo LMS thật, điền deadline và cách nộp Mốc 1.
- [ ] Xác nhận chủ repo, GitHub handles, quyền xem/mời thành viên.
- [ ] Tạo/liên kết GitHub, push nội dung được duyệt, có main/dev và PR/review thật.
- [ ] Nhập 32 thẻ hoặc nhóm thẻ theo khả năng LMS; xác nhận ngày nội bộ 02–06/12/2026 rồi nhập lên LMS.
- [ ] Chọn Figma hoặc Canva; tạo file, nhập/vẽ lại SVG thành bố cục sửa được.
- [ ] Hoàn thiện mockup 16 core Desktop/Mobile, common UI và state gallery.
- [ ] Nối 5 prototype flows, có cancel/back/retry và nhánh lỗi.
- [ ] Peer review, sửa lỗi, ghi quyết định và ngày.
- [ ] Ghi link thiết kế/prototype thật vào design/figma-link.txt.
- [ ] Cập nhật phần tự sửa AI/commit/frame theo từng người.
- [ ] Kiểm tra quyền xem minh chứng rồi nộp báo cáo LMS.

Các ô trên chưa được kiểm chứng hoàn thành trong lượt chuẩn bị. Không tự động đăng bảng việc, nộp báo cáo, tạo tài khoản dịch vụ hoặc gửi thông báo thay nhóm.

## 3. Tiêu chí nghiệm thu Mốc 1

| Nhóm tiêu chí | Cần có | Bằng chứng |
|---|---|---|
| Nhóm | 3 người đúng tên, nhóm trưởng, ownership và review chéo | team-assignment được nhóm xác nhận |
| Phân tích | P1–P4, O1–O7, phạm vi, actor, data/rule và 4 cơ chế trực quan | proposal + nguồn đối chiếu |
| Kiểm kê | 16 core + common UI + CRUD/state và checklist | screen-list + links frame |
| Thiết kế | Desktop/Mobile, components, Empty/Loading/Success/Error/Disabled/Pending/Rejected/Completed/Archived khi hợp lý | file Figma/Canva và review thật |
| Điều hướng | 5 flow, không CTA chết, guard và khôi phục lỗi | prototype mở được |
| Repo | URL đúng, cấu trúc, nhánh/commit/PR và phân quyền | GitHub thật, không chỉ .git cục bộ |
| Bảng việc | owner, hạn thật, trạng thái và link tài sản | LMS board có thể truy cập |
| Minh bạch | phần AI, phần tự sửa, hạn chế và kế hoạch OBS/làm lại | ai-usage-report + evidence index |

## 4. Chỉ mục minh chứng cần điền

| Minh chứng | URL/đường dẫn hiện tại | Người cập nhật |
|---|---|---|
| GitHub repository | Chưa xác nhận | NGUYỄN HOÀ ĐÔNG |
| PR/review Mốc 1 | Chưa có | Mỗi owner + reviewer |
| File Figma/Canva | Chưa xác nhận | NGUYEN ANH DUONG |
| Prototype Desktop/Mobile | Chưa có | PHAM XUAN PHU phối hợp cả nhóm |
| LMS task board | Chưa cung cấp | NGUYỄN HOÀ ĐÔNG |
| Thông báo/deadline Mốc 1 | Hạn 06/12/2026 theo brief; thiếu URL/giờ đóng bài LMS | NGUYỄN HOÀ ĐÔNG |
| Mockup exports | design/mockups/ chưa có ảnh đã duyệt | Mỗi owner |
| Video OBS | Chưa có; xác nhận lịch yêu cầu trên LMS | Cả ba |

## 5. Kiểm tra trước khi nộp

Mở các link bằng quyền người duyệt; so mã task với screenId và đường dẫn; kiểm tra tên nhóm/lớp/thành viên; xóa lời khẳng định hoàn thành thiếu bằng chứng; xác nhận không có thông tin đăng nhập/phiên LMS/dữ liệu thật. Báo cáo 6 dòng ở milestone-1-report.md là bản nháp trung thực theo tình trạng hiện tại, cần nhóm xác nhận trước khi đăng.

## 6. Bổ sung sau kiểm tra 02/12/2026

- [x] Có [audit tổng hợp](milestone-1-audit.md) phân biệt tài liệu và minh chứng.
- [x] Có [lịch chốt 02–06/12](milestone-1-closeout-plan.md), đồng bộ hạn nội bộ 32 thẻ MD/CSV/JSON và generator.
- [x] Có [chỉ mục minh chứng](milestone-1-evidence-index.md) và [biểu mẫu review/quyết định](milestone-1-review-log.md).
- [x] Có [ma trận state](../design/state-coverage.md), gồm Rejected đúng phạm vi AI.
- [x] Prompt #008 đã ghi vào prompts-log và AI Usage Report.
- [ ] Cả nhóm điền xác nhận và URL/minh chứng thực tế; vẫn chưa đủ điều kiện chốt Mốc 1.
