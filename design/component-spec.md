# Component & UI specification — LinguaFlow

Mốc 1 · CSE122-67TTNT02 · AI Gánh Còng Lưng. Owner SV3 (NGUYEN ANH DUONG); nghiệp vụ form/AI phối hợp SV2; độ đọc/accessibility phối hợp SV1. Đây là đặc tả để nhóm dựng, không phải bằng chứng file Figma/Canva đã tồn tại.

## 1. Tổ chức file thiết kế

Tạo một file chính có tên `LinguaFlow_CSE122_67TTNT02_M1`. Các page: `00-Overview`, `01-Foundations`, `02-Components`, `03-Guest`, `04-Student`, `05-Teacher`, `06-Admin`, `07-States`, `08-Prototype`, `09-Review`.

Overview ghi nhóm/thành viên, phạm vi 16 core, link repo/board khi có, legend trạng thái và ngày review. Đặt note cạnh frame nêu screenId, owner, dữ liệu, CTA, rule và task. Không đặt tài liệu giảng giải logic vào nội dung hiển thị cho người học.

Tên component: `Button`, `TextField`, `Select`, `Badge`, `Card`, `Table`, `Dialog`, `Toast`, `EmptyState`, `Player`, `Flashcard`, `QuizOption`, `AIReviewPanel`, `AppShell`. Tên frame: `S02-Student-Flashcard/Desktop/Default`; tên layer: `Header`, `Toolbar`, `StudyCard`, `PrimaryAction`, `Feedback`. Dùng English hoặc tiếng Việt không dấu trong tên layer/file để dễ dùng lại.

Figma: tạo variables/styles, auto layout, component sets/variants và instance. Canva: dùng trang foundations và các nhóm component mẫu, nhân bản có kiểm soát; ghi bảng variants vì không coi nhóm Canva tương đương Figma component set. Dùng prototype/link trong khả năng của công cụ, phần không mô phỏng được ghi note.

## 2. Foundations

### Màu tham chiếu giao diện hiện tại

| Token thiết kế | Light | Dark | Vai trò |
|---|---|---|---|
| color/background | #F6F7FB | #171925 | Nền trang |
| color/surface | #FFFFFF | #222536 | Card, form, dialog |
| color/text/primary | #20233D | #F1F2FC | Nội dung chính |
| color/text/secondary | #697089 | #B0B6CC | Metadata, mô tả |
| color/border | #E7E9F2 | #383C50 | Viền/đường phân tách |
| color/primary | #6050DC | #A99BFF | Link, nhận diện, focus theme |
| color/primary-soft | #EEEBFF | #363055 | Selection và vùng hỗ trợ |
| color/success | #16816C | Kiểm tra lại trên nền dark | Đúng/hoàn thành |
| color/error | #BC3650 | Kiểm tra lại trên nền dark | Lỗi/khóa |
| color/warning | #976217 trên #FFF2DB | Dùng variant dark có kiểm tra | Chờ xử lý/cần chú ý |

Primary button giữ nền #6050DC và chữ trắng theo code. Không mặc định mọi cặp token đều đạt tương phản; reviewer đo màu chữ và nền thực tế, mục tiêu body 4.5:1 và thành phần/large text 3:1. Đúng/sai luôn có icon/nhãn, không chỉ xanh/đỏ.

### Typography và kích thước

Font Be Vietnam Pro; fallback system sans-serif. Body 16px/1.6; label/table 14–16px; metadata phụ 12–14px; H1 32px desktop/26px mobile; H2 20–24px; H3 16–18px. Ví dụ từ vựng 40–48px desktop, 32–36px mobile, có wrap khi từ dài. Dùng rem trong code và tránh đóng khung làm cắt chữ khi zoom.

Spacing scale: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64. Radius: input/button 8–10, card 16, dialog 18–20. Border 1px, focus 3px có offset. Hit area mục tiêu 44×44px trên mobile; nhóm nút sát nhau phải có khoảng cách.

## 3. Grid và hành vi responsive

