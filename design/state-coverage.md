# Ma trận trạng thái thiết kế Mốc 1

Ngày cập nhật 02/12/2026. Đây là đặc tả/tiêu chí dựng frame, **không phải kết quả test hoặc xác nhận frame đã có**. Áp dụng theo nghiệp vụ, không ép mọi màn có đủ mọi trạng thái.

| State bắt buộc | Màn/component đại diện | Tình huống và copy | Phục hồi / bằng chứng cần dựng |
|---|---|---|---|
| Loading | G01, S01–S05, T01–T05, A01–A03, C05 | Đang tải dữ liệu / Đang lưu; skeleton hoặc spinner có nhãn | Chặn submit lặp, không báo success sớm; frame đang chờ |
| Empty | Các danh sách/dashboard; G02 | Chưa có dữ liệu khác không có kết quả lọc | Tạo/chọn bài hoặc Xóa bộ lọc; frame hai trường hợp |
| Success | G03, S02–S05, T02–T05, A02–A03, C06 | Đã đăng ký/lưu/nộp/chấm theo thao tác thật | CTA xem kết quả/tiếp tục; dữ liệu trước-sau nhất quán |
| Error | Mọi màn có tải/ghi, C03/C05/C06 | Lỗi tải, input sai, hết dung lượng, bản ghi xung đột | Retry/sửa trường/giữ nháp; có đường quay lại |
| Disabled | G03, S04/S05, A02, C05 | Submit chưa đủ dữ liệu, bài chấm đã khóa, tài khoản vô hiệu hóa | Nêu lý do; sửa input/xem feedback/quay lại tùy quyền |
| Pending | S05/T05, C09 | Đã nộp — Chờ chấm; AI đang xử lý là processing riêng | Xem bài; cập nhật chỉ khi rule cho phép; không hiện điểm công bố |
| Rejected | C09 ở S01/S02/S05/T02/T03/T05 khi có AI | Người dùng từ chối gợi ý: giữ nội dung gốc | Chỉnh input/Retry/Dùng thủ công; không Save kết quả bị từ chối |
| Completed | S03/S04/S05, T04/T05 | Hoàn thành bài luyện hoặc đã chấm | Xem giải thích/feedback; quiz làm lượt mới không ghi đè lịch sử |
| Archived | T02/T03/T04, A02/A03 khi có hỗ trợ | Bản ghi lưu trữ, lịch sử còn | Ẩn khỏi lựa chọn mới, xem theo quyền; confirm và cancel |

Rejected không phải trạng thái submissions mới: bài nộp hiện dùng draft/pending/late/graded/locked theo inventory. Không bịa quy trình giảng viên “từ chối bài” chỉ để đủ checklist. Disabled cũng khác Archived: vô hiệu hóa chặn dùng tài khoản; lưu trữ giữ lịch sử.

## Cách bàn giao

Owner dựng state trên frame đại diện hoặc component variant, ghi screenId/taskId và đường vào/ra. SV3 tổng hợp ở page `07-States`. Reviewer gắn link vào screen-list/evidence index, ghi kết quả vào review log. Với 16 màn, Loading/Empty/Error có thể dùng component chung nhưng cần ghi màn nào sử dụng và tình huống cụ thể. C04 Not found đã có trang triển khai `404.html` với CTA về Home/dashboard; khung thiết kế Figma vẫn cần dựng và không tự tính là màn core thứ 17. C08 có trang minh họa `pages/state-gallery.html`; đây là trang design-only, không phải màn nghiệp vụ.
