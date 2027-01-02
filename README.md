<p align="center">
  <a href="https://dong1729.github.io/cse122-linguaflow-ai-ganh-cong-lung/campus.html">
    <img src="assets/readme/campus-hero.webp" width="1200" alt="LinguaFlow Campus: học tiếng Anh, giao bài và chấm bài trên desktop/mobile">
  </a>
</p>

<h1 align="center">LinguaFlow Campus</h1>
<p align="center"><strong>Nền tảng học tiếng Anh trực tuyến cho giảng viên, sinh viên và quản trị viên</strong></p>
<p align="center">BTL-07 · CSE122-67TTNT02 · Nhóm AI Gánh Còng Lưng · 16 màn hình cốt lõi</p>
<p align="center">
  <a href="https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/actions/workflows/campus.yml"><img alt="Campus verification" src="https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/actions/workflows/campus.yml/badge.svg?branch=main"></a>
  <a href="https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/commits/main"><img alt="Lịch sử commit" src="https://img.shields.io/github/last-commit/dong1729/cse122-linguaflow-ai-ganh-cong-lung/main?label=main%20commit"></a>
  <img alt="Node.js 24" src="https://img.shields.io/badge/Node.js-24-339933?logo=nodedotjs&logoColor=white">
  <img alt="HTML CSS JavaScript" src="https://img.shields.io/badge/HTML%20%2F%20CSS%20%2F%20JS-native-0969da">
</p>
<p align="center">
  <a href="https://dong1729.github.io/cse122-linguaflow-ai-ganh-cong-lung/campus.html">🖥️ Demo 4 vai trò (GitHub Pages)</a> ·
  <a href="https://linguaflow-campus-67ttnt02.onrender.com/">🌐 Campus có máy chủ (Render)</a> ·
  <a href="https://www.figma.com/proto/k4KVjsjVuRT9DmhxkHLfgc/LinguaFlow?page-id=21-2&node-id=122-2&starting-point-node-id=122%3A2&scaling=scale-down">📱 Prototype mobile</a> ·
  <a href="docs/final/milestones-3-4.md">📄 Báo cáo mốc 3–4</a>
</p>

> **Phạm vi demo:** GitHub Pages dùng dữ liệu mẫu trong trình duyệt, phù hợp xem nhanh và thử giao diện. Render là một dịch vụ Node/SQLite riêng có đăng nhập; bản miễn phí có thể ngủ khi không hoạt động và dữ liệu không được bảo đảm tồn tại sau khi khởi động lại. Các tính năng AI tùy chọn cần khóa dịch vụ và sự đồng ý của người dùng; kiểm thử tự động với AI giả lập **không** chứng minh đã chạy thành công với API thật.

## Mục lục

