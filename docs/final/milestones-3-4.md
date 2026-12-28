# LinguaFlow · BTL-07 · Báo cáo ngày 28/12/2026

Lớp CSE122-67TTNT02 · AI Gánh Còng Lưng. Tỷ lệ dưới đây là ước lượng tiến độ, không phải điểm chấm.

## Mốc 3 · 95%

Bản dev ca3ee0e có 16 màn hình cốt lõi theo bốn vai trò, dữ liệu demo, tìm kiếm, lọc và CRUD. [Bộ kiểm thử](../../tests/app.test.mjs) kiểm tra tham chiếu dữ liệu, lưu qua lần tải lại và chặn xóa khi còn liên kết. Ca mới ghi hai lần cùng cặp sinh viên và bài tập, chấm điểm rồi đọc lại. Chỉ còn một bài của cặp đó, giữ nội dung mới, điểm và nhận xét. Các bài khác giữ nguyên.

Chạy Node 24.22.0 với `npm test` trong bản sao sạch trước và sau khi thêm ca mới. Lần đầu đạt 288/289, lần sau 289/290. Cả hai lần, tests/hosted.test.mjs gặp EPERM khi listen 127.0.0.1. Cần chạy lại `node --test tests/hosted.test.mjs` trên máy cho mở cổng. Kết quả Mock API không xác nhận phân quyền máy chủ.

## Mốc 4 · 65%

Đã mở [trang học thử](https://dong1729.github.io/cse122-linguaflow-ai-ganh-cong-lung/) bằng Cốc Cốc và thấy nút Học thử ngay. Bản tĩnh không chứng minh toàn bộ Campus chạy trực tuyến. [Biên bản ngày 20/12](report.md) và [ma trận quyền](access-matrix.md) là bằng chứng đợt trước. Xem [báo cáo AI](../ai-usage-report.md) và [nhật ký](../prompts-log.md#prompt-145).

### Nhóm tự kiểm chứng trước khi bảo vệ

1. Chạy npm start trên máy nhóm. Giảng viên giao bài, sinh viên nộp, giảng viên phản hồi, sinh viên tải lại để kiểm tra. Thử tài khoản khác và đối chiếu quyền.
2. Thử lật thẻ, mở transcript, trả lời sai quiz để đọc giải thích và kiểm tra tiến độ trên điện thoại thật.
3. Theo [phân công](../team-assignment.md), mỗi người quay một video cho mỗi màn hình mình phụ trách, có mặt và giọng nói. Đối chiếu Figma, giải thích HTML, CSS và JS, sửa nhỏ, chạy lại, ghi commit thật. Đặt tên SV1-01-...mp4, SV2-... hoặc SV3-... và kiểm tra quyền xem.
4. Chưa xác minh đủ video OBS, quyền xem thiết kế và kiểm thử thiết bị thật. Chưa xác nhận merge vào main.