| Bối cảnh | Khung / bố cục | Quy tắc |
|---|---|---|
| Desktop chính | 1440×1024 | Sidebar 248px, topbar 84px, content padding 40px; 12 cột trong content, gutter 24px |
| Guest desktop | 1440×1024 | Không sidebar; content max 1240px, header/hero/các vùng học thử |
| Tablet kiểm tra | 768×1024 | Metric 2 cột; rail phụ xuống dưới; bảng có cuộn nội bộ |
| Mobile chính | Viewport 390×844 | Gutter 18–20px, một cột; sidebar thành drawer; nội dung dài cuộn dọc |
| Mobile artboard | 390×1600 hoặc cao hơn | SVG mẫu thể hiện nội dung dài; khi tạo prototype đặt viewport 390×844 và vertical scrolling |

Breakpoint tham khảo: ≤760px mobile, 761–1100px tablet, >1100px desktop. Không ép text 16px xuống 10px để giữ bảng trên mobile. Form 2 cột chuyển 1 cột; button group wrap hoặc stacked; CTA vẫn nhìn/đọc được. Màn learner ưu tiên bài học trước biểu đồ hoặc panel AI phụ.

## 4. Component variants

| Component | Props/variants cần dựng | Nội dung và tương tác |
|---|---|---|
| Button | kind=primary/secondary/destructive/icon; state=default/hover/focus/pressed/disabled/loading | Chỉ một CTA chính theo vùng; loading giữ kích thước, vô hiệu submit lặp; icon-only có accessible name |
| TextField/Textarea | state=empty/filled/focus/invalid/disabled/readonly; help/error | Label luôn hiện, required có giải thích, lỗi cạnh trường; không chỉ dùng placeholder |
| Select/Filter | all/selected/disabled/empty-options | Có lựa chọn xóa bộ lọc, tìm+lọc kết hợp, hiển thị tổng số kết quả |
| Card/Metric | regular/lesson/stat/selected/empty | Tên, metadata đúng đơn vị, trạng thái và CTA; metric không có dữ liệu dùng “—”/giải thích |
| Badge | active/draft/pending/rejected/late/completed/disabled/archived | Text nêu nghiệp vụ; “Đã chấm” khác “Đã nộp”; không dùng chấm màu trang trí |
| Table | populated/empty/loading/error; row selected | Header, wrap, action label; mobile cuộn ngang trong vùng; dữ liệu quan trọng không ẩn chỉ bằng hover |
| Dialog | editor/confirm; normal/saving/error | Heading, mô tả hệ quả, Hủy/Lưu; Escape hủy, focus trở lại nút mở; destructive không mặc định là nút được kích hoạt bằng Enter |
| Toast/InlineAlert | success/error/info/warning | Không dùng toast làm nơi duy nhất báo lỗi form; text ngắn, aria-live, không chặn thao tác |
| AppShell | role=student/teacher/admin; nav=expanded/mobile-open/mobile-closed | Active navigation, tên/role/level, theme, logout; menu keyboard được và có nút đóng |
| Flashcard | side=front/back; review=new/review/remembered; availability=due/future | Word/IPA/type, nghĩa/câu EN–VI; flip và đánh giá là hai hành động tách biệt |
| Player | stopped/playing/paused/unavailable; source=speech/audio/mock | Play/pause/rate/replay, nguồn mô phỏng rõ; không hiển thị thời gian seek giả như audio thật |
| QuizOption | unanswered/selected/correct/incorrect/disabled | Radio label lớn, giải thích theo từng phương án; khóa lựa chọn sau khi chốt câu nếu quy tắc quiz như vậy |
| ProgressChart | populated/empty/insufficient | Trục/đơn vị/thời gian, nhãn số, mô tả hoặc bảng thay thế; không cho empty chart trông như điểm 0 |
| AIReviewPanel | idle/invalid/processing/result/accepted/rejected/error/manual/empty | Nguồn quy tắc, giải thích, input thay đổi làm kết quả cũ cần tạo lại; Accept chưa tự công bố điểm |

## 5. State gallery tối thiểu

