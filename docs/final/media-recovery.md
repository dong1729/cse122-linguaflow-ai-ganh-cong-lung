# Kiểm tra video và mất kết nối · 20/12/2026

Nền dev 933ba9b và thay đổi cục bộ. macOS, Node 24, Cốc Cốc, kho thử SQLite tạm cho kiểm thử trình duyệt. Bộ nhận dạng và dịch được cài ở local-data/video-tools trên máy thực hiện. Các mô hình không đi kèm source.

| Phép thử | Quan sát | Kết luận |
|---|---|---|
| Trạng thái máy chủ 5207 | API báo Whisper, dịch Việt, FFprobe, phụ đề nhúng và bộ đọc YouTube sẵn sàng | Đạt kiểm tra cài đặt |
| MP4 lesson-1 chỉ có hình và âm thanh | Whisper tạo 4 đoạn. Đoạn đầu 0–3,36 giây là “I study in the library after class.” | Đạt nhận dạng mẫu |
| Dịch bốn đoạn | Trả về bốn bản dịch. Dòng đầu là “Tôi học ở thư viện sau giờ học.” | Đạt xử lý mẫu, chưa đánh giá độ chính xác toàn bộ |
| Ngắt kết nối khi gọi dịch | Cốc Cốc hiện nút thử lại. Sau khi nối lại, 4 ô có nội dung, giữ câu đầu sửa tay | Đạt |
| Chọn đáp án khi ngoại tuyến | Hiện trạng thái chưa đồng bộ và giữ nháp. Sau khi kết nối và tải lại, đáp án vẫn được chọn | Đạt |
| Nhấn nộp khi ngoại tuyến | Chưa hiện điểm. Sau khi kết nối, trang kết quả mở và API chỉ có một lượt | Đạt |
| Mô phỏng trình duyệt hết dung lượng | Hiện cảnh báo không lưu được bản nháp, giữ lựa chọn trên trang và đồng bộ khi kết nối lại | Đạt |
| Máy chủ nhận bài nhưng trình duyệt mất phản hồi | Không báo điểm trước xác nhận. Thử lại cho đúng hai kết quả sau hai lượt thi | Đạt |

Chạy lại với lệnh trong mục 9 của master prompt. Mẫu thử mô phỏng ngắt mạng trình duyệt và không sửa cấu hình mạng của máy. Cần kiểm tra thêm trên Windows, nhiều giọng nói và kết nối di động thực tế. Tính năng dùng mô hình trên máy chủ vẫn cần kết nối từ trình duyệt đến máy chủ đó.
