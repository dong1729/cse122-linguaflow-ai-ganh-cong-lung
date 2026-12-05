# Kiểm kê màn hình — Mốc 1

Lớp CSE122-67TTNT02 · Nhóm AI Gánh Còng Lưng. Căn cứ S1 mục 8 và S2 (source-register.md). Có đúng **16 màn hình cốt lõi**: Khách 3, Sinh viên 5, Giảng viên 5, Admin 3. Common UI không cộng vào số 16.

SV1 = NGUYỄN HOÀ ĐÔNG; SV2 = PHAM XUAN PHU; SV3 = NGUYEN ANH DUONG. “Owner” là người chịu trách nhiệm và giải thích phần đó; mã nguồn đang có không chứng minh người đó đã tự viết.

## Bảng nghiệp vụ và quyền sở hữu

C = tạo, R = đọc, U = cập nhật, D = xóa; D (soft) = lưu trữ/vô hiệu hóa, giữ lịch sử. L = Loading, E = Empty, S = Success, X = Error. Các trạng thái chờ/hoàn thành/lưu trữ chỉ áp dụng nơi có nghiệp vụ tương ứng; không ép thêm nút lưu trữ ở trang đăng ký.

| Mã | Vai trò / màn hình | Tệp | Mục tiêu | CRUD | Dữ liệu | Trạng thái chính | Owner / review | Task |
|---|---|---|---|---|---|---|---|---|
| G01 | guest / Home | `index.html` | Giới thiệu cấp độ và mở học thử | R | topics, vocabSets, lessons | L/E/X; catalogue active/archive | SV1 / SV3 | LF-M1-08 |
| G02 | guest / Visitor preview | `pages/visitor-preview.html` | Trải nghiệm thẻ và quiz không lưu tiến độ | R | flashcards, quizzes | L/E/X/S; quiz correct/incorrect | SV1 / SV2 | LF-M1-09 |
| G03 | guest / Register | `pages/register.html` | Đăng ký student/teacher và cấp độ | C | users | Empty form / validation / L/S/X / disabled | SV1 / SV2 | LF-M1-10 |
| S01 | student / Student dashboard | `pages/student-dashboard.html` | Nhìn tiến độ và chọn bài luyện tiếp | R | quizResults, progressLogs, cardReviews, assignments | L/E/X; active/completed; AI optional states | SV1 / SV3 | LF-M1-11 |
| S02 | student / Student flashcard | `pages/student-flashcard.html` | Lật thẻ, nghe và lưu mức ghi nhớ | R/U | vocabSets, flashcards, cardReviews | L/E/X/S; new/review/remembered; disabled; archive hidden | SV1 / SV2 | LF-M1-12 |
| S03 | student / Student listening | `pages/student-listening.html` | Nghe, điền từ, đối chiếu transcript | C/R | listeningLessons, progressLogs, personalWords | L/E/X/S; pending/completed; audio fallback | SV1 / SV2 | LF-M1-13 |
| S04 | student / Student quiz | `pages/student-quiz.html` | Chọn đáp án, xem giải thích và lưu điểm | C/R | quizzes, quizResults, progressLogs | L/E/X/S; unanswered/in progress/completed; disabled | SV1 / SV2 | LF-M1-14 |
| S05 | student / Student submission | `pages/student-submission.html` | Nộp bài, cập nhật khi cho phép, xem feedback | C/R/U | assignments, submissions, drafts | L/E/X/S; draft/pending/late/graded/locked | SV1 / SV2 | LF-M1-15 |
| T01 | teacher / Teacher dashboard | `pages/teacher-dashboard.html` | Theo dõi lớp, tìm SV cần hỗ trợ | R | users, assignments, submissions, results, logs | L/E/X; missing/late/pending/completed | SV2 / SV3 | LF-M1-16 |
| T02 | teacher / Teacher vocabulary | `pages/teacher-vocab-manage.html` | Quản lý chủ đề, bộ từ, thẻ từ | C/R/U/D | topics, vocabSets, flashcards | L/E/X/S; active/archived; delete blocked; disabled | SV2 / SV1 | LF-M1-17 |
| T03 | teacher / Teacher content builder | `pages/teacher-content-build.html` | Dựng bài nghe và quiz theo cấp độ | C/R/U/D | listeningLessons, quizzes | L/E/X/S; draft/active/archived; delete blocked | SV2 / SV1 | LF-M1-18 |
| T04 | teacher / Teacher assignments | `pages/teacher-assignment.html` | Giao bài theo kỹ năng, hạn và người nhận | C/R/U | assignments, users, submissions | L/E/X/S; active/archived; missing/late/completed | SV2 / SV1 | LF-M1-19 |
| T05 | teacher / Teacher grading | `pages/teacher-grading.html` | Đọc/nghe mô phỏng, chấm và công bố | R/U | submissions, assignments, users | L/E/X/S; pending/graded/late; stale conflict | SV2 / SV1 | LF-M1-20 |
| A01 | admin / Admin dashboard | `pages/admin-dashboard.html` | Theo dõi quy mô và hoạt động hệ thống | R | users, materials, results, submissions, logs | L/E/X; active/disabled/archived | SV3 / SV2 | LF-M1-21 |
| A02 | admin / Admin users | `pages/admin-user-management.html` | Quản lý tài khoản, vai trò và trạng thái | C/R/U/D (soft) | users | L/E/X/S; active/disabled/archived; self-lock blocked | SV3 / SV2 | LF-M1-22 |
| A03 | admin / Admin configuration | `pages/admin-config.html` | Quản lý chủ đề và mô tả danh mục | C/R/U | topics, config | L/E/X/S; active/archived where applicable | SV3 / SV2 | LF-M1-23 |

