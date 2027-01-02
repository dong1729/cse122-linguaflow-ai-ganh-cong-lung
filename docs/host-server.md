# LinguaFlow trên máy chủ riêng

Bản trình duyệt giữ buổi học ở từng thiết bị. Để dùng đăng nhập thật, lưu bài giao, chấm trả, xử lý MP4 và đồng bộ tiến độ giữa các máy, triển khai gói Node sau. Không đưa thư mục dự án, local-data, hồ sơ Codex, bản sao lưu, mật khẩu hoặc khóa AI lên máy chủ. Gói xuất mới không chứa người dùng và kết quả học mẫu.

## Chọn nơi chạy

Ưu tiên [Railway với Dockerfile](https://docs.railway.com/builds/dockerfiles) và một [volume lâu dài](https://docs.railway.com/volumes) tại `/data`. Một dịch vụ, một vùng, **một replica**. Mỗi tiến trình giữ một phần trạng thái video trong bộ nhớ, SQLite và tệp riêng phải đi cùng nhau. Nên thử 2 GB RAM với một việc Whisper một lúc, đo thực tế rồi điều chỉnh. Đây là ước lượng. Xem [giá](https://railway.com/pricing) và [cách tính tiền](https://docs.railway.com/pricing/plans) trước khi đăng ký. Hobby tối thiểu 5 USD/tháng gồm 5 USD sử dụng, có thể phát sinh thêm tiền CPU, RAM, ổ, truyền dữ liệu và sao lưu. Thiết lập cảnh báo và giới hạn chi tiêu trong tài khoản trước khi chia sẻ.

Phương án thay thế là [Render với persistent disk](https://render.com/docs/disks) gắn đúng `/data` trên dịch vụ Docker trả phí hoặc VPS Linux do bạn đã quản lý. Cần HTTPS, tài nguyên Whisper và đĩa bền vững. Máy chủ từ xa không thể tự sử dụng dịch vụ tại 127.0.0.1 trên Mac.

## Xuất gói và thử trên máy riêng

Dùng Node 24 ở thư mục dự án. Các lệnh xuất luôn yêu cầu thư mục đích mới.

```sh
OUT="$(mktemp -d)/linguaflow"
node scripts/build-server.mjs "$OUT"
cd "$OUT"
docker build -t linguaflow-server:local .
docker volume create linguaflow-trial
docker run --name lf-trial --rm -p 127.0.0.1:5179:5179 -v linguaflow-trial:/data linguaflow-server:local
```

Kiểm tra `http://127.0.0.1:5179/api/health`. Cookie bản Docker chỉ hoạt động qua HTTPS hoặc ngữ cảnh localhost được trình duyệt tin cậy. Có thể thử trực tiếp bằng Node, giữ thư mục dữ liệu thử tách biệt.

```sh
export VIDEO_DATA_DIR="$(mktemp -d)"
HOST=127.0.0.1 PORT=5188 node server.js
```

Bản Node chạy trực tiếp cần FFmpeg, FFprobe và `PYTHON=python3 sh scripts/setup-video.sh` để nhận dạng giọng nói. Chạy thiết lập trong cùng môi trường với `LF_VIDEO_TOOLS` trỏ đến một thư mục công cụ riêng. Ảnh Docker cài sẵn FFmpeg, eSpeak NG, môi trường Python 3.11 và Whisper base.en kiểm SHA-256 lúc build. Kho dữ liệu dùng thư mục riêng để gắn ổ không che mất mô hình.

## Địa chỉ khách, bộ nhớ đệm và nhật ký

- **`LF_PROXY_HOPS`** là số lớp proxy đứng trước Node. Khi `LF_HOSTED=1`, mặc định là 1, đúng với một Caddy, Nginx hoặc Railway. Có thêm một lớp như Cloudflare thì đặt 2. Đặt sai thì cả lớp có thể bị tính chung một địa chỉ. Không mở cổng Node trực tiếp ra Internet, vì khi đó khách tự khai được địa chỉ.
- **Đăng nhập** giới hạn 10 lần sai cho mỗi tài khoản và 150 lần cho mỗi địa chỉ trong 10 phút. AI học thử giới hạn 30 lượt mỗi giờ cho mỗi địa chỉ.
- **Nén và bộ nhớ đệm** do Node xử lý, proxy không cần cấu hình thêm. JavaScript và CSS có mã nội dung trong địa chỉ (`?v=`) nên được giữ lâu, bản mới tự đổi mã. Ảnh và video được giữ 1 giờ rồi làm mới. Dữ liệu theo tài khoản luôn hỏi lại máy chủ.
- **Nhật ký lỗi** là dòng có `"level":"error"`, chỉ gồm mã yêu cầu, loại lỗi và vị trí trong mã. Xem bằng `docker logs`.

## Đưa lên Railway

1. Mở một dự án riêng trong tài khoản đã chọn gói, tạo dịch vụ trống. Trong dịch vụ gắn volume tại `/data` trước lần chạy đầu, kiểm tra giới hạn và vùng. Máy chủ từ chối chạy nếu thiếu volume. Không gắn vào `/app`. Để nguyên lệnh Docker. Dùng cổng động `PORT`, [health check](https://docs.railway.com/deployments/healthchecks) tại `/api/health`. Dùng 1 replica.
2. Trong Variables đặt `LF_SIGNUP_CODE` thành mã riêng ngẫu nhiên 8–128 ký tự cho đợt mời thử. Bỏ biến này sẽ cho đăng ký học viên tự do. Không dùng mã quản trị làm mã mời. Gói Docker mặc định `HOST=0.0.0.0`, `LF_HOSTED=1`, `COOKIE_SECURE=1`, `VIDEO_DATA_DIR=/data/linguaflow`, `LF_VIDEO_TOOLS=/opt/video-tools`. Không đặt `LF_USE_CODEX_KEY`.
3. Nếu dùng AI, đặt đồng thời `LF_AI_BASE_URL` là URL HTTPS của dịch vụ tương thích Chat Completions đến hết `/v1`, `LF_AI_MODEL` là ID thực, `LF_AI_KEY` là khóa hạn mức riêng. Bỏ cả ba để dùng gợi ý cục bộ. Với Gemini và Groq, chỉ cần đặt `LF_GEMINI_KEY` và `LF_GROQ_KEY`, xem [Tính năng AI](ai-features.md). Không chuyển khóa từ Mac. Máy chủ chỉ có thể gọi dịch vụ đã cấu hình khi người dùng đồng ý. Kiểm tra điều khoản xử lý dữ liệu của dịch vụ trước khi bật.
4. Đứng **bên trong gói xuất đã giải nén**, dùng CLI Railway đã cài, `railway login`, `railway link` chọn đúng dự án, môi trường, dịch vụ. Xác nhận bằng `railway status`. Dùng [railway up](https://docs.railway.com/cli/up) để tải riêng gói đã lọc. Không chạy lệnh tải ở thư mục nguồn. Theo dõi nhật ký, kiểm tra health check xanh. Trong phần mạng của dịch vụ, tạo miền HTTPS. Với triển khai riêng lần đầu, giới hạn người được mời cho tới khi hoàn tất bước 6.
5. Tạo quản trị viên từ [railway ssh](https://docs.railway.com/cli/ssh) trong đúng dịch vụ sau khi đăng ký khóa SSH với nền tảng. Dùng shell Bash, tránh ghi mật khẩu trong lịch sử. Trên Docker local có thể dùng `docker exec -it lf-trial bash`. Tạo giảng viên từ màn Quản lý tài khoản. Không để mật khẩu quản trị trong Variables dài hạn.

```bash
cd /app
read -rp "Email quản trị " LF_ADMIN_EMAIL
read -rsp "Mật khẩu mới " LF_ADMIN_PASSWORD
echo
export LF_ADMIN_EMAIL LF_ADMIN_PASSWORD
gosu node node scripts/create-admin.mjs
unset LF_ADMIN_PASSWORD LF_ADMIN_EMAIL
```

6. Kiểm tra `/api/health` trả 200. Đăng nhập quản trị, bấm **Kiểm tra máy chủ**. Kiểm tra quyền ghi, ổ còn trống, FFmpeg, giọng mẫu và Whisper. Tạo học viên, lưu mục tiêu, mở trên trình duyệt thứ hai, tải MP4 ngắn do mình sở hữu, tạo bài và xem phụ đề. Tài khoản khác không mở được tệp. Khởi động lại dịch vụ rồi thử lại dữ liệu. Chỉ gửi URL HTTPS cho nhóm sau các bước này. Phụ đề YouTube còn tùy kênh và quyền truy cập từ địa chỉ máy chủ. Luôn có phương án nhập SRT/VTT. Micro và giọng trình duyệt phụ thuộc thiết bị.

## Bảo toàn dữ liệu và quay lui

Bật [sao lưu volume](https://docs.railway.com/volumes/backups) trước khi nhận người dùng. Luôn giữ bản chụp trước thay đổi lược đồ, thử phục hồi riêng. Bản sao volume có cả phiên đăng nhập và thông tin riêng, chỉ cấp quyền cho người vận hành. Giữ riêng bản mã nguồn đã chạy tốt. Nếu dùng bản sao tệp, tạm dừng ghi và chạy trong shell có quyền đọc ổ, ghi tới **đích riêng tư mới**. Lệnh kiểm toàn vẹn hai tệp SQLite, video-learning.json và toàn bộ video tham chiếu, lập SHA-256, loại phiên ở bản sao. Không xóa dữ liệu gốc và không ghi đè thư mục đang dùng.

```sh
node scripts/backup.mjs save "$VIDEO_DATA_DIR" /path/to/private/new-snapshot
node scripts/backup.mjs restore /path/to/private/new-snapshot /path/to/private/new-check
```

Đưa bản sao đã mã hóa ra ngoài ổ dịch vụ theo chính sách nội bộ. Kiểm tra bằng bản Node và thư mục sao lưu phục hồi, đăng nhập lại, kiểm số bản ghi, bài đã giao, ví và video. Chỉ sau khi đối chiếu mới chuyển dịch vụ sang ổ khôi phục. Khi quay lại phiên bản cũ cần dùng cả mã và bản sao dữ liệu tương ứng, tránh chạy mã cũ trực tiếp trên dữ liệu đã nâng cấp.
