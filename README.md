# LinguaFlow — CSE122 / BTL-07

## Campus online · 28/12/2026

[Máy chủ Campus](https://linguaflow-campus-67ttnt02.onrender.com/) · [Thử 4 vai trò không cần mật khẩu](https://dong1729.github.io/cse122-linguaflow-ai-ganh-cong-lung/campus.html?v=f3e5cad) · [Minh chứng CI](https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/actions/runs/52223349621)

Render Free chạy Node 24 và SQLite từ 8db9542. Máy chủ có thể khởi động chậm và mất dữ liệu khi khởi động lại. Chỉ dùng dữ liệu giả. Bản này có FFmpeg, chưa cài Whisper hoặc khóa AI. GitHub Pages lưu riêng theo trình duyệt. Để thử độc lập, chọn Giảng viên, giao bài viết, đổi sang Sinh viên để nộp, quay lại Giảng viên để chấm rồi xem phản hồi ở vai Sinh viên.

Mốc 3 đã nộp 100%, mốc 4 đã nộp 80%, đang chờ duyệt. Kiểm thử Node đạt 292/292, Chrome mở 58 lượt trong 6 phiên. CI kiểm tra giao và chấm bài ở hai phiên, đăng nhập ba vai trò trên Docker 512 MB. Đã mở trang chủ Render trên Cốc Cốc. Đã xác minh đăng nhập trên dịch vụ thật. Còn thiết bị thật, review chéo và OBS.

## Kiểm tra trực tuyến ngày 28/12/2026

LMS đã ghi nhận mốc 1–4 lần lượt 90%, 90%, 100%, 80%, đều chờ duyệt. Đây là tiến độ tự đánh giá. Còn thẻ LF-M2-02 cần xác nhận của thành viên.

| Phiên Render | Các trang đã mở và đọc tiêu đề sau đăng nhập |
|---|---|
| Quản trị (6) | Tổng quan, người dùng, danh mục, hồ sơ đầu vào, điều hành, nguồn học liệu |
| Giảng viên (5) | Tổng quan, từ vựng, tạo nội dung, giao bài, chấm bài |
| Sinh viên (12) | Tổng quan, flashcard, nghe, quiz, nộp bài, ngữ pháp, từ điển, đọc, phát âm, nói, video, lộ trình |

Đã đăng xuất từng phiên. Kiểm tra tải trang chưa bao phủ mọi thao tác. [Kiểm thử roles](https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/actions/runs/52257690389) chạy riêng với dữ liệu tạm. Kịch bản kiểm tra quyền, xem trước, công bố và đồng bộ ngữ pháp, ghi chú, flashcard, thông báo và giao diện ở nhiều độ rộng. Không coi đây là review của sinh viên hoặc thử trên điện thoại thật.

## Hồ sơ trước khi triển khai

## Bản nộp Campus · 28/12/2026

[Báo cáo mốc 3–4](docs/final/milestones-3-4.md) · [Kiểm kê màn hình](docs/screen-list.md) · [Khai báo AI](docs/ai-usage-report.md) · [PR tích hợp](https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/pull/7)

Để chấm cả bốn vai trò, dùng mã Campus bên dưới. GitHub Pages là bản học thử tĩnh riêng. Các tài liệu mốc 1–2 phản ánh thời điểm viết. [Thông báo khóa nộp](https://vietcodedi.id.vn/student/announcements#tb-4) lúc 23:59 ngày 28/12/2026 áp dụng cả khi từng mốc hiển thị ngày muộn hơn.

## Chạy bản Campus CMS của nhóm

[Tải ZIP nhánh main](https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/archive/refs/heads/main.zip) và giải nén, hoặc clone nhánh main. Cài Node.js 24 và chạy `npm run team` trong thư mục chứa package.json. Mở http://127.0.0.1:5207/ và dùng tài khoản demo hiển thị ở Terminal. Mỗi máy tự tạo dữ liệu và mật khẩu riêng trong `local-data/team/team-password.txt`. Không gửi thư mục local-data hoặc công khai máy chủ demo.

Lần chạy đầu tạo sẵn **lớp mẫu** cho giảng viên demo (3 bài giao, 4 bài nộp, bộ từ, quiz, bài nghe) để xem ngay năm màn giảng viên. Nếu giảng viên demo đã có bài giao, dữ liệu được giữ nguyên. Đăng ký mới trên máy cá nhân dùng **hộp thư thử**: nhập email đuôi `@example.test`, thư xác minh hiện ngay trên trang và không gửi ra ngoài.

Xem [biên bản kiểm thử Campus](docs/final/report.md) và [ma trận phân quyền](docs/final/access-matrix.md).

Đọc [hướng dẫn chạy](DOC-TRUOC.txt), [quyền và CMS](docs/grammar-cms.md) và [prompt nghiệm thu](docs/master-prompt-final.md). Dùng Python 3.13 và `npm run setup:captions` để đọc phụ đề YouTube. SRT, VTT và bản chép lời có mốc hoạt động mà không cần Python. Nhận dạng âm thanh, dịch và AI cần cài thêm theo hướng dẫn.

Hệ thống hỗ trợ giảng dạy và học tập môn Ngoại ngữ (Tiếng Anh). Nguyên mẫu web đa trang, bốn vai trò, HTML/CSS và JavaScript ES module (ES2022), Mock API và LocalStorage.

| Thông tin | Nội dung |
|---|---|
| Học phần | CSE122 — Phát triển ứng dụng Web cơ bản |
| Lớp | CSE122-67TTNT02 |
| Nhóm | AI Gánh Còng Lưng |
| Nhóm trưởng | NGUYỄN HOÀ ĐÔNG |
| Thành viên | PHAM XUAN PHU; NGUYEN ANH DUONG |
| Nguyên tắc | Độ đầy đủ nghiệp vụ quan trọng hơn số lượng giao diện |
| Phạm vi cốt lõi | Khách 3; Sinh viên 5; Giảng viên 5; Admin 3; thành phần dùng chung |

## Chạy thử LinguaFlow

[Mở bản học thử trên GitHub Pages](https://dong1729.github.io/cse122-linguaflow-ai-ganh-cong-lung/) · [Video Anh – Việt](https://dong1729.github.io/cse122-linguaflow-ai-ganh-cong-lung/pages/trial.html?skill=video)

Bản công khai cho phép học thử ngay trên trình duyệt bằng học liệu mẫu. Mở **Học qua video** để nghe, đọc hai dòng Anh – Việt, lặp câu và luyện chính tả. Trạng thái học thử được lưu trên thiết bị. Không nhập dữ liệu thật trong bản demo.

Để đăng nhập bằng tài khoản riêng và xử lý phụ đề, dùng Node.js 24 với SQLite. Chạy `npm test` để kiểm tra dự án, sau đó chạy `npm start` và mở [bản cục bộ](http://127.0.0.1:5179/).

- Cài FFmpeg và Python 3.13 rồi chạy `npm run setup:video` và `sh scripts/setup-vietnamese.sh` nếu cần xử lý video và dịch cục bộ. Lần cài đầu cần kết nối mạng để tải mô hình. Xem [tài liệu phụ đề và API](docs/update-03-api.md).
- AI bên ngoài là tùy chọn. Chỉ kích hoạt trên máy chủ khi đã cấu hình khóa riêng và được phép dùng dữ liệu. Xem [hướng dẫn máy chủ](docs/host-server.md).
- Xuất bản Pages bằng `node scripts/build-pages.mjs ../linguaflow-public`. Chỉ đưa nội dung thư mục đầu ra mới lên gốc nhánh `gh-pages`. Giữ riêng tệp cấu hình, dữ liệu máy chủ và tài khoản của nhóm.
- Mã ứng dụng và tài liệu kỹ thuật trong đợt này có hỗ trợ của Codex. Các kết quả kiểm thử tự động không thay thế đánh giá của giảng viên và minh chứng do thành viên thực hiện.

## Tài liệu Mốc 1

Các phần sau ghi lại thiết kế và quy trình ban đầu. Hướng dẫn chạy hiện tại ở trên và trong tài liệu máy chủ.

## Stack, dependency và lý do giữ

| Lớp | Công nghệ hiện dùng | Vai trò |
|---|---|---|
| Giao diện | HTML5 ngữ nghĩa, CSS thuần với custom properties và media query | 16 màn đa trang, responsive, không cần build |
| Logic | JavaScript ES2022 native module (`type="module"`) | Router theo `data-page`/`data-role`, domain, Mock API |
| Dữ liệu | `assets/data/db.json` + Mock API + LocalStorage `linguaflow.db.v1` | Seed, transaction, snapshot; reset được, không cần server |
| Âm thanh | Web Speech API; audio mô phỏng chỉ lưu metadata | Đọc câu/flashcard, ghi rõ không phải giọng sinh viên |
| Từ điển | Free Dictionary API, có thẻ cục bộ khi lỗi | Tra cứu tùy chọn; không phải dependency bắt buộc |
| Kiểm thử | Node.js `node:test`; Playwright Chromium cho kiểm tra trình duyệt | Test dữ liệu/domain/API; kiểm tra responsive và luồng |
| Chạy cục bộ | Node.js `npm start` (API video + website) hoặc Python 3 `http.server` (website tĩnh) | Backend video dùng Node core modules, không cần package ngoài |

Không có framework, bundler hay dependency npm lúc chạy. `package.json` chỉ khai báo script; Playwright là công cụ kiểm thử cài ngoài, không bắt buộc để chạy website.

**Quyết định:** giữ stack hiện tại. Mục tiêu là nguyên mẫu đa trang chạy được trên static hosting, nhóm ba sinh viên cần đọc, sửa và giải thích từng dòng trong 5–10 phút; dữ liệu, nghiệp vụ và role guard đã ổn định. Chuyển sang framework/SSR chỉ để đổi công nghệ sẽ thêm bước build, dependency, cấu hình triển khai và rủi ro làm mất hành vi hiện có mà không cải thiện rõ trải nghiệm người học. Chỉ nên đổi khi có nhu cầu thật như xác thực máy chủ, đồng bộ đa thiết bị, lưu tệp, AI thật hoặc quy mô lớp lớn; khi đó thay lớp `api.js` bằng backend và giữ nguyên domain/route/dữ liệu, hoặc migrate từng phần có kiểm thử hồi quy.

Ràng buộc bảo toàn: không đổi khóa `linguaflow.db.v1`, `schemaVersion`, ID seed, route 16 màn, cấu trúc `submissions`/`assignments`/`progressLogs` hoặc quy tắc chấm nếu chưa có migration và test tương ứng. Mọi thay đổi stack phải chứng minh lợi ích, có kế hoạch chuyển dữ liệu và chạy lại `npm test` cùng kiểm tra trình duyệt.

## Mốc 1 và trạng thái minh chứng

Mốc 1 chuẩn bị tổ chức nhóm, cấu trúc kho mã, phân tích nghiệp vụ, kiểm kê màn hình, hướng dẫn wireframe/mockup và bảng công việc. Nguyên mẫu hiện có là tài sản để nhóm kiểm chứng và học lại, không thay thế minh chứng thiết kế, Git hoặc giảng giải của sinh viên.

| Hạng mục | Trạng thái |
|---|---|
| Cấu trúc thư mục, mã nguồn và dữ liệu mẫu | Có trong thư mục dự án |
| Tài liệu đề xuất, phân công, kiểm kê, đặc tả thiết kế | Đã soạn; chờ nhóm rà soát/phê duyệt |
| 32 khung wireframe SVG Desktop/Mobile | Có trong [design/wireframes](design/wireframes/index.html); chưa đồng nghĩa đã dựng/duyệt trên Figma |
| Kho Git cục bộ | Xem `docs/milestone-1-checklist.md` và trạng thái Git thực tế |
| Kho GitHub, quyền truy cập, nhánh/PR trên GitHub | [Kho Public](https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung) đã tạo; `main` và `dev` đã xác nhận. Mã Campus đã có trên dev. Xem [PR #5](https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/pull/5) để rà soát phần khôi phục dữ liệu. |
| File Figma/Canva và prototype tương tác trực tuyến | [Figma desktop](https://www.figma.com/design/k4KVjsjVuRT9DmhxkHLfgc?node-id=6-2) đã có trong hồ sơ. Chưa xác nhận quyền xem và prototype. |
| Thẻ công việc và báo cáo trên LMS | Xem [biên bản Mốc 2](docs/milestone-2-submission.md). Chưa kiểm tra lại trạng thái trực tuyến trong vòng này. |
| Tự sửa của từng SV, peer review, video OBS | Nhóm cần thực hiện và gắn bằng chứng thật |

## Lịch và kiểm tra Mốc 1

Hạn theo thông báo LMS người dùng cung cấp ngày 05/12/2026: **23:59 ngày 06/12/2026** (UTC+07:00). [Báo cáo Mốc 1](docs/milestone-1-submission.md) đã tổng hợp nghiệp vụ, phân công và trạng thái minh chứng. [Audit hiện trạng](docs/milestone-1-audit.md) phân biệt phần đã có/còn thiếu. [Kế hoạch chốt](docs/milestone-1-closeout-plan.md) phân việc ngày 02–06/12; [minh chứng](docs/milestone-1-evidence-index.md) và [review log](docs/milestone-1-review-log.md) chờ nhóm điền bằng chứng thật. Chưa đánh dấu Mốc 1 hoàn thành.

Mốc 2: 20/12/2026; Mốc 3: 03/01/2027; Mốc 4: 15/01/2027 theo brief người dùng. Mọi prompt tiếp theo lưu ở [prompt log](docs/prompts-log.md), tổng hợp vào AI Usage Report.

## Trải nghiệm cá nhân hóa mở rộng

LinguaFlow dùng màu kem, xanh ngọc, kiểu chữ và ảnh Lumi từ source thành viên cho các khu vực khách, sinh viên, giảng viên và quản trị. Trong menu sinh viên, **Lộ trình cá nhân hóa** và các công cụ tự học dùng phiên sinh viên hiện có. Danh mục chung nhận 3 bộ từ, 3 bài đọc và 2 bài nghe mẫu từ source. Lượt luyện mới trong khu tự học được ghi vào nhật ký chung, còn XP, phần thưởng và tùy chọn cá nhân nằm trong kho theo tài khoản. Xem [hướng dẫn tích hợp](assets/member-experience/INTEGRATION.md).

## Thành viên và trách nhiệm

| Mã | Thành viên | Trách nhiệm chính | Trách nhiệm chéo |
|---|---|---|---|
| SV1 | NGUYỄN HOÀ ĐÔNG — Nhóm trưởng | Khách + Sinh viên; đề xuất, điều phối, báo cáo | UX/khả năng tiếp cận, responsive, review giao diện giảng viên |
| SV2 | PHAM XUAN PHU | Giảng viên; dữ liệu, Mock API, logic JS | Review CRUD/validation, thiết kế và kiểm tra luồng liên vai trò |
| SV3 | NGUYEN ANH DUONG | Admin; shell, điều hướng, hệ thống thành phần, tích hợp | Kiểm tra nhất quán dashboard, responsive, kiểm kê minh chứng |

Chi tiết quyền sở hữu từng màn hình/task và người review: [team-assignment](docs/team-assignment.md), [screen-list](docs/screen-list.md).

## Cấu trúc dự án

```text
README.md
.gitignore
pages/                         # Màn vai trò, đăng ký/học thử, state gallery; trang khách ở index.html
css/                           # style.css, responsive.css, design-system.css và CSS từng khu
js/                            # main.js, api.js, modules/, domain/, components/, learning/, teaching/, services/
backend/                       # Tài khoản, lớp học, bài thi, học liệu trên SQLite
server.js                      # Máy chủ web và API
assets/data/db.json            # JSON gốc dùng bởi ứng dụng
assets/data/localstorage.seed.json
assets/audio/                  # Audio dự phòng mô phỏng
docs/
  project-proposal.md          # P1–P4, O1–O7, phạm vi và tiêu chí chấp nhận
  team-assignment.md           # Phân công chính/chéo, review, bàn giao
  screen-list.md               # 16 màn hình + màn hình/thành phần chung
  lms-task-cards.md            # Danh sách thẻ Mốc 1 có DoD
  milestone-1-checklist.md     # Trạng thái và cổng nghiệm thu
  git-workflow.md              # Quy trình Git/GitHub và minh chứng
  source-register.md           # Nguồn và giới hạn đối chiếu
  ai-usage-report.md           # Khai báo AI, phần SV tự sửa
  architecture.md             # Luồng dữ liệu nền tảng
  extended-architecture.md     # Thuật toán và module mở rộng
  curriculum-guide.md         # Bộ học liệu nạp sẵn
  final/                       # Biên bản nghiệm thu nội bộ, ma trận quyền
design/
  figma-link.txt               # Trạng thái link thiết kế; không bịa URL
  wireframe-spec.md           # Bố cục 16 màn hình Desktop/Mobile
  component-spec.md           # Tokens, variants, trạng thái, accessibility
  prototype-flows.md          # Luồng prototype và checklist liên kết
  wireframes/                 # SVG + trang xem cục bộ, 32 khung
scripts/                       # Script dựng dữ liệu, wireframe và kiểm kê
tests/                         # Kiểm tra dữ liệu, API và thuật toán
index.html
404.html                       # Trang lỗi dùng chung C04 (custom 404 khi hosting hỗ trợ)
package.json
db.json                        # Bản JSON chuẩn để dùng ngoài ứng dụng
```

## Chạy website và backend Học qua video

```sh
npm start
```

Mở http://127.0.0.1:5179. `npm start` chạy web server và API Học qua video cùng origin; lần đầu tạo `local-data/video-learning.json` để lưu thư viện cá nhân và tiến độ. Khi mở dự án bằng một static server khác (ví dụ `python3 -m http.server 5179`), website vẫn chạy bằng Mock API/LocalStorage nhưng không có đồng bộ backend. Không mở trực tiếp file HTML bằng `file://` vì ES Modules/fetch cần HTTP.

Kiểm tra tự động:

```sh
npm test          # Node.js 24+, SQLite tích hợp sẵn
```

Trang lỗi dùng chung ở [404.html](404.html); xem trực tiếp tại http://localhost:5179/404.html. `python3 -m http.server` vẫn trả 404 mặc định cho URL không tồn tại, còn host có custom 404 (ví dụ GitHub Pages) sẽ dùng tệp này. Bộ trạng thái design-only ở http://localhost:5179/pages/state-gallery.html.

Playwright chỉ cần khi chạy lại các kịch bản trong `tests/browser/`; công cụ này không nằm trong dependency chạy website. Kết quả ngày 26/12/2026 trên Windows 11, Node.js 26: `npm test` có 290 kiểm thử, **289 đạt**, 1 bỏ qua. Kết quả kiểm tra trình duyệt nằm ở [biên bản nghiệm thu nội bộ](docs/final/report.md). Các kết quả này không thay thế kiểm tra trên thiết bị thật.

### Đăng nhập và thử kho kênh trên hai thiết bị

Bản Node cần Node.js 24 và Python 3.9 trở lên. Sinh viên đăng ký ở trang chủ. Người vận hành cấp tài khoản giảng viên hoặc admin bằng Terminal tại thư mục dự án. Ví dụ trong zsh:

```zsh
read -rs 'LF_ACCOUNT_PASSWORD?Mật khẩu mới (từ 10 ký tự): '
echo
export LF_ACCOUNT_PASSWORD
node scripts/create-account.mjs teacher teacher@example.edu.vn "Giảng viên"
unset LF_ACCOUNT_PASSWORD
```

Cùng một máy chủ Node phục vụ cả hai trình duyệt. Để thử trong mạng nội bộ tin cậy, chạy `HOST=0.0.0.0 PORT=5180 npm start`, rồi mở `http://<IP-LAN-của-máy-chủ>:5180` trên cả hai máy. Khi cung cấp qua Internet, dùng HTTPS và đặt `COOKIE_SECURE=1`. Dùng cùng `VIDEO_DATA_DIR` khi cấp tài khoản và khi chạy web.

1. Giảng viên vào **Nguồn học liệu → Nhập kênh YouTube**. Kênh mới ở trạng thái chờ duyệt.
2. Sinh viên đăng nhập ở trình duyệt khác rồi mở **Học qua video**. Kênh xuất hiện sau khi giảng viên chọn **Bật nguồn**, xác nhận và sinh viên mở lại trang. **Tắt nguồn** hoặc ẩn một video sẽ cập nhật danh mục sau lần tải tiếp theo.
3. SQLite lưu tài khoản, bản băm mật khẩu scrypt, phiên có thời hạn 8 giờ và danh mục nguồn trong `local-data/shared.sqlite`. Máy chủ kiểm tra vai trò trước thao tác quản lý và chủ sở hữu khi đồng bộ video cá nhân. Kho nguồn khởi tạo từ snapshot đi kèm. Nguồn từng tự thêm ở bản demo trình duyệt cần nhập lại để đưa vào kho chung.

Bản Sites tĩnh vẫn dùng đăng nhập demo. Các học liệu ngoài kho kênh, gồm bộ thẻ, quiz, bài nghe và bài giao, vẫn dùng Mock API trong trình duyệt. Để thử lại luồng hai phiên thật, chạy `node tests/browser/shared-channel.cjs` khi đã có Playwright, Chromium và Internet. Bài kiểm tra dùng thư mục dữ liệu tạm.

## Quy ước Git/GitHub

Kho GitHub Public đã tạo: `https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung`. Mã nguồn ứng dụng nằm trên nhánh `dev`. Tại ngày 26/12/2026, nhánh `main` mới chứa bộ 5 tệp bắt buộc của Mốc 1 và chờ gộp từ `dev`. Link nộp Mốc 1: `https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/blob/main/docs/screen-list.md`.

- `main`: phiên bản ổn định đã được nhóm kiểm tra.
- `dev`: nhánh tích hợp; nhận PR từ các nhánh công việc.
- `feature/<task-id>-<short-name>`: một nhiệm vụ có phạm vi rõ, ví dụ `feature/lf-m1-12-student-flashcard`.
- Sửa lỗi dùng `fix/<task-id>-<short-name>`; tài liệu có thể dùng `docs/<task-id>-<short-name>`.
- Quy trình: Task → branch từ `dev` → thay đổi → tự kiểm tra → commit → PR vào `dev` → thành viên khác review → merge → kiểm tra liên vai trò → PR `dev` vào `main` khi chốt mốc.
- Không tự merge PR của mình khi chưa có review; không dùng force push vào `main`/`dev` trong quy trình nhóm đề xuất.

Conventional Commit:

```text
feat: add flashcard review controls
fix: prevent empty submission
style: improve mobile assignment layout
docs: add milestone one screen inventory
```

Có thể thêm scope: `docs(screen-list): map screens to owners`. Không dùng commit “update”, “done”, “final” không nêu thay đổi. Chi tiết thiết lập, nhánh thật, PR và bảo vệ nhánh xem [git-workflow](docs/git-workflow.md).

## Đọc tài liệu theo thứ tự

1. [Nguồn đối chiếu](docs/source-register.md) và [đề xuất dự án](docs/project-proposal.md).
2. [Phân công](docs/team-assignment.md) và [kiểm kê màn hình](docs/screen-list.md).
3. [Wireframe](design/wireframe-spec.md), [components](design/component-spec.md), [prototype](design/prototype-flows.md).
4. [Thẻ LMS](docs/lms-task-cards.md) và [checklist Mốc 1](docs/milestone-1-checklist.md).
5. [Khai báo AI](docs/ai-usage-report.md), [kiến trúc](docs/extended-architecture.md), [học liệu](docs/curriculum-guide.md).

## Kiểm tra và minh chứng

`npm test` cần Node.js 24+ và chạy bộ kiểm tra hiện có. Thay đổi tài liệu không thay thế kiểm tra giao diện. Báo cáo các lượt kiểm tra trước nằm trong [docs/final/report.md](docs/final/report.md) và [docs/video-verification.md](docs/video-verification.md); đó là lịch sử kiểm chứng theo phiên bản, không phải khẳng định mọi mục Mốc 1 đã được giảng viên duyệt.

Nhóm phải bổ sung link GitHub, PR, thiết kế, bảng LMS và minh chứng tự sửa thực tế. Mỗi giao diện thực tế được duyệt cần video OBS theo đề BTL; xác nhận lịch nộp từng loại minh chứng với thông báo LMS. Không đưa tệp ghi hình lớn, thông tin đăng nhập hoặc dữ liệu cá nhân thật vào repo.

## Mở rộng học qua video

Sinh viên: [Học qua video](pages/student-video.html), cũng có trong sidebar/dashboard. Giảng viên: [Xây dựng học liệu → Video](pages/teacher-content-build.html). Đây là màn mở rộng, không thay bất kỳ màn nào trong 16 core. Có 3 MP4 bài giảng gốc A2/B1/B2, transcript EN/VI theo mốc, tra từ/Cần ôn, bài tập và tiến độ từng SV. Backend JSON cục bộ hướng dẫn tại [docs/video-backend.md](docs/video-backend.md); chạy với `npm start`. Xem [kiến trúc video](docs/video-learning.md) và [kết quả kiểm chứng trước đó](docs/video-verification.md).

## Mốc 2 · Giao diện và kiểm thử

[Báo cáo và phân công](docs/milestone-2-submission.md) · [Thiết kế Figma](https://www.figma.com/design/k4KVjsjVuRT9DmhxkHLfgc?node-id=6-2) · [Khai báo AI](docs/ai-usage-report.md)