## Kiểm kê frame và bằng chứng

Đã xác nhận các tệp HTML tồn tại cục bộ. Các ô còn lại chỉ đánh dấu khi có frame/link và người review thật; SVG hỗ trợ dựng wireframe không được nhận là file Figma đã hoàn tất.

| Mã | Tệp cục bộ | Desktop frame | Mobile frame | States | Prototype | Review | OBS khi đến mốc |
|---|---|---|---|---|---|---|---|
| G01 | [x] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| G02 | [x] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| G03 | [x] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| S01 | [x] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| S02 | [x] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| S03 | [x] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| S04 | [x] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| S05 | [x] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| T01 | [x] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| T02 | [x] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| T03 | [x] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| T04 | [x] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| T05 | [x] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| A01 | [x] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| A02 | [x] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| A03 | [x] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |

Tên frame chuẩn: `<screen-id>-<English-name>/Desktop/Default` và `/Mobile/Default`. State frame thay Default bằng Loading/Empty/Error/Pending/Completed/Archived khi phù hợp. Chi tiết bố cục xem ../design/wireframe-spec.md; dữ liệu máy đọc ở ../design/screen-manifest.json.

## Màn hình/thành phần dùng chung

| Mã | Tên | Vị trí / loại | Nội dung và trạng thái | Owner / review | Task | Trạng thái thiết kế |
|---|---|---|---|---|---|---|
| C01 | App shell & mobile navigation | Component/composed frame | Sidebar, topbar, active item, drawer mở/đóng, focus, logout | SV3 / SV1 | LF-M1-06 | Có spec; chưa có frame online |
| C02 | Demo login | Modal/state trên trang chủ | Chọn tài khoản đúng vai trò; chưa có tài khoản hoạt động; không dùng mật khẩu thật | SV1 / SV2 | LF-M1-07 | Có spec; chưa có frame online |
| C03 | Route/role guard | Shared view trong main.js | Chưa có phiên, sai vai trò, tài khoản bị khóa; CTA đăng nhập/quay về | SV3 / SV2 | LF-M1-07 | Có spec; chưa có frame online |
| C04 | Not found | Shared view dự kiến, không phải core thứ 17 | URL không tồn tại, quay về trang chủ hoặc dashboard; không hiển thị thông tin nội bộ | SV3 / SV1 | LF-M1-07 | Đã có `404.html`; cần cấu hình custom 404 trên hosting |
| C05 | Editor & confirmation dialog | Component | Thêm/sửa, required/invalid, Saving, hủy; xác nhận xóa/lưu trữ/reset | SV2 / SV3 | LF-M1-06 | Có spec; chưa có frame online |
| C06 | Feedback & retry | Component | Toast thành công, lỗi cạnh trường, lỗi mạng có Retry/giữ nháp | SV3 / SV1 | LF-M1-06 | Có spec; chưa có frame online |
| C07 | Account controls | Topbar component | Tên, vai trò, level, dark/light và đăng xuất; không thêm trang profile ngoài phạm vi | SV3 / SV2 | LF-M1-06 | Có spec; chưa có frame online |
| C08 | State gallery | Design-only page | Bộ mẫu Loading/Empty/Success/Error/Pending/Rejected/Completed/Archived/Disabled | SV3 / SV1 | LF-M1-24 | Đã có trang minh họa `pages/state-gallery.html`; frame online chưa có |
| C09 | AI review panel | Component tùy chọn | Input/Validation/Processing/Result/Explanation/Accept/Edit/Reject/Retry/Manual | SV2 / SV1 | LF-M1-06 | Có spec; chưa có frame online |

