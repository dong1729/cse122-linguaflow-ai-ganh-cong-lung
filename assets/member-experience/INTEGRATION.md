# Trải nghiệm cá nhân hóa của thành viên

Mã nguồn này được lấy từ `btlweb-main.zip` do người dùng cung cấp, lưu trong `assets/member-experience/` và nối vào điều hướng sinh viên qua `pages/student-personal-learning.html`. Không ghi đè các màn hình/Mock API hiện hữu.

## Thành phần được đưa vào

- Landing giới thiệu trải nghiệm, onboarding 5 bước và kiểm tra đầu vào.
- Dashboard cá nhân, lộ trình, lịch học và phần thưởng.
- Các module nghe, nói, phát âm, đọc, viết, hội thoại mô phỏng, thẻ từ, ngữ pháp, từ điển, luyện đề, phòng tự học và hồ sơ.
- Bộ token/theme 4 nhóm tuổi, ảnh Lumi/cafe/du lịch, CSS responsive và tài liệu thiết kế/chức năng gốc.

## Cầu nối và dữ liệu

- Trang chỉ mở cho phiên sinh viên hợp lệ trong `sessionStorage` của ứng dụng chính; không tự cấp vai trò.
- Tên và CEFR hiện tại được dùng để khởi tạo hồ sơ trải nghiệm lần đầu.
- Lượt hoàn thành mới đi qua `js/learning/member-progress.js` tới `progressLogs`. XP, lịch học, phần thưởng và hồ sơ tự học vẫn lưu theo tài khoản ở `linguaflow.member.v1:<id>`. Các số liệu mẫu sẵn có ở source không được chép vào nhật ký chung.
- Sidebar/topbar có liên kết quay lại dashboard chính. Chức năng tương đồng giữa hai ứng dụng vẫn được giữ riêng để tránh âm thầm ghi đè dữ liệu cũ.

## Nguồn và giới hạn

`README.md`, `docs/`, `design/` giữ lại tài liệu bàn giao trong ZIP. README gốc ghi rõ đây là frontend demo, không có backend; hội thoại AI và một số điểm đánh giá chỉ mô phỏng/heuristic. Chưa thay thế bằng xác thực backend hay AI thật. Ảnh trong `img/` lấy từ bản nén `assets/img/`; thư mục ảnh gốc lớn `vibe_images/` không được sao chép.

## Cập nhật học liệu chung

Chạy `node scripts/export-member-catalog.mjs` để xuất dữ liệu mẫu đã chọn từ source. `importMemberCatalog` nhập vào kho lần đầu, cấp ID mới và giữ bản ghi người dùng. Tính năng hội thoại và chấm bài của khu tự học dùng mô phỏng. Thiết lập lộ trình dùng mục tiêu, trình độ, sở thích và thời gian.
