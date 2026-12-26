> Cập nhật ngày 05/12/2026. Khi chạy bằng Node, đăng nhập dùng cookie máy chủ, API video cá nhân xác minh chủ sở hữu và kho kênh dùng SQLite. Xem hướng dẫn hiện hành trong [README](../README.md#đăng-nhập-và-thử-kho-kênh-trên-hai-thiết-bị). Nội dung về xác thực demo bên dưới mô tả phiên bản trước.

# Backend Học qua video (bản cục bộ)

## Chạy

Yêu cầu Node.js; không cần cài package:

```sh
npm start
```

Mở `http://127.0.0.1:5179`. Tắt bằng `Ctrl+C`. Tệp `local-data/video-learning.json` được tạo tự động và đã nằm trong `.gitignore`. Để đổi thư mục lưu:

```sh
VIDEO_DATA_DIR=/duong/dan/du-lieu npm start
```

## API

- `GET /api/health`: trạng thái tiến trình backend.
- `POST /api/video/sync`: gộp thư viện video YouTube cá nhân và tiến độ của tài khoản demo; trả về bản ghi đã lưu để hydrate Mock API/LocalStorage.
- `DELETE /api/video/library/:youtubeId?userId=:id`: xóa video khỏi thư viện cá nhân.

Định dạng lưu có `version`, `library`, `progress`; mỗi dòng tách theo `studentId` cùng khóa tự nhiên `youtubeId` hoặc `lessonId`. Server ghi JSON tạm rồi đổi tên để tránh tệp dở dang khi ghi. Giới hạn payload là 1 MB, tối đa 500 video/tiến độ mỗi lần sync, ID YouTube 11 ký tự và thời lượng tiến độ tối đa 2 giờ.

## Đồng bộ và fallback

Khi mở trang Học qua video, adapter gửi các dòng LocalStorage hiện tại lên server, server gộp theo thời gian `updatedAt`, sau đó adapter nhập bản trả về vào Mock API. Tiến độ cũng đồng bộ khi lưu, bookmark hoặc thêm video. Nếu API tắt/lỗi hay trang được phục vụ bằng static server, giao diện tiếp tục dùng Mock API/LocalStorage và báo rõ trạng thái kết nối. Dữ liệu cũ không bị xóa khi migrate.

## Giới hạn

Đây là backend JSON cục bộ cho prototype, chỉ lắng nghe `127.0.0.1`. ID người dùng do frontend gửi lên và các role hiện là demo, không có xác thực/phân quyền máy chủ, khóa liên tiến trình hoặc cơ sở dữ liệu nhiều người dùng. Không đưa server trực tiếp lên Internet. Để đồng bộ thực qua người dùng/thiết bị, cần thêm đăng nhập server-side, kiểm tra quyền sở hữu từ session, cơ sở dữ liệu giao dịch và backup/migration. Metadata/phụ đề YouTube chưa được phân tích hoặc tải xuống.
