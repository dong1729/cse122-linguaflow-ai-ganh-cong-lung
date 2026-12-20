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

## Đối chiếu lại cho PR #5

Thử trực tiếp với tài khoản tạm, tách khỏi kho nhóm. Bản mã thực thi được kiểm tra lại từ Git là `cb9588d`. Mô hình của máy chạy không nằm trong Git. Đường dẫn tính từ thư mục chạy Campus.

|Tình huống|Kết quả và bằng chứng|
|---|---|
|Môi trường macOS|Node 24.22.0 tại /usr/local/bin/node, FFmpeg và FFprobe tại /opt/homebrew/bin, Cốc Cốc tại /Applications/CocCoc.app/Contents/MacOS/CocCoc. LF_VIDEO_TOOLS trỏ tới local-data/video-tools, Python 3.13.8. LF_VI_TOOLS mặc định là thư mục vi bên trong.|
|Kiểm tra mô hình|SHA-256 tệp ggml-base.en.bin khớp setup-video.sh. Tệp translate-en_vi-1_9.argosmodel khớp setup-vietnamese.sh. Đã thử chạy bộ dịch được giải nén.|
|Nguồn công khai|Bộ đọc captions.py trả 109 đoạn cho [video BBC mẫu](https://www.youtube.com/watch?v=f2FlKi3GNvQ). Chỉ xác nhận video đó ở lần thử này. media-fallback mô phỏng phản hồi 422 để thử đường nhập tay.|
|Video riêng tư|studio-acceptance thử MP4 kèm phụ đề nhúng, thiếu track tiếng và âm thanh im lặng. Chạy cả có và thiếu mô hình. Thử đọc video khác chủ trả 404.|
|Mất kết nối, bản dịch trả chậm|offline và subtitle-retry chạy Whisper thật trên MP4 mẫu rồi xử lý 4 đoạn. Khi mất mạng, thử lại giữ bản sửa. Nếu câu gốc đã đổi, kết quả cũ không điền vào ô. media-fallback mô phỏng TimeoutError, thiếu bộ dịch và nhập nghĩa tay.|
|Xem trước và lưu|Tệp VTT có tên tiếng Việt và nội dung nhập tay lưu được sau khi duyệt. Câu thiếu mốc bị chặn. Thử xuất và nhập SRT, giữ nghĩa và câu sửa. Mất phản hồi sau lưu MP4 hoặc YouTube không tạo hai bài khi dùng lại mã lưu.|
|Mất phản hồi lưu bài thi thử|exam-session kiểm tra lưu lại đúng gói và sửa tiếp trước khi nối lại. Khi đổi tài khoản, bản nháp của người cũ không hiện với người mới. Tải lại sau khi máy chủ nhận bài trả đúng biên nhận.|
|Hạn nộp|exams.test.mjs thử trước 1 ms, đúng hạn và sau hạn. Đồng hồ, lời giải và lượt do máy chủ quản lý. classroom thử lệch thời gian thiết bị 7 ngày, giao diện vẫn nhận bài hợp lệ.|
|AI tùy chọn|FreeLLMAPI qua cổng cục bộ trả dữ liệu hợp lệ cho một câu viết tự tạo và hai câu phụ đề mẫu về lịch học. Gợi ý sửa walk thành walks và dịch Friday thành thứ Sáu. Không gửi tệp video hay bài nộp của nhóm. Đây là kiểm tra mẫu, không xác nhận chất lượng mọi đầu ra.|

Chỉ giả lập ngắt mạng trình duyệt hoặc chặn yêu cầu bên ngoài của trình duyệt. Chưa ngắt đường Internet của cả máy chạy máy chủ. Nhận dạng và dịch cục bộ vẫn cần trình duyệt kết nối tới Node. Sau lỗi hãy giữ trang mở, đối chiếu biên nhận, dùng nút thử lại và xuất SRT trước khi đổi nguồn. Nếu thiếu công cụ, xem [hướng dẫn cài](../../DOC-TRUOC.txt).