Nếu giảng viên duyệt một shared view thành giao diện độc lập, bổ sung vào danh sách OBS theo quy định; không mặc định rằng chỉ cần đúng 16 video bất kể số màn được duyệt.

## Checklist áp dụng cho mỗi màn hình

- [ ] Có mục tiêu, vai trò, đường dẫn, dữ liệu và quyền rõ ràng.
- [ ] Có Desktop/Mobile từ wireframe đến mockup; label và tên layer có nghĩa.
- [ ] Có search/filter/form validation đúng nghiệp vụ, không chỉ nút trang trí.
- [ ] Có Loading/Empty/Error; Success/Pending/Completed/Archived/Disabled khi phù hợp.
- [ ] Có liên kết đi/đến và hành động quay lại; không có dead end.
- [ ] Dùng token/component chung; đủ tương phản và kích thước đọc, bàn phím/focus.
- [ ] Có task, owner, reviewer, link frame và bằng chứng review.
- [ ] Có nhánh/commit/PR phù hợp khi đưa vào kho và nhật ký AI/tự sửa.
- [ ] Có kế hoạch OBS, thao tác sửa và khả năng tự làm lại theo đề.


## Màn mở rộng ngoài 16 core

| Mã | Màn / vị trí | Owner / review đề xuất | Trạng thái |
|---|---|---|---|
| V01 | pages/student-video.html; học video/transcript/tra từ/bài tập/tiến độ | SV1 / SV2 | Có code và 3 video mẫu; chưa có frame/review online |
| V02 | Tab Video trong teacher-content-build.html, không phải trang mới | SV2 / SV3 | Có editor/preview/CRUD; cần review UI thủ công |
| V03 | pages/content-sources.html; admin/giảng viên kiểm soát kênh và video nguồn | SV1 / SV2 | Có code, Mock API/LocalStorage, 9 test Node; chưa có frame/review online |
| V04 | pages/student-personal-learning.html; mở rộng lộ trình cá nhân hóa do thành viên nhóm cung cấp, gồm dashboard, placement, luyện 4 kỹ năng, reward/profile | Nhóm (cần xác nhận tác giả source) | Đã nối các công cụ vào nav sinh viên; lượt luyện mới vào nhật ký Mock API chung; XP và hồ sơ tự học lưu theo tài khoản |

Chi tiết và giới hạn: [video-learning.md](video-learning.md), [video-verification.md](video-verification.md). Không cộng V01/V02/V03 để thay bất kỳ màn core nào.
