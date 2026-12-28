# Học bằng video, luyện nghe và đổi quà

## Dùng nhanh

1. Mở LinguaFlow ở địa chỉ [127.0.0.1 cổng 5179](http://127.0.0.1:5179). Chọn **Bắt đầu học** để tạo tài khoản sinh viên hoặc đăng nhập bằng tài khoản có sẵn trên máy chủ này.
2. Chọn **Học qua video → Thử video mẫu**. Mẫu Campus study routine dài khoảng 14 giây. Nếu có Whisper, hệ thống nghe âm thanh tiếng Anh ngay trên máy chạy LinguaFlow.
3. Kiểm tra mốc bắt đầu, kết thúc và lời thoại. Bấm ▶ để nghe lại câu. Có thể thêm nghĩa tiếng Việt, bỏ một câu hoặc chọn **Phân tích lại**. Nút **Tải SRT** xuất lời tiếng Anh kèm thời gian.
4. Mở **Xem thử bài tập**. Nếu đồng ý với nội dung, chọn **Lưu và vào học**. Đóng trình chỉnh sửa sẽ bỏ bản tạm.
5. Trong trình học, chọn một từ khóa hoặc mốc câu để tua, thay đổi tốc độ hay bật lặp. Dùng các tab phụ đề, nói nhại, chính tả và điền từ. Chọn một từ trong phụ đề để tra và lưu. Mở **Kiểm tra mức độ hiểu** để làm bài. Điều kiện hoàn thành là xem ít nhất 80% thời lượng và làm đúng toàn bộ bài tập. Có thể quay lại mục **Bài học đã tạo** để học tiếp hoặc xóa bài.

## Dùng nội dung của bạn

- Chọn **Tạo bài từ video**. Với tệp MP4/WebM, giới hạn là 100 MB và 10 phút mỗi tệp. Máy chủ ưu tiên phụ đề chữ tiếng Anh nhúng, sau đó dùng Whisper base.en khi có âm thanh. Nên dùng MP4 H.264/AAC cho khả năng phát trên nhiều trình duyệt.
- Với YouTube, dán URL HTTPS. Chế độ tự động chỉ yêu cầu phụ đề tiếng Anh công khai bằng mã video. Giới hạn truy cập, thiếu phụ đề hoặc chặn nhúng có thể làm việc đọc hoặc phát thất bại. Có thể mở video gốc và tự nhập SRT/VTT. Mốc cuối được dùng để ước tính thời lượng YouTube nếu không có thời lượng do người học khai báo.
- Có thể chọn **Nhập phụ đề SRT / VTT** với tệp UTF-8 hoặc dán văn bản kèm thời gian. Một bài có tối đa 500 đoạn sau khi chuẩn hóa. Với YouTube, thời lượng tối đa 2 giờ. Chỉ dùng nội dung có quyền sử dụng.
- Bản tạm lưu ngoài thư mục tệp công khai, hết hạn sau 1 giờ và được dọn theo chu kỳ 15 phút khi máy chủ chạy. Mỗi tài khoản được giữ tối đa 20 video tải lên, gồm bản tạm, và 60 bài đã tạo. Khi xóa bài, từ đã lưu vào sổ từ và nhật ký hoạt động vẫn được giữ.
- Nếu lời thoại sai, hãy sửa trước khi lưu. Tốc độ được tính bằng số từ chia thời lượng các đoạn lời thoại. Mức A2, B1 hoặc B2 ước lượng từ tốc độ và tỷ lệ từ dài, không phải kết quả đánh giá CEFR. Từ khóa xếp theo tần suất rồi độ dài sau khi loại một số từ chức năng. Câu hỏi điền từ và nhận biết lấy đáp án trực tiếp từ phụ đề.

## Dùng AI tùy chọn

Trong phần xem trước, mở **Dịch và tạo câu hỏi đọc hiểu với AI**, chọn nhóm tối đa 10 câu và xác nhận trước khi gửi. LinguaFlow chỉ gửi phần văn bản tiếng Anh đã chọn, tối đa 3.000 ký tự mỗi lượt. FreeLLMAPI có thể chuyển văn bản tới nhà cung cấp bên ngoài. Không đưa nội dung nhạy cảm vào phần này. Có thể tự nhập nghĩa và dùng bộ câu hỏi cơ bản khi dịch vụ bận.

Mô hình được dùng là `nvidia/nemotron-3.5-lightning:free` qua `http://127.0.0.1:31415/v1/chat/completions`. Khả năng truy cập và hạn mức tùy nhà cung cấp. Đọc lại từng bản dịch, chọn đáp án đúng, xác nhận nếu muốn thêm câu hỏi rồi chọn **Áp dụng bản dịch**. Mỗi bài giữ tối đa một câu hỏi AI được chọn. Cảnh báo về thứ trong tuần chỉ hỗ trợ soát lỗi. Mô hình vẫn có thể dịch sai nghĩa, tên riêng hoặc phủ định.

## Luyện nghe và lộ trình

- **Luyện nghe** có bộ lọc theo chủ đề và trình độ, dạng thẻ hoặc danh sách, chọn bài ngẫu nhiên và ôn lại câu có độ chính xác thấp nhất ở lần gần nhất. Chế độ chép từng câu dùng giọng tổng hợp của trình duyệt. Khi đang làm bài, **Alt + R** phát lại, **Ctrl/⌘ + Enter** kiểm tra.
- Tab [DailyDictation](https://dailydictation.com/exercises) mở các chuyên mục tại trang gốc trong thẻ mới. Tài khoản, dữ liệu học và điểm trên hai trang độc lập.
- **Lộ trình cá nhân hóa** có năm chặng, mười ba bước và chế độ 3D có thể tắt. Các lượt tự học trong lộ trình chỉ tăng bước khi khớp kỹ năng đang chờ. Bài luyện tự do ở kho nghe riêng không tự mở chặng. Bài viết tự luyện tách khỏi bài giao và điểm giảng viên.
- **Phần thưởng** cho phép nhận xu từng nhiệm vụ hoặc nhận tất cả, đổi và tháo nền hoặc khung avatar, xem 20 giao dịch gần nhất. Xu được lưu theo tài khoản. Nhiệm vụ ngày và tuần tính theo giờ Việt Nam. Các lượt luyện tập do ứng dụng gửi lên, chỉ phù hợp đổi vật phẩm ảo trong bản học thử.

## Khởi chạy lại trên máy Mac

Từ thư mục dự án dùng Node.js có `node:sqlite`. Bản đã kiểm thử dùng Node 24, Python 3.13, FFmpeg và FFprobe.

```sh
npm run setup:video
npm run start:ai
```

Chỉ cần chạy lệnh cài công cụ lần đầu hoặc sau khi chuyển thư mục làm hỏng môi trường Python. Mô hình Whisper khoảng 148 MB. Trên máy đã cài, chỉ cần lệnh khởi chạy. Dùng `npm start` để chạy không đọc cấu hình Codex. Với `npm run start:ai`, nếu biến môi trường `FREELLMAPI_API_KEY` chưa có, máy chủ đọc đúng biến này từ `~/.codex/.env` khi có yêu cầu gợi ý AI. Khóa không được đưa vào mã giao diện. Giữ FreeLLMAPI chạy nếu muốn dùng gợi ý.

Dữ liệu nằm trong `local-data/` gồm cơ sở dữ liệu tài khoản, tiến độ, ví, bài học và tệp video. Không đưa thư mục này lên Git hay máy chủ tĩnh. Tính năng của máy chủ cần chạy bằng Node. Một số tùy chọn cá nhân, lịch, bản nháp tại giao diện và trạng thái trình phát vẫn dùng bộ nhớ trình duyệt. Bản này dành cho sử dụng cục bộ. Chưa kiểm thử vận hành công khai hoặc tải lớn.
