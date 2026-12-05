# Phân công nhóm — AI Gánh Còng Lưng

Lớp CSE122-67TTNT02; BTL-07 LinguaFlow. Kế hoạch bàn giao ngày 02/12/2026, chờ ba thành viên xác nhận. Mã SV1/SV2/SV3 chỉ phục vụ bảng việc, không phải mã sinh viên.

## 1. Quyền sở hữu và trách nhiệm chéo

| Thành viên | Chính | Sản phẩm Mốc 1 | Trách nhiệm chéo | Người review chính |
|---|---|---|---|---|
| SV1 — NGUYỄN HOÀ ĐÔNG, Nhóm trưởng | G01–G03 và S01–S05; điều phối | Proposal/README/phân công; 8 màn Khách+SV Desktop/Mobile; báo cáo Mốc 1 | Review UX giảng viên, lỗi form, accessibility; tổng hợp task và bằng chứng | SV2 review nghiệp vụ, SV3 review tích hợp |
| SV2 — PHAM XUAN PHU | T01–T05; Mock API và dữ liệu | 5 màn Giảng viên; data contract; luồng giao–nộp–chấm, AI review spec | Review logic JS/validation và khóa ngoại của Khách/SV/Admin; kiểm tra luồng liên vai trò | SV1 review UX, SV3 review nhất quán |
| SV3 — NGUYEN ANH DUONG | A01–A03; shell, navigation, components | 3 màn Admin; foundations/components; screen inventory; rà soát Desktop/Mobile | Dashboard/charts, focus và responsive; tích hợp link prototype, checklist minh chứng | SV2 review quyền/dữ liệu; SV1 review phạm vi |

Nhóm trưởng điều phối và tổng hợp, không nhận thay phần giải thích của thành viên. Mỗi người phải có phần HTML + CSS + JavaScript + Git + tự sửa + OBS khi đến mốc yêu cầu, không phân công một người chỉ làm slide hoặc tài liệu.

## 2. Trách nhiệm chéo theo hạng mục

| Hạng mục | Chủ trì | Phối hợp | Điều kiện bàn giao |
|---|---|---|---|
| Design system / UI tokens | SV3 | SV1 kiểm tra độ đọc; SV2 trạng thái form | Component có variants, focus, disabled, error |
| Điều hướng / sitemap / common UI | SV3 | SV2 luồng; SV1 vai trò Khách | Không có dead end; vai trò sai có hướng quay lại |
| JavaScript / API / schema | SV2 | Cả nhóm viết và giải thích module mình dùng | Có dữ liệu mẫu, case rỗng/lỗi và quy tắc tham chiếu |
| Responsive / accessibility | SV1 và SV3 chia phần | SV2 xử lý bảng/form giảng viên | Bàn phím, màn 390px, bảng cuộn riêng, không mất CTA |
| Integration / phát hành | SV3 | SV2 test dữ liệu; SV1 duyệt bản mốc | Review xong, link đúng phiên bản, không lộ dữ liệu nhạy cảm |
| AI usage / tự học lại | SV1 tổng hợp | Mỗi SV tự ghi phần của mình | Phân biệt AI sinh và tự sửa; có minh chứng thật |
| Bảng công việc LMS | SV1 | Mỗi SV cập nhật task của mình | Owner, deadline thật, branch, PR, design link và trạng thái đúng |

## 3. Quy trình nhận việc và review

1. Nhận task LF-M1-xx trên LMS, đọc DoD, nêu phụ thuộc và đặt hạn theo lịch nhóm.
2. Tạo nhánh từ dev, tên gắn task. Dựng frame có mã screen tương ứng.
3. Tự kiểm tra: nội dung, trạng thái, responsive, điều hướng, dữ liệu và quyền.
4. Mở PR hoặc bản thiết kế chờ review. Ghi rõ phần AI hỗ trợ, thay đổi đã tự sửa và cách kiểm chứng.
5. Người khác review theo trách nhiệm chéo; sửa các ý rõ ràng, ghi quyết định cho điểm còn tranh luận.
6. Chỉ chuyển Hoàn thành khi DoD có bằng chứng và reviewer chấp nhận; có tệp do AI sinh chưa đủ để đánh dấu công việc SV đã hoàn thành.

Không tự bịa commit, PR, link thiết kế, ảnh board hoặc video. Không ghi “đã được giảng viên duyệt” nếu chưa có phản hồi thật.

## 4. Bàn giao giữa vai trò

SV2 định nghĩa bài giao, deadline và feedback; SV1 dùng cùng assignmentId/studentId để dựng bài nộp và trạng thái. SV3 thống nhất badge, empty state và cách hiển thị metric. Cả ba thử một luồng: tạo học liệu → giao cho SV → nộp → chấm → xem phản hồi; dùng hai tài khoản demo cùng origin.

Khi đổi field hoặc state, người sửa cập nhật data contract/README có liên quan và báo người sở hữu màn hình phụ thuộc trong task/PR. Học liệu chỉ xóa nếu không còn tham chiếu, nếu không dùng lưu trữ; bảng kiểm kê phải phản ánh quy tắc đó.

## 5. Nhịp làm việc đề xuất

Lịch nội bộ đề xuất theo hạn 06/12/2026 người dùng cung cấp: 02/12 duyệt phạm vi/phân công; 03/12 foundations, components, GitHub và bảng việc; 04/12 hoàn thiện 16 màn Desktop/Mobile; 05/12 states, prototype và review; 06/12 chốt minh chứng và nộp sau khi nhóm duyệt. Chi tiết task/người bàn giao tại [closeout plan](milestone-1-closeout-plan.md).

Đây là kế hoạch cần cả ba xác nhận, không phải xác nhận các thành viên đã nhận/hoàn thành việc. Nhóm chưa cung cấp giờ đóng bài LMS, GitHub handles và link board; SV1 bổ sung sau khi xác nhận. Trao đổi ngắn: đã làm có bằng chứng gì, đang vướng gì, tiếp theo làm gì.

## 6. Nhật ký phần tự sửa

| Thành viên | Tệp/frame tự sửa | Giải thích được điều gì | Link commit/PR/frame/video | Ngày kiểm tra |
|---|---|---|---|---|
| NGUYỄN HOÀ ĐÔNG | Chưa ghi nhận | Chưa ghi nhận | Chưa có | Chưa có |
| PHAM XUAN PHU | Chưa ghi nhận | Chưa ghi nhận | Chưa có | Chưa có |
| NGUYEN ANH DUONG | Chưa ghi nhận | Chưa ghi nhận | Chưa có | Chưa có |
