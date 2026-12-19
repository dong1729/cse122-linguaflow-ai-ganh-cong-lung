# LinguaFlow · Báo cáo tiến độ Mốc 2

CSE122-67TTNT02 · BTL-07 · AI Gánh Còng Lưng · Hạn 23:59 ngày 20/12/2026

## Nội dung nhập LMS

Nhóm báo cáo tiến độ Mốc 2 ở mức 75%. Đã dựng 16 màn HTML/CSS cho 4 vai trò, có CSS chung và responsive. Trên bản demo cục bộ, 16/16 màn không tràn ngang toàn trang ở 390 và 1440 px trong Cốc Cốc. Figma có 16 frame desktop. PR #1 và #2 đưa giao diện, video song ngữ và luyện IPA vào dev. Bản tích hợp đạt 275/275 kiểm thử Node. Ba thẻ LMS đang chờ thành viên kiểm tra trạng thái giao diện, bổ sung minh chứng cá nhân và hoàn thiện bản mobile trên Figma.

## Minh chứng

- [PR #2 vào dev](https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/pull/2) · [Mã tích hợp](https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/tree/dev)

- [PR #1 vào dev](https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/pull/1)
- [Figma desktop](https://www.figma.com/design/k4KVjsjVuRT9DmhxkHLfgc?node-id=6-2)
- [Demo công khai](https://dong1729.github.io/cse122-linguaflow-ai-ganh-cong-lung/)
- [Kiểm kê màn hình](https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/blob/main/docs/screen-list.md)

## Kết quả kiểm tra ngày 19/12/2026

Trên bản tĩnh từ lingflow-main, Cốc Cốc tải từng trang với dữ liệu demo, chờ tiêu đề và phông chữ rồi đo chênh lệch giữa chiều rộng tài liệu và chiều rộng cửa sổ.

| Màn | 390 px | 1440 px |
|---|---|---|
| G01–G03 | 3/3 tràn 0 px | 3/3 tràn 0 px |
| S01–S05 | 5/5 tràn 0 px | 5/5 tràn 0 px |
| T01–T05 | 5/5 tràn 0 px | 5/5 tràn 0 px |
| A01–A03 | 3/3 tràn 0 px | 3/3 tràn 0 px |

Phép đo chỉ kiểm tra chiều rộng toàn trang. Cần kiểm tra thêm khả năng thao tác, nội dung bị cắt bên trong từng thành phần và các trạng thái nghiệp vụ. 75% là mức tiến độ tự đánh giá, dựa trên 3/4 hạng mục đã có minh chứng gồm khung HTML, CSS dùng chung và phép đo responsive. Nghiệm thu trạng thái và minh chứng từng thành viên còn mở. Đây là cách ước lượng nội bộ.


## Tích hợp và phân công

[PR #1](https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/pull/1) đã merge vào dev tại [8d78cc4](https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/commit/8d78cc415fbb7e7d68be5c5a28a7cf97c85167e2). Codex rà soát mẫu luồng xác thực, phân quyền, tệp được theo dõi và chạy 270/270 ca Node đạt tại 3b4ced1. Cây mã sau merge giống bản đã kiểm. GitHub chưa ghi nhận review độc lập ở thời điểm kiểm tra trước merge.

Ba thẻ Cần làm, hạn 20/12/2026, đã được tạo trên Vietcodedi. Tên nhánh dưới đây dành cho từng thành viên tự tạo từ dev.

| Thẻ | Thành viên | Phạm vi | Nhánh dự kiến |
|---|---|---|---|
| LF-M2-01 | NGUYỄN HOÀ ĐÔNG | G01–G03, S01–S05, đăng ký và luồng học | feature/sv1-student-responsive |
| LF-M2-02 | PHAM XUAN PHU | T01–T05, bảng lớp và biểu mẫu giảng viên | feature/sv2-teacher-responsive |
| LF-M2-03 | NGUYEN ANH DUONG | A01–A03, menu di động và bàn phím | feature/sv3-admin-responsive |

## Tính năng mở rộng

- Bản tích hợp có học thử với Lumi, kiểm tra đầu vào, lộ trình cá nhân, từ điển, luyện đọc và ngữ pháp. Video hỗ trợ phụ đề Anh–Việt, lặp câu và chép chính tả.
- Bản máy chủ Node.js dùng SQLite cho tài khoản và dữ liệu dùng chung. Xử lý phụ đề cục bộ cần công cụ video và mô hình tương ứng. Tính năng AI bên ngoài cần cấu hình riêng.
- PR #2 từ feature/lf-m2-integration tích hợp phần luyện IPA có sẵn của dự án, âm thanh mẫu, theo dõi tiến độ và API nhận dạng. Âm mẫu dự phòng do eSpeak NG tạo. Đã chuyển bốn chỗ định kiểu trực tiếp của giao diện khách và chọn vai trò sang CSS chung. Bộ kiểm thử sau tích hợp đạt 275/275. Cần kiểm tra thêm micro, nhận dạng và các dịch vụ bên ngoài trên thiết bị thật.

## Minh chứng còn thiếu

Cần xác nhận quyền xem thiết kế, hoàn thiện mobile, prototype, state, tiếp tục rà CSS inline trong các module khác và lưu PR của từng thành viên. Mỗi thành viên tự quay OBS cho từng màn được duyệt, giải thích và sửa trực tiếp, đính kèm commit thực tế.

## Rà soát PR #2

Codex đã kiểm tra xử lý lượt IPA trùng, điều kiện đồng ý gửi bản thu, giới hạn thời lượng và phương án nhập tay khi thiếu Whisper. 275/275 ca Node đạt trên 259c6ee. Chưa ghi nhận review độc lập của thành viên trên GitHub tại thời điểm rà soát.
