<p align="center">
  <a href="https://dong1729.github.io/cse122-linguaflow-ai-ganh-cong-lung/campus.html">
    <img src="assets/readme/campus-hero.webp" alt="LinguaFlow Campus, hệ thống học tiếng Anh với 4 vai trò. Minh họa giao diện desktop và mobile." width="1200">
  </a>
</p>

# LinguaFlow Campus

**Một lớp học tiếng Anh trên web, từ giao học liệu đến phản hồi bài nộp.** Giảng viên xây học liệu, giao và chấm bài. Sinh viên luyện từ vựng, nghe, làm quiz và theo dõi tiến độ. Quản trị viên quản lý tài khoản và danh mục.

[**Thử 4 vai trò ngay trên web**](https://dong1729.github.io/cse122-linguaflow-ai-ganh-cong-lung/campus.html) · [**Mở Campus có máy chủ**](https://linguaflow-campus-67ttnt02.onrender.com/) · [**Xem prototype Figma mobile**](https://www.figma.com/proto/k4KVjsjVuRT9DmhxkHLfgc/LinguaFlow?page-id=21-2&node-id=122-2&starting-point-node-id=122%3A2&scaling=scale-down)

`BTL-07` · `CSE122-67TTNT02` · `AI Gánh Còng Lưng` · `16 màn hình cốt lõi`

<details>
<summary><strong>▶ Xem preview 3D chuyển động</strong></summary>
<br>
<img src="assets/readme/campus-motion.gif" alt="Preview 3D chuyển động của giao diện giảng viên, sinh viên và luyện nghe trên điện thoại" width="900">
</details>

## Xem trước giao diện theo vai trò

<table>
<tr>
<td width="50%">
<strong>Khách · 3 màn</strong><br>
Tìm hiểu khóa học, dùng thử và đăng ký.<br><br>
<a href="assets/readme/guest.webp"><img src="assets/readme/guest.webp" alt="Trang chủ LinguaFlow dành cho khách" width="432"></a>
</td>
<td width="50%">
<strong>Sinh viên · 5 màn</strong><br>
Lật thẻ từ, nghe kèm transcript, giải quiz, nộp bài và xem tiến độ.<br><br>
<a href="assets/readme/student.webp"><img src="assets/readme/student.webp" alt="Tổng quan học tập của sinh viên" width="432"></a>
</td>
</tr>
<tr>
<td width="50%">
<strong>Giảng viên · 5 màn</strong><br>
Soạn học liệu, giao bài theo hạn, chấm và công bố phản hồi.<br><br>
<a href="assets/readme/teacher.webp"><img src="assets/readme/teacher.webp" alt="Bảng tổng quan lớp học của giảng viên" width="432"></a>
</td>
<td width="50%">
<strong>Quản trị · 3 màn</strong><br>
Theo dõi hệ thống, quản lý người dùng và cấu hình học tập.<br><br>
<a href="assets/readme/admin.webp"><img src="assets/readme/admin.webp" alt="Bảng tổng quan hệ thống của quản trị viên" width="432"></a>
</td>
</tr>
</table>

*Ảnh chụp từ bản kiểm thử Campus với dữ liệu mẫu. Bấm vào ảnh để mở kích thước đầy đủ.*

## Thử một vòng giao bài trong 3 phút

1. **Giảng viên** mở **Giao bài tập**, tạo bài viết mẫu, chọn người nhận và đặt hạn nộp.
2. **Sinh viên** mở **Bài tập của tôi**, chọn bài vừa giao, viết câu trả lời và nộp.
3. **Giảng viên** mở **Chấm bài**, nhập điểm và nhận xét rồi công bố.
4. **Sinh viên** mở lại bài đã nộp để xem điểm và phản hồi.

Bản demo trên GitHub Pages cho phép đổi vai trò mà không cần tài khoản. Làm cả bốn bước trong cùng trình duyệt để giữ dữ liệu mẫu. Bản Render dùng phiên đăng nhập và SQLite chung. Render Free có thể mất thời gian khởi động và dữ liệu cục bộ có thể mất khi dịch vụ khởi động lại.

## Chạy Campus trên máy

Cài **Git** và **Node.js 24**, sau đó mở Terminal trong VS Code.

```bash
git clone https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung.git
cd cse122-linguaflow-ai-ganh-cong-lung
npm run team
```

Mở [Campus cục bộ](http://127.0.0.1:5207/) và dùng tài khoản demo hiển thị trong Terminal. Giữ mật khẩu và thư mục `local-data/` trên máy. Dùng `npm test` để chạy bộ kiểm thử Node. Xem [lệnh hỗ trợ video và phụ đề](https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/blob/main/DOC-TRUOC.txt) nếu cần xử lý media.

| Thành phần | Cách triển khai |
|---|---|
| Giao diện | HTML đa trang, CSS responsive và JavaScript ES modules |
| Demo tĩnh | Mock API, dữ liệu mẫu và LocalStorage |
| Campus có máy chủ | Node.js 24, SQLite, phân quyền theo tài khoản và FFmpeg cho tác vụ media |
| Triển khai và kiểm thử | GitHub Pages, Render, Docker, Node test runner và Playwright |

## Hồ sơ dự án và đóng góp

| Thành viên | Phạm vi |
|---|---|
| Nguyễn Hoà Đông (SV1) | Nhóm trưởng, Khách và Sinh viên |
| Phạm Xuân Phú (SV2) | Giảng viên và luồng giao–nộp–chấm bài |
| Nguyễn Anh Dương (SV3) | Quản trị, điều hướng và thành phần dùng chung |

## Biểu đồ commit theo ngày của 3 thành viên

Ba bảng dưới đây thể hiện **commit thực tế của từng người trong repository LinguaFlow** trong 53 tuần gần nhất, với ô xanh càng đậm nghĩa là ngày đó có nhiều commit hơn. Dữ liệu lấy từ **tất cả nhánh** (kể cả nhánh chưa merge), mỗi commit SHA chỉ tính một lần, ngày hiển thị theo giờ Việt Nam (UTC+7). Đây là số commit trong repository, **không phải** số ô contribution trên toàn tài khoản GitHub hay số dòng code.

**SV1 · Nguyễn Hoà Đông — Nhóm trưởng** · [GitHub @dong1729](https://github.com/dong1729)

![Biểu đồ commit theo ngày của Nguyễn Hoà Đông](https://raw.githubusercontent.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/activity-graphs/assets/readme/contributions/sv1.svg)

**SV2 · Phạm Xuân Phú — Giảng viên** · [GitHub @luuphamxuanphu-dotcom](https://github.com/luuphamxuanphu-dotcom)

![Biểu đồ commit theo ngày của Phạm Xuân Phú](https://raw.githubusercontent.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/activity-graphs/assets/readme/contributions/sv2.svg)

**SV3 · Nguyễn Anh Dương — Quản trị** · [GitHub @duongdatvn8-cmd](https://github.com/duongdatvn8-cmd)

![Biểu đồ commit theo ngày của Nguyễn Anh Dương](https://raw.githubusercontent.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/activity-graphs/assets/readme/contributions/sv3.svg)

*GitHub Actions cập nhật biểu đồ hằng ngày lúc 08:30 (giờ Việt Nam) và cho phép cập nhật thủ công qua workflow [Update team contribution heatmaps](.github/workflows/contribution-heatmaps.yml). Ảnh chỉ hiển thị sau lần chạy workflow thành công đầu tiên trên `main`.*

Tách nhánh `feature/…` từ `dev`, gửi PR vào `dev` để review. Khi chốt bản nộp, dùng PR `dev → main`.

- [Kiểm kê 16 màn hình](docs/screen-list.md) · [Phân công nhóm](docs/team-assignment.md) · [Thiết kế Figma](https://www.figma.com/design/k4KVjsjVuRT9DmhxkHLfgc?node-id=6-2)
- [Minh chứng kiểm thử responsive và nghiệp vụ](https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/actions/runs/52258862596) · [Báo cáo mốc 3–4](https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/blob/main/docs/final/milestones-3-4.md)
- [Nhật ký prompt](docs/prompts-log.md) · [Báo cáo dùng AI](docs/ai-usage-report.md) · [README trước khi thiết kế lại](https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/blob/34b93fa44e7bcee7705075bfa900e2ce9544ab01/README.md)
