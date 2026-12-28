# Kế hoạch chốt Mốc 1 — trước 06/12/2026

Kế hoạch nội bộ đề xuất ngày 02/12/2026, múi giờ UTC+07:00. Hạn **06/12/2026 do người dùng cung cấp**; chưa có giờ đóng bài/URL thông báo LMS. SV1 kiểm tra giờ đóng bài và dành khoảng dự phòng trước hạn; không mặc định là 23:59. Tất cả owner/reviewer dưới đây là phân công đề xuất, chờ nhóm xác nhận.

| Ngày | Việc / task | Chủ trì | Review | Đầu ra / điều kiện bàn giao |
|---|---|---|---|---|
| 02/12 | LF-M1-01–04: phạm vi, README, phân công, inventory | SV1; SV3 inventory | SV2; SV1 inventory | Cả ba đọc và xác nhận; ghi giờ đóng bài/cách nộp; đủ 16 core |
| 03/12 | LF-M1-05–07: foundations, component, common flow | SV3; SV2 flow | SV1/SV2/SV3 theo thẻ | Một file thiết kế đúng quyền; tokens, component variants, common UI có frame |
| 03/12 | LF-M1-27–28: data contract, AI usage | SV2; SV1 AI log | SV3; SV2 AI log | Thống nhất field/state, ghi phần mỗi người hiểu và tự sửa thật |
| 03/12 | LF-M1-31–32: GitHub + LMS board | SV1 | SV3 Git; SV2 board | URL/quyền đúng; commit/main/dev/PR thật; 32 thẻ có owner/hạn/phụ thuộc |
| 04/12 | LF-M1-08–15: Khách/SV | SV1 | Theo từng thẻ | 8 màn × Desktop/Mobile; state/CTA/dữ liệu; link frame |
| 04/12 | LF-M1-16–20: Giảng viên | SV2 | Theo từng thẻ | 5 màn × Desktop/Mobile, preview/form/giao–chấm |
| 04/12 | LF-M1-21–23: Admin | SV3 | SV2 | 3 màn × Desktop/Mobile, trạng thái/quyền/confirm |
| 05/12 | LF-M1-24–26: states, 5 flow, responsive/accessibility | SV3; SV2 prototype | Theo từng thẻ | Đủ state phù hợp; 10 start points Desktop/Mobile; ghi lỗi và kiểm tra lại |
| 06/12, trước hạn LMS | LF-M1-29–30: review chéo, minh chứng, báo cáo | SV3; SV1 report | SV2; SV3 report | Không còn lỗi chặn; đủ link đúng quyền; nhóm duyệt rồi nộp và lưu biên nhận |

SV1 = NGUYỄN HOÀ ĐÔNG; SV2 = PHAM XUAN PHU; SV3 = NGUYEN ANH DUONG. 32 thẻ chi tiết: [lms-task-cards.md](lms-task-cards.md). Ngày ISO đã đồng bộ vào CSV/JSON; chưa đánh dấu task hoàn thành.

## Cổng chốt

1. **Phạm vi:** 16 màn + common + ma trận state; cả ba xác nhận trách nhiệm.
2. **Thiết kế:** owner gắn link frame, reviewer chạy 5 flow cả Desktop/Mobile, đóng lỗi chặn; không lấy SVG cục bộ thay file thiết kế.
3. **Repo và board:** GitHub mở được bằng quyền người duyệt, nhánh/PR/review thật, task LMS khớp owner và ngày.
4. **Khai báo và nộp:** AI report/tự sửa đúng thực tế, evidence index đủ, báo cáo được nhóm duyệt; SV1 lưu biên nhận nộp.

Nếu có rủi ro trễ: ưu tiên các đầu ra bắt buộc; giảm trang trí/dark mode/AI tùy chọn; chia theo owner đã ghi. Không giảm 16 màn hoặc bỏ trạng thái nghiệp vụ. Nếu chưa có URL/quyền, ghi vướng mắc và người xử lý, không điền URL giả.
