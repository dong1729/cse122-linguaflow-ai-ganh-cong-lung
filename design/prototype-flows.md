# Sitemap và luồng prototype — Mốc 1

Owner điều phối luồng: SV2; shell/common: SV3; Khách/SV: SV1. Có 5 hành trình kiểm chứng dưới đây; từng hành trình có đường đúng, lỗi, quay lại và trạng thái rỗng. Đây là kịch bản để nối trên Figma/Canva, chưa là prototype online được duyệt.

## Sitemap

```text
G01 Home → G02 Preview → G03 Register
    └ C02 Demo login → chọn tài khoản / guard C03
Student: S01 Dashboard ↔ S02 Flashcard / S03 Listening / S04 Quiz / S05 Submission
Teacher: T01 Dashboard ↔ T02 Vocabulary / T03 Content / T04 Assignment / T05 Grading
Admin:   A01 Dashboard ↔ A02 Users / A03 Configuration
Shared: C01 Shell, C04 Not found, C05 Dialog, C06 Feedback, C07 Account controls
Optional: C09 AI review; C08 là gallery trạng thái phục vụ thiết kế
```

Sidebar chỉ hiện menu đúng vai trò. Đổi role demo là công cụ trình diễn, không phải giả lập học viên tự cấp quyền. Đăng xuất quay Home; URL sai có trang quay lại; URL đúng nhưng sai quyền có guard, không lộ dữ liệu nội bộ.

## F1 — Khách khám phá và đăng ký

Start G01 → chọn level → G02. Flip card, thử quiz, xem giải thích. CTA G03 → nhập email trùng → lỗi giữ dữ liệu → sửa email → submitting → success → S01 hoặc T01 đúng role. Nhánh C02 chọn tài khoản mẫu → role dashboard. Cancel C02 về G01, không tạo phiên.

Đạt khi không cần đăng nhập để thử; không lưu tiến độ khách; không có admin trong form đăng ký; mọi nút có đích. SV1 thực hiện, SV2 review.

## F2 — Luyện từ và nghe chủ động

S01 → S02 chọn bộ → flip → nghe/không có audio → Ghi nhớ/Cần ôn hoặc SRS → toast → lịch ôn thay đổi. Mở S03 → chọn level/bài → play → điền thiếu → validation → điền đúng/sai → kết quả → transcript → nghe lại từng đoạn/tra từ → lưu Cần ôn → trở S02.

Nhánh Empty không có bài/thẻ đến hạn có xóa filter hoặc chọn bộ khác. Nhánh API lỗi có Retry, không mất input. SV1 thực hiện, SV2 review dữ liệu.

## F3 — Quiz, tiến độ và gói ôn

S01 → S04 → mở quiz, passage/link nghe nếu cần → chọn phương án → explanation từng lựa chọn → nộp chưa đủ bị chặn → nộp đủ → saving → summary → S01 cập nhật metric/chart. Optional AI-3: insufficient hoặc processing → plan result/explanation → edit/accept/reject → saved plan → mở lại câu sai/thẻ.

Kết quả cũ không bị ghi đè khi Retry. Lưu plan không tự đánh dấu đã học 10 phút. SV1 thực hiện; SV3 review biểu đồ; SV2 review kết quả.

## F4 — Giảng viên giao, sinh viên nộp, giảng viên chấm

T02/T03 tạo học liệu draft → preview → active. T04 chọn skill/level/SV/deadline → thiếu người nhận báo lỗi → Save → S05 thấy bài. S05 viết/ghi mô phỏng → Save draft (GV chưa thấy) → Submit → pending. T05 lọc pending → reader/player → điểm không hợp lệ/feedback quá ngắn bị chặn → sửa → Publish → graded. S05 thấy điểm/feedback và form khóa.

Optional AI-2: phân tích quy tắc → khung điểm/giải thích → Accept vào form → sửa điểm → Publish riêng. Nhánh late cho phép hoặc chặn theo allowLate; nhánh stale yêu cầu mở lại bài. SVG/mockup cần thể hiện cùng assignmentId trong note để reviewers không thấy hai bài không liên quan. SV2 và SV1 phối hợp, SV3 review tích hợp.

## F5 — Admin và vòng đời tài khoản/học liệu

A01 → A02 → create/edit → duplicate error → save success → filter role/status. Disable → confirm → tài khoản không đăng nhập được C03; reactivate → vào lại đúng role; archive giữ lịch sử. Thử tự khóa admin đang dùng hoặc admin cuối → blocked. A03 sửa mô tả/code hợp lệ → saved → danh mục dùng chung; code trùng báo lỗi.

Phần xóa học liệu: T02/T03 delete referenced → blocked → archive → không còn trong luyện mới nhưng lịch sử còn. Cancel confirm giữ nguyên dữ liệu. SV3 thực hiện, SV2 review rule, SV1 review copy.

## Thiết lập prototype

Figma: tạo các flow starting point `F1-Guest`, `F2-Practice`, `F3-Quiz`, `F4-Assignment`, `F5-Admin`; default frame Desktop trước, bản Mobile có starting point riêng. Frame dài bật vertical scroll; overlay dialog/drawer có close/cancel; interaction không dùng animation để che thiếu hành vi. Canva dùng link trang/nhân bản theo trạng thái; phần không biểu diễn được phải có note rõ cho người duyệt.

Dùng dữ liệu demo, không nhập thông tin cá nhân thật. Nếu tạo dark mode, nối toggle tới biến thể tương ứng và có đường quay lại. Đích link ở file thiết kế phải là frame đang tồn tại, không dùng link tới màn hình draft đã xóa.

## Checklist review

- [ ] Cả 5 flow có starting point Desktop/Mobile và người review.
- [ ] 16 core đều có đường vào/ra, không có CTA chết.
- [ ] C05 confirm có Cancel; retry quay đúng nơi, giữ dữ liệu hợp lý.
- [ ] Pending và Completed không cùng một badge/copy; archived không mất lịch sử.
- [ ] Input AI thay đổi yêu cầu tạo lại; Accept không tự công bố điểm.
- [ ] Mobile không bị khóa cuộn hoặc overlay không thoát được.
- [ ] Điểm/tiến độ trong frame trước và sau được tính nhất quán từ cùng dữ liệu.
- [ ] Link xem prototype được mở thử bằng quyền người duyệt; cập nhật figma-link.txt.
