# Kiểm chứng module video — 02/12/2026

## Kiểm tra tự động

- `npm test`: **30/30 pass** (24 kiểm tra cũ + 6 nhóm video). Video bao phủ migration idempotent/giữ sửa cũ/xung đột ID, URL và validation timeline/câu hỏi, loại credit khi seek/pause/lặp, tách SV, không cộng phút trùng, chỉ hoàn thành khi đủ xem và bài tập, chấm thiếu/chuẩn hóa đáp án, Mock API persistence/archive/delete guard/lỗi ghi nguyên tử.
- `python3 scripts/check-milestone-one.py`: **PASS** sau cập nhật: 16 core, 32 SVG/thẻ, lịch/phụ thuộc và link hợp lệ.
- 3 MP4 dùng `ffprobe` xác nhận có H.264 video/AAC audio và duration khớp JSON trong sai số dưới 1 giây; `ffmpeg -v error -i <file> -f null -` giải mã hết cả ba không báo lỗi. Thời lượng thực khoảng 14.13s / 17.13s / 18.80s; file khoảng 187/236/252KB.
- Hai db.json giữ cùng dữ liệu, runtime snapshot được cập nhật qua adaptCurriculum. Nội dung gốc của mười entity được giữ; thêm videoLessons/videoProgress/videoCatalogVersion.

Hai lỗi phát hiện và đã sửa bằng test: topicId seed ban đầu không khớp catalog (sửa 101/102/104); `undefined === undefined` có thể coi bài tập chưa làm là đạt (thêm total > 0). Không giữ trạng thái hoàn thành giả này trong seed vì videoProgress mẫu rỗng.

## Quan sát trực tiếp trên Cốc Cốc

- Đọc được thư viện Studee và một trang bài học đã mở, gồm screenshot hai cột video/transcript và accessibility controls. Không thực hiện tác vụ tài khoản/nhập video trên Studee.
- Mở tab mới tới `http://localhost:5179/pages/student-video.html`; route guard yêu cầu tài khoản SV.
- Chọn Nguyễn Hoà Đông demo, dashboard hiện liên kết video; mở sidebar Học qua video, thấy đủ ba bài với tên/chủ đề/thời lượng.
- Mở Campus study routine: thấy video tải metadata, transcript bốn câu EN/VI/mốc, bài MCQ+gap, nút lưu tiến độ và toggle dịch.
- Bấm Phát: Cốc Cốc báo phát âm thanh, nút chuyển Tạm dừng, video hiện slide, cue đầu nhấn mạnh và có trạng thái “Đã lưu tiến độ”. Đây chưa phải xác nhận xem hết/hoàn thành.
- Screenshot dark mode cho thấy nền cue ban đầu quá sáng; CSS đã đổi sang nền tối và chữ sáng. Bản sửa này chưa chụp lại để đo tương phản.

## Phần chưa kiểm chứng bằng UI

Người dùng chuyển qua tab khác trong lúc kiểm tra; dừng thao tác native để không giành điều khiển. Chưa hoàn tất walkthrough tra/lưu từ, chấm/reload/hoàn thành, CRUD/preview giảng viên, đồng bộ hai tab hoặc mobile 390px bằng UI. Những logic được unit/API test không được nhận là đã thao tác UI thành công. Cần nhóm chạy checklist ở video-learning.md trước nghiệm thu.

Chưa kiểm tra trình duyệt khác, URL media ngoài, mất điện/đóng tab đột ngột, chế độ offline toàn ứng dụng hoặc chất lượng IPA/CEFR bởi chuyên gia. CSS responsive đã viết nhưng chưa có ảnh mobile. Không có LLM API/AI mới; không sao chép nội dung video/phụ đề Studee. Chưa tạo commit, nhánh, PR, frame Figma hoặc video OBS.

## Kết quả kiểm tra hồ sơ sau cập nhật

`python3 scripts/check-milestone-one.py` — **PASS** ở lượt chạy cuối. Bộ kiểm tra chỉ xác minh 16 core, màn video ghi riêng là mở rộng, không tăng số core.

## 02/12/2026 · Kiểm thử đầu cuối YouTube trên Cốc Cốc

- Bản cục bộ chạy tại http://127.0.0.1:5179. Giảng viên demo Nguyễn Thu Hà tạo một bài A2, nguồn YouTube ID M7lc1UVf-VE, thời lượng 1.344 giây, hai mốc thử và một câu trắc nghiệm. Chọn Công bố và nhận “Đã lưu bài video”.
- Đổi sang sinh viên demo Trần Minh Anh, tìm “Vocabulary” trong Học qua video. Bài thử xuất hiện với 0%. Tên được lưu hiển thị là “ouTube Player Vocabulary” do lượt nhập liệu thử thiếu ký tự đầu. Hai mốc dùng ghi chú từ vựng để thử điều khiển phát.
- Bấm Nghe câu 2 tại mốc 00:20. YouTube phát và hiển thị 00:22 khi đọc giao diện. Chọn Vimeo hiện phản hồi chưa đúng. Chọn YouTube và nộp cho kết quả 1/1, tiến độ xem 1%.
- Sau khi lưu và tải lại, thẻ vẫn hiện 1% và Học tiếp. Mở lại thấy “Kết quả đã lưu: 1/1”. Khung phát nhận mốc 32 giây, bấm phát tiếp và thấy 34 giây rồi tạm dừng.
- Bài mẫu và tiến độ lưu trong LocalStorage ở địa chỉ trên. Ngưỡng 80% để hoàn thành bài chưa được chạy tới trong lượt này.