| Mã | State | Copy gợi ý | Hành động hợp lệ | Ví dụ |
|---|---|---|---|---|
| ST01 | Loading | “Đang tải bài luyện…” | Chờ; hủy nếu thao tác dài | List/material/dashboard skeleton |
| ST02 | Empty chưa có dữ liệu | “Chưa có bài được giao.” | Quay về luyện tập; GV có Tạo bài | S05, T04 |
| ST03 | Empty do bộ lọc | “Không có kết quả phù hợp.” | Xóa bộ lọc | T02, A02 |
| ST04 | Success | “Đã lưu bộ từ.” | Tiếp tục hoặc xem bản ghi | CRUD, nộp/chấm |
| ST05 | Error | “Chưa tải được dữ liệu. Hãy thử lại.” | Retry / giữ nháp / thủ công | Lỗi Mock API, ghi bộ nhớ |
| ST06 | Pending | “Đã nộp — Chờ chấm.” | Xem bài; cập nhật nếu còn hạn/chưa chấm | S05/T05 |
| ST07 | Completed | “Đã chấm — 8/10.” hoặc “Đã hoàn thành quiz.” | Xem feedback / làm lượt mới | T05/S04/S05 |
| ST08 | Archived | “Đã lưu trữ. Lịch sử vẫn được giữ.” | Xem khi có quyền / khôi phục nếu hỗ trợ | T02/T03/A02 |
| ST09 | Disabled | “Bài đã chấm nên không thể sửa.” | Xem phản hồi | S05, admin tự khóa bị chặn |
| ST10 | Conflict/validation | “Bài nộp đã thay đổi; hãy mở lại trước khi chấm.” | Tải dữ liệu mới / sửa input | T05/G03 |
| ST12 | Rejected | “Đã từ chối gợi ý; nội dung gốc được giữ.” | Chỉnh đầu vào / Retry / dùng thủ công | C09, AI-1/AI-2/AI-3 |
| ST11 | AI insufficient/error | “Chưa có câu sai hoặc thẻ cần ôn.” | Luyện trước / Retry / dùng thủ công | AI-3/AI-2 |

Xóa, lưu trữ và vô hiệu hóa không cùng nghĩa. Lưu trữ giữ liên kết; vô hiệu hóa chặn đăng nhập; xóa vật lý chỉ khi không còn dữ liệu tham chiếu. Trong prototype phải có cả confirm và lỗi bị chặn.

## 6. Kế hoạch dựng mockup từ SVG

Nhập SVG ở wireframes/ hoặc vẽ lại theo cấu trúc. SVG chỉ là khung low-fidelity, chưa tự có Auto Layout/component constraints. Dựng lại các vùng thành frame, thay hộp bằng component instance, điền dữ liệu thật từ db.json, thêm màu/typography/spacing theo token, bổ sung state và nối prototype. Không tô màu SVG rồi coi là đã có interaction.

Desktop mỗi màn có một default; mobile là một default khác. Ưu tiên trạng thái cho S02/S03/S04/S05/T02/T03/T04/T05/A02; các màn tổng quan cần loading/empty/error. Component gallery tập trung variants để tránh nhân bản mọi tổ hợp không có ý nghĩa.

## 7. Checklist review component

- [ ] Tên layer/variant ổn định, không dùng Rectangle 123 làm tên nghiệp vụ.
- [ ] Mọi input có label/error/disabled; radio/checkbox có vùng bấm đủ lớn.
- [ ] Focus keyboard rõ, thứ tự đi theo nội dung; dialog/drawer có thoát và khôi phục focus.
- [ ] Không tràn ngang trang ở 390px; bảng được xử lý riêng.
- [ ] Dark mode được kiểm tra riêng nếu đưa vào phạm vi mockup, không chỉ đảo màu.
- [ ] Không dùng metric/ảnh/audio có vẻ thật khi dữ liệu chỉ mô phỏng.
- [ ] Reviewer ghi nhận nhận xét, quyết định và ngày; không để checklist thay bằng chứng.

## Phạm vi Rejected

Rejected áp dụng khi người dùng từ chối gợi ý AI; không tự chuyển bài nộp sang rejected vì nghiệp vụ hiện tại không quy định giảng viên trả bài theo trạng thái này. Accept chuyển vào nội dung nháp/form, Save/Publish là bước riêng. Xem [ma trận state](state-coverage.md) để kiểm tra mọi state bắt buộc.