- [Tổng quan & chức năng](#tổng-quan--chức-năng)
- [Xem trước 4 vai trò](#xem-trước-giao-diện-theo-vai-trò)
- [Kịch bản demo 3 phút](#kịch-bản-demo-3-phút)
- [Cài đặt và chạy cục bộ](#cài-đặt-và-chạy-cục-bộ)
- [Kiến trúc và dữ liệu](#kiến-trúc-và-dữ-liệu)
- [Tính năng AI (tùy chọn)](#tính-năng-ai-tùy-chọn)
- [Kiểm thử và triển khai](#kiểm-thử-và-triển-khai)
- [Phân công và quy trình đóng góp](#phân-công-và-quy-trình-đóng-góp)
- [Biểu đồ commit của 3 thành viên](#biểu-đồ-commit-theo-ngày-của-3-thành-viên)
- [Tài liệu và minh chứng](#tài-liệu-và-minh-chứng)
- [Giới hạn và lưu ý khi đánh giá](#giới-hạn-và-lưu-ý-khi-đánh-giá)

## Tổng quan & chức năng

LinguaFlow Campus minh họa một chu trình giảng dạy tiếng Anh: **tạo học liệu → giao bài → sinh viên luyện/nộp → giảng viên chấm/nhận xét → sinh viên xem kết quả**. Hệ thống có thiết kế responsive cho desktop và mobile, hỗ trợ lớp demo, theo dõi quá trình học và các tiện ích luyện tiếng Anh.

| Vai trò | Số màn hình cốt lõi | Chức năng chính |
|---|---:|---|
| Khách | 3 | Giới thiệu nền tảng, học thử, đăng ký |
| Sinh viên | 5 | Dashboard, flashcard, nghe, quiz, bài tập/nộp bài; bổ sung các màn tự học |
| Giảng viên | 5 | Dashboard lớp, quản lý từ vựng, xây dựng học liệu, giao bài, chấm bài |
| Quản trị viên | 3 | Tổng quan, quản lý tài khoản, cấu hình hệ thống |

> **16 màn hình cốt lõi** là phạm vi của đề BTL ban đầu; các trang bổ sung (ngữ pháp, phát âm, luyện nói, video, điều hành, AI...) không tính lại vào chỉ tiêu này. Xem [bảng kiểm kê 16 màn](docs/screen-list.md).

<details>
<summary><strong>▶ Xem bản trình diễn giao diện chuyển động</strong></summary>
<p align="center"><img src="assets/readme/campus-motion.gif" width="900" alt="Preview chuyển động các giao diện LinguaFlow Campus"></p>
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

## Kịch bản demo 3 phút

1. **Khách:** mở [GitHub Pages Campus](https://dong1729.github.io/cse122-linguaflow-ai-ganh-cong-lung/campus.html), chọn vai trò Giảng viên.
2. **Giảng viên:** mở **Giao bài tập**, tạo bài viết với hạn nộp và chọn sinh viên.
3. **Sinh viên:** chuyển vai trò, mở **Bài tập của tôi**, nhập nội dung và gửi bài.
4. **Giảng viên:** mở **Chấm bài**, xem bài nộp, nhập điểm/nhận xét và công bố.
5. **Sinh viên:** trở lại bài để xem điểm, lời nhận xét và trạng thái.

**Lưu ý:** demo tĩnh dùng dữ liệu mẫu cùng trình duyệt. Muốn thử phiên đăng nhập và lưu dữ liệu chung giữa người dùng, sử dụng bản máy chủ hoặc chạy cục bộ theo phần dưới; không nhầm hai mô hình này.

## Cài đặt và chạy cục bộ

**Yêu cầu:** Git, **Node.js 24**, trình duyệt hiện đại. Một số tác vụ video, audio cần FFmpeg/FFprobe; các tính năng nhận dạng giọng nói có thêm phụ thuộc được giải thích trong [tài liệu máy chủ](docs/host-server.md).

```bash
git clone https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung.git
cd cse122-linguaflow-ai-ganh-cong-lung
npm run team
```

Sau khi khởi chạy, mở **http://127.0.0.1:5207/**. Chỉ dùng tài khoản demo được hiển thị trong Terminal; không đưa mật khẩu/khóa API vào README hoặc commit.

| Lệnh | Mục đích |
|---|---|
| `npm run team` | Khởi chạy môi trường lớp demo cục bộ |
| `npm start` | Chạy máy chủ Node bằng cấu hình môi trường hiện có |
| `npm test` | Chạy bộ unit/integration test của Node |
| `npm run setup:captions` | Chuẩn bị tác vụ phụ đề theo script có sẵn |
| `npm run create-admin` | Tạo tài khoản quản trị trên môi trường được cấu hình (xem hướng dẫn trước khi dùng) |

`npm test` dùng Node test runner; kiểm thử trình duyệt và media nằm ở các script riêng trong `tests/browser/`, có thể đòi Chrome/Playwright và công cụ media. Không coi một lệnh test là bao phủ mọi quy trình hay thiết bị.

## Kiến trúc và dữ liệu

```text
GitHub Pages: HTML/CSS + JavaScript ES modules
        └── Mock API / LocalStorage (dữ liệu demo trên từng trình duyệt)

Node Campus:  HTML/CSS + JavaScript ES modules
        └── Server Node 24 → xác thực & phân quyền → SQLite
                                      ├── học liệu, bài tập, bài nộp, kết quả
                                      ├── media & FFmpeg (khi được cấu hình)
                                      └── AI tùy chọn (consent, hạn mức, API key)
```

| Thành phần | Công nghệ / ghi chú |
|---|---|
| UI | HTML đa trang, CSS responsive, JavaScript ES modules (không dùng SPA framework) |
| Demo tĩnh | Mock API, dữ liệu mẫu và LocalStorage; không dùng chung dữ liệu giữa các máy |
| Máy chủ | Node.js 24, SQLite, kiểm tra vai trò và quyền truy cập phía server |
| Media | Video/phụ đề và tác vụ FFmpeg; chức năng có thể khác tùy môi trường |
| Build / Deploy | GitHub Pages và Docker/Render; bản máy chủ cần cấu hình môi trường riêng |
| Test | Node test runner, kiểm thử trình duyệt bằng Playwright/Chrome trong CI |

Sơ đồ và quy tắc dữ liệu chi tiết: [Kiến trúc](docs/architecture.md) · [Kiến trúc mở rộng](docs/extended-architecture.md) · [Tài liệu máy chủ](docs/host-server.md).

## Tính năng AI (tùy chọn)

Các chức năng AI được tích hợp qua [PR #42](https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/pull/42). Việc mã nguồn có tính năng AI **không đồng nghĩa bản Render đang chạy đã được cập nhật hoặc có khóa API**. AI là tùy chọn và chỉ hoạt động sau khi máy chủ triển khai đúng phiên bản, cấu hình khóa hợp lệ và người dùng đồng ý gửi nội dung.

| Vai trò | Hỗ trợ AI | Quyền quyết định cuối cùng |
|---|---|---|
| Sinh viên | Lumi hội thoại nhiều lượt, nhận xét bản nháp, tạo bài ôn từ câu sai | Sinh viên sửa và tự nộp |
| Giảng viên | Gợi ý chấm 4 tiêu chí, tạo câu hỏi từ bài đọc/transcript | Giảng viên duyệt, chỉnh và công bố |
| Quản trị | Theo dõi lượt gọi AI, lỗi, tốc độ, hạn mức và công tắc tính năng | Quản trị viên bật/tắt và cấu hình dịch vụ |

- Có cơ chế xác nhận trước khi gửi nội dung tới dịch vụ AI và giới hạn lượt gọi ở máy chủ.
- Không ghi khóa bí mật vào mã nguồn, commit, ảnh chụp màn hình hay tài liệu công khai.
- Khi AI không khả dụng, ưu tiên công cụ không-AI thay vì tự động tuyên bố kết quả AI là đúng.
- Kiểm thử với mock provider đã chạy trong CI ở nhánh đóng góp; **chưa xác nhận live API**, không hứa chất lượng, model ID, quota hoặc chi phí của dịch vụ bên ngoài.
- Xem [tài liệu AI](docs/ai-features.md) để biết API, quy tắc consent, lưu trữ và cách kiểm thử. Kiểm tra lại model ID trên trang nhà cung cấp trước khi bật.

## Kiểm thử và triển khai

[![Campus verification](https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/actions/workflows/campus.yml/badge.svg?branch=main)](https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/actions/workflows/campus.yml) · [Lịch sử GitHub Actions](https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/actions)

**Quy trình kiểm chứng:**

1. Chạy `npm test`, kiểm tra log và mã commit tương ứng.
2. Kiểm thử liên vai trò: tạo/giao/nộp/chấm/xem phản hồi, phân quyền chéo tài khoản, trường hợp dữ liệu rỗng và lỗi nhập.
3. Kiểm thử giao diện ở nhiều độ rộng màn hình; kiểm tra bàn phím, focus, phím Enter/IME và trình đọc màn hình.
4. Thử media, microphone, phụ đề và AI live bằng tài khoản/khóa thử riêng nếu môi trường cho phép.
5. Chỉ phát hành `dev → main` sau khi CI của đúng commit tích hợp đạt, reviewer xác nhận và smoke test xong.

**Phân biệt trạng thái:** `dev` là nhánh tích hợp và kiểm thử, `main` là nhánh phát hành qua pull request. GitHub Pages và Render có quy trình triển khai riêng, **không mặc định** đồng bộ cùng thời điểm với commit trên GitHub. Xem [các PR](https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/pulls), [CI](https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/actions) và [lịch sử main](https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/commits/main) để biết tình trạng tại thời điểm kiểm tra.

## Phân công và quy trình đóng góp

| Thành viên | GitHub | Vai trò trong nhóm | Khu vực phụ trách chính |
|---|---|---|---|
| **SV1 · Nguyễn Hoà Đông** | [@dong1729](https://github.com/dong1729) | Nhóm trưởng, tích hợp và review | Khách, sinh viên, phối hợp triển khai |
| **SV2 · Phạm Xuân Phú** | [@luuphamxuanphu-dotcom](https://github.com/luuphamxuanphu-dotcom) | Phát triển và kiểm thử | Giảng viên, giao–nộp–chấm, rà soát nghiệp vụ |
| **SV3 · Nguyễn Anh Dương** | [@duongdatvn8-cmd](https://github.com/duongdatvn8-cmd) | Phát triển và kiểm thử | Quản trị, điều hướng, giao diện dùng chung, AI |

```text
tạo feature/<task> từ dev → commit → push → pull request vào dev
                                               ↓
                                    review + CI + sửa lỗi
                                               ↓
                                          merge vào dev
                                               ↓
                           kiểm thử tích hợp → PR dev vào main
```

Không push thẳng lên `main`; không sửa lịch sử để làm đẹp số commit; các thay đổi có phụ thuộc phải merge theo thứ tự, tránh đếm commit lặp trên nhiều nhánh. [Phân công chính thức](docs/team-assignment.md) · [Quy ước Git](docs/git-workflow.md).

## Biểu đồ commit theo ngày của 3 thành viên

Ba bảng dưới đây thể hiện **commit thực tế của từng người trong repository LinguaFlow** trong 53 tuần gần nhất, với ô xanh càng đậm nghĩa là ngày đó có nhiều commit hơn. Dữ liệu lấy từ **tất cả nhánh** (kể cả nhánh chưa merge), mỗi commit SHA chỉ tính một lần, ngày hiển thị theo giờ Việt Nam (UTC+7). Đây là số commit trong repository, **không phải** số ô contribution trên toàn tài khoản GitHub hay số dòng code.

**SV1 · Nguyễn Hoà Đông — Nhóm trưởng** · [GitHub @dong1729](https://github.com/dong1729)

![Biểu đồ commit theo ngày của Nguyễn Hoà Đông](https://raw.githubusercontent.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/activity-graphs/assets/readme/contributions/sv1.svg)

**SV2 · Phạm Xuân Phú — Giảng viên** · [GitHub @luuphamxuanphu-dotcom](https://github.com/luuphamxuanphu-dotcom)

![Biểu đồ commit theo ngày của Phạm Xuân Phú](https://raw.githubusercontent.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/activity-graphs/assets/readme/contributions/sv2.svg)

**SV3 · Nguyễn Anh Dương — Quản trị** · [GitHub @duongdatvn8-cmd](https://github.com/duongdatvn8-cmd)

![Biểu đồ commit theo ngày của Nguyễn Anh Dương](https://raw.githubusercontent.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/activity-graphs/assets/readme/contributions/sv3.svg)

*Ba ảnh SVG đã được tạo thành công từ lịch sử Git trên nhánh `activity-graphs`. Workflow [Update team contribution heatmaps](.github/workflows/contribution-heatmaps.yml) cập nhật lúc 08:30 hằng ngày (giờ Việt Nam), hỗ trợ chạy thủ công và làm mới khi tài liệu/script thay đổi trên `dev` hoặc `main`. Thống kê có thể chậm hơn commit mới nhất đến lần chạy kế tiếp.*

## Tài liệu và minh chứng

| Tài liệu | Nội dung |
|---|---|
| [Đề xuất dự án](docs/project-proposal.md) | Mục tiêu, bối cảnh, phạm vi bài tập lớn |
| [Kiểm kê 16 màn hình](docs/screen-list.md) | Mã màn, vai trò, CRUD, trạng thái và chủ sở hữu |
| [Hướng dẫn chương trình học](docs/curriculum-guide.md) | Nội dung học tập, học liệu |
| [Kiến trúc](docs/architecture.md) · [mở rộng](docs/extended-architecture.md) | Module, luồng dữ liệu, ràng buộc |
| [Triển khai máy chủ](docs/host-server.md) | Docker, biến môi trường, dữ liệu, media |
| [Tính năng AI](docs/ai-features.md) | AI tùy chọn, API và kiểm thử |
| [Nhật ký prompt](docs/prompts-log.md) · [Báo cáo dùng AI](docs/ai-usage-report.md) | Minh bạch phạm vi AI hỗ trợ |
| [Báo cáo mốc 3–4](docs/final/milestones-3-4.md) | Minh chứng được ghi tại các mốc trước |
| [Figma](https://www.figma.com/design/k4KVjsjVuRT9DmhxkHLfgc/LinguaFlow?node-id=6-2) | Thiết kế màn hình / prototype |

## Giới hạn và lưu ý khi đánh giá

- Bài tập lớn và môi trường demo, không đại diện cho LMS sản xuất hoặc dịch vụ giáo dục thương mại.
- Dữ liệu mẫu và bản Render Free không dùng để lưu bài/khóa quan trọng lâu dài.
- Không đồng nhất **đã có commit**, **CI trên một nhánh xanh**, **đã merge**, **đã deploy** và **đã nghiệm thu trên thiết bị thật**.
- AI sinh phản hồi có thể sai; kết quả chấm do giảng viên quyết định. Không tải lên thông tin cá nhân, mật khẩu hoặc khóa API trong bài nộp thử.
- Tác giả của commit, người review và nhiệm vụ giao nhóm được phản ánh theo GitHub/tài liệu thực tế; số commit chỉ là chỉ số hoạt động, không thay thế đánh giá chất lượng mã.

<sub>LinguaFlow Campus · BTL-07 · CSE122-67TTNT02 · AI Gánh Còng Lưng. README phản ánh cấu trúc repo và trạng thái tích hợp tại thời điểm cập nhật; kiểm tra GitHub Actions và các PR để biết trạng thái mới nhất.</sub>
