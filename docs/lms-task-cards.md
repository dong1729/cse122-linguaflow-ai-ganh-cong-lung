# Thẻ công việc đề xuất để nhập lên LMS

Lớp CSE122-67TTNT02 · Nhóm AI Gánh Còng Lưng. Đây là nội dung để nhóm nhập, chưa đăng lên LMS. CSV không bảo đảm LMS hỗ trợ import; nếu không có chức năng import thì copy từng thẻ. JSON dùng để đối chiếu mã/owner/phụ thuộc.

## Cột và quy tắc trạng thái

TỒN ĐỌNG → CẦN LÀM → ĐANG LÀM → CHỜ DUYỆT → HOÀN THÀNH. Nếu LMS chỉ có trạng thái sẵn, dùng trạng thái tương đương và ghi trong mô tả. “Chờ duyệt” nghĩa là tài liệu/spec nháp đã có; chỉ Hoàn thành sau reviewer xác nhận DoD. SVG cục bộ chưa hoàn thành task mockup trên Figma.

Hạn Mốc 1 theo brief người dùng: **06/12/2026**, múi giờ Asia/Ho_Chi_Minh; chưa đối chiếu thông báo LMS và giờ đóng bài. Các hạn ISO trong bảng là **kế hoạch nội bộ đề xuất 02–06/12/2026**, thay lịch D0–D6 trước đây; chưa phải các hạn đã nhập lên LMS. Xem milestone-1-closeout-plan.md. SV1 = NGUYỄN HOÀ ĐÔNG; SV2 = PHAM XUAN PHU; SV3 = NGUYEN ANH DUONG.

Mỗi thẻ cần: mã + tên, owner, reviewer, phạm vi/tệp/màn hình, deadline, phụ thuộc, nhánh, DoD, link thiết kế/commit/PR/OBS và ghi chú AI. Không ghi phần chưa có bằng chứng thành hoàn thành.

## Danh sách nhanh

| Mã | Công việc | Owner / review | Hạn đề xuất | Trạng thái ban đầu |
|---|---|---|---|---|
| LF-M1-01 | Chốt nguồn, P1–P4 và O1–O7 | SV1 / SV2 | 2026-12-02 | Chờ duyệt |
| LF-M1-02 | Chuẩn hóa cấu trúc repo và README | SV1 / SV3 | 2026-12-02 | Chờ duyệt |
| LF-M1-03 | Xác nhận phân công chính và trách nhiệm chéo | SV1 / SV2 | 2026-12-02 | Chờ duyệt |
| LF-M1-04 | Chốt inventory 16 core và common UI | SV3 / SV1 | 2026-12-02 | Chờ duyệt |
| LF-M1-05 | Dựng foundations và grid Desktop/Mobile | SV3 / SV1 | 2026-12-03 | Cần làm |
| LF-M1-06 | Dựng thư viện components và variants | SV3 / SV2 | 2026-12-03 | Cần làm |
| LF-M1-07 | Dựng sitemap, auth/guard và common views | SV2 / SV3 | 2026-12-03 | Cần làm |
| LF-M1-08 | Wireframe + mockup G01 Home | SV1 / SV3 | 2026-12-04 | Cần làm |
| LF-M1-09 | Wireframe + mockup G02 Visitor preview | SV1 / SV2 | 2026-12-04 | Cần làm |
| LF-M1-10 | Wireframe + mockup G03 Register | SV1 / SV2 | 2026-12-04 | Cần làm |
| LF-M1-11 | Wireframe + mockup S01 Student dashboard | SV1 / SV3 | 2026-12-04 | Cần làm |
| LF-M1-12 | Wireframe + mockup S02 Student flashcard | SV1 / SV2 | 2026-12-04 | Cần làm |
| LF-M1-13 | Wireframe + mockup S03 Student listening | SV1 / SV2 | 2026-12-04 | Cần làm |
| LF-M1-14 | Wireframe + mockup S04 Student quiz | SV1 / SV2 | 2026-12-04 | Cần làm |
| LF-M1-15 | Wireframe + mockup S05 Student submission | SV1 / SV2 | 2026-12-04 | Cần làm |
| LF-M1-16 | Wireframe + mockup T01 Teacher dashboard | SV2 / SV3 | 2026-12-04 | Cần làm |
| LF-M1-17 | Wireframe + mockup T02 Teacher vocabulary | SV2 / SV1 | 2026-12-04 | Cần làm |
| LF-M1-18 | Wireframe + mockup T03 Teacher content builder | SV2 / SV1 | 2026-12-04 | Cần làm |
| LF-M1-19 | Wireframe + mockup T04 Teacher assignments | SV2 / SV1 | 2026-12-04 | Cần làm |
| LF-M1-20 | Wireframe + mockup T05 Teacher grading | SV2 / SV1 | 2026-12-04 | Cần làm |
| LF-M1-21 | Wireframe + mockup A01 Admin dashboard | SV3 / SV2 | 2026-12-04 | Cần làm |
| LF-M1-22 | Wireframe + mockup A02 Admin users | SV3 / SV2 | 2026-12-04 | Cần làm |
| LF-M1-23 | Wireframe + mockup A03 Admin configuration | SV3 / SV2 | 2026-12-04 | Cần làm |
| LF-M1-24 | Dựng state gallery cho từng nghiệp vụ | SV3 / SV1 | 2026-12-05 | Cần làm |
| LF-M1-25 | Nối prototype 5 luồng xuyên vai trò | SV2 / SV1 | 2026-12-05 | Cần làm |
| LF-M1-26 | Review Desktop/Mobile và accessibility | SV3 / SV1 | 2026-12-05 | Cần làm |
| LF-M1-27 | Chốt data contract và trạng thái liên vai trò | SV2 / SV3 | 2026-12-03 | Chờ duyệt |
| LF-M1-28 | Cập nhật AI usage và kế hoạch tự làm lại | SV1 / SV2 | 2026-12-03 | Chờ duyệt |
| LF-M1-29 | Review chéo và chốt minh chứng Mốc 1 | SV3 / SV2 | 2026-12-06 | Cần làm |
| LF-M1-30 | Hoàn thiện báo cáo tiến độ Mốc 1 | SV1 / SV3 | 2026-12-06 | Cần làm |
| LF-M1-31 | Tạo/liên kết GitHub và cấu hình review | SV1 / SV3 | 2026-12-03 | Cần làm |
| LF-M1-32 | Nhập thẻ và deadline thật lên bảng LMS | SV1 / SV2 | 2026-12-03 | Cần làm |

## Nội dung từng thẻ

### LF-M1-01 — Chốt nguồn, P1–P4 và O1–O7

- Phụ trách: NGUYỄN HOÀ ĐÔNG (SV1); review: PHAM XUAN PHU.
- Phạm vi: `docs/project-proposal.md; docs/source-register.md`.
- Hạn: 2026-12-02 (kế hoạch nội bộ, UTC+07:00; chưa xác nhận trên LMS); trạng thái: Chờ duyệt.
- Phụ thuộc: Không.
- Nhánh đề xuất: `feature/lf-m1-01-scope` (chưa khẳng định nhánh đã tạo).
- Điều kiện hoàn thành: Đối chiếu đề; phân biệt yêu cầu Mốc 1 và phần AI tùy chọn; nhóm xác nhận phạm vi.
- Minh chứng cần điền: link frame; link commit/PR; người/ngày review; OBS khi đến mốc.

### LF-M1-02 — Chuẩn hóa cấu trúc repo và README

- Phụ trách: NGUYỄN HOÀ ĐÔNG (SV1); review: NGUYEN ANH DUONG.
- Phạm vi: `README.md; .gitignore; .github/`.
- Hạn: 2026-12-02 (kế hoạch nội bộ, UTC+07:00; chưa xác nhận trên LMS); trạng thái: Chờ duyệt.
- Phụ thuộc: LF-M1-01.
- Nhánh đề xuất: `feature/lf-m1-02-repo` (chưa khẳng định nhánh đã tạo).
- Điều kiện hoàn thành: Có cây thư mục, cách chạy, quy ước Git/commit và không đưa thông tin nhạy cảm vào repo.
- Minh chứng cần điền: link frame; link commit/PR; người/ngày review; OBS khi đến mốc.

### LF-M1-03 — Xác nhận phân công chính và trách nhiệm chéo

- Phụ trách: NGUYỄN HOÀ ĐÔNG (SV1); review: PHAM XUAN PHU.
- Phạm vi: `docs/team-assignment.md`.
- Hạn: 2026-12-02 (kế hoạch nội bộ, UTC+07:00; chưa xác nhận trên LMS); trạng thái: Chờ duyệt.
- Phụ thuộc: LF-M1-01.
- Nhánh đề xuất: `feature/lf-m1-03-team` (chưa khẳng định nhánh đã tạo).
- Điều kiện hoàn thành: Cả ba có màn hình chính, reviewer và nhiệm vụ HTML/CSS/JS/Git/giải thích.
- Minh chứng cần điền: link frame; link commit/PR; người/ngày review; OBS khi đến mốc.

### LF-M1-04 — Chốt inventory 16 core và common UI

- Phụ trách: NGUYEN ANH DUONG (SV3); review: NGUYỄN HOÀ ĐÔNG.
- Phạm vi: `docs/screen-list.md; design/screen-manifest.json`.
- Hạn: 2026-12-02 (kế hoạch nội bộ, UTC+07:00; chưa xác nhận trên LMS); trạng thái: Chờ duyệt.
- Phụ thuộc: LF-M1-01; LF-M1-03.
- Nhánh đề xuất: `feature/lf-m1-04-inventory` (chưa khẳng định nhánh đã tạo).
- Điều kiện hoàn thành: Đúng 3/5/5/3, đủ CRUD/state/owner/task, common không cộng vào 16.
- Minh chứng cần điền: link frame; link commit/PR; người/ngày review; OBS khi đến mốc.

### LF-M1-05 — Dựng foundations và grid Desktop/Mobile

- Phụ trách: NGUYEN ANH DUONG (SV3); review: NGUYỄN HOÀ ĐÔNG.
- Phạm vi: `design/component-spec.md`.
- Hạn: 2026-12-03 (kế hoạch nội bộ, UTC+07:00; chưa xác nhận trên LMS); trạng thái: Cần làm.
- Phụ thuộc: LF-M1-04.
- Nhánh đề xuất: `feature/lf-m1-05-foundations` (chưa khẳng định nhánh đã tạo).
- Điều kiện hoàn thành: Có màu/type/spacing, 1440px và 390px, tên token/layer thống nhất; link frame foundations thật.
- Minh chứng cần điền: link frame; link commit/PR; người/ngày review; OBS khi đến mốc.

### LF-M1-06 — Dựng thư viện components và variants

- Phụ trách: NGUYEN ANH DUONG (SV3); review: PHAM XUAN PHU.
- Phạm vi: `design/component-spec.md; C01/C05/C06/C07/C09`.
- Hạn: 2026-12-03 (kế hoạch nội bộ, UTC+07:00; chưa xác nhận trên LMS); trạng thái: Cần làm.
- Phụ thuộc: LF-M1-05.
- Nhánh đề xuất: `feature/lf-m1-06-components` (chưa khẳng định nhánh đã tạo).
- Điều kiện hoàn thành: Button/input/select/card/table/dialog/badge/player/AI panel đủ states, dùng instance trong mockup.
- Minh chứng cần điền: link frame; link commit/PR; người/ngày review; OBS khi đến mốc.

### LF-M1-07 — Dựng sitemap, auth/guard và common views

- Phụ trách: PHAM XUAN PHU (SV2); review: NGUYEN ANH DUONG.
- Phạm vi: `design/prototype-flows.md; C02/C03/C04`.
- Hạn: 2026-12-03 (kế hoạch nội bộ, UTC+07:00; chưa xác nhận trên LMS); trạng thái: Cần làm.
- Phụ thuộc: LF-M1-04; LF-M1-06.
- Nhánh đề xuất: `feature/lf-m1-07-common-flows` (chưa khẳng định nhánh đã tạo).
- Điều kiện hoàn thành: Có role entry, quay lại và fallback; guard/404 không dẫn vào vai trò sai.
- Minh chứng cần điền: link frame; link commit/PR; người/ngày review; OBS khi đến mốc.

### LF-M1-08 — Wireframe + mockup G01 Home

- Phụ trách: NGUYỄN HOÀ ĐÔNG (SV1); review: NGUYEN ANH DUONG.
- Phạm vi: `index.html; design/wireframes/g01-*`.
- Hạn: 2026-12-04 (kế hoạch nội bộ, UTC+07:00; chưa xác nhận trên LMS); trạng thái: Cần làm.
- Phụ thuộc: LF-M1-06; LF-M1-07.
- Nhánh đề xuất: `feature/lf-m1-08-screen-g01` (chưa khẳng định nhánh đã tạo).
- Điều kiện hoàn thành: Có frame G01 Desktop/Mobile, nội dung thật, states phù hợp, navigation vào/ra, dùng components và review bởi SV3; gắn link frame online.
- Minh chứng cần điền: link frame; link commit/PR; người/ngày review; OBS khi đến mốc.

### LF-M1-09 — Wireframe + mockup G02 Visitor preview

- Phụ trách: NGUYỄN HOÀ ĐÔNG (SV1); review: PHAM XUAN PHU.
- Phạm vi: `pages/visitor-preview.html; design/wireframes/g02-*`.
- Hạn: 2026-12-04 (kế hoạch nội bộ, UTC+07:00; chưa xác nhận trên LMS); trạng thái: Cần làm.
- Phụ thuộc: LF-M1-06; LF-M1-07.
- Nhánh đề xuất: `feature/lf-m1-09-screen-g02` (chưa khẳng định nhánh đã tạo).
- Điều kiện hoàn thành: Có frame G02 Desktop/Mobile, nội dung thật, states phù hợp, navigation vào/ra, dùng components và review bởi SV2; gắn link frame online.
- Minh chứng cần điền: link frame; link commit/PR; người/ngày review; OBS khi đến mốc.

### LF-M1-10 — Wireframe + mockup G03 Register

- Phụ trách: NGUYỄN HOÀ ĐÔNG (SV1); review: PHAM XUAN PHU.
- Phạm vi: `pages/register.html; design/wireframes/g03-*`.
- Hạn: 2026-12-04 (kế hoạch nội bộ, UTC+07:00; chưa xác nhận trên LMS); trạng thái: Cần làm.
- Phụ thuộc: LF-M1-06; LF-M1-07.
- Nhánh đề xuất: `feature/lf-m1-10-screen-g03` (chưa khẳng định nhánh đã tạo).
- Điều kiện hoàn thành: Có frame G03 Desktop/Mobile, nội dung thật, states phù hợp, navigation vào/ra, dùng components và review bởi SV2; gắn link frame online.
- Minh chứng cần điền: link frame; link commit/PR; người/ngày review; OBS khi đến mốc.

### LF-M1-11 — Wireframe + mockup S01 Student dashboard

- Phụ trách: NGUYỄN HOÀ ĐÔNG (SV1); review: NGUYEN ANH DUONG.
- Phạm vi: `pages/student-dashboard.html; design/wireframes/s01-*`.
- Hạn: 2026-12-04 (kế hoạch nội bộ, UTC+07:00; chưa xác nhận trên LMS); trạng thái: Cần làm.
- Phụ thuộc: LF-M1-06; LF-M1-07.
- Nhánh đề xuất: `feature/lf-m1-11-screen-s01` (chưa khẳng định nhánh đã tạo).
- Điều kiện hoàn thành: Có frame S01 Desktop/Mobile, nội dung thật, states phù hợp, navigation vào/ra, dùng components và review bởi SV3; gắn link frame online.
- Minh chứng cần điền: link frame; link commit/PR; người/ngày review; OBS khi đến mốc.

### LF-M1-12 — Wireframe + mockup S02 Student flashcard

- Phụ trách: NGUYỄN HOÀ ĐÔNG (SV1); review: PHAM XUAN PHU.
- Phạm vi: `pages/student-flashcard.html; design/wireframes/s02-*`.
- Hạn: 2026-12-04 (kế hoạch nội bộ, UTC+07:00; chưa xác nhận trên LMS); trạng thái: Cần làm.
- Phụ thuộc: LF-M1-06; LF-M1-07.
- Nhánh đề xuất: `feature/lf-m1-12-screen-s02` (chưa khẳng định nhánh đã tạo).
- Điều kiện hoàn thành: Có frame S02 Desktop/Mobile, nội dung thật, states phù hợp, navigation vào/ra, dùng components và review bởi SV2; gắn link frame online.
- Minh chứng cần điền: link frame; link commit/PR; người/ngày review; OBS khi đến mốc.

### LF-M1-13 — Wireframe + mockup S03 Student listening

- Phụ trách: NGUYỄN HOÀ ĐÔNG (SV1); review: PHAM XUAN PHU.
- Phạm vi: `pages/student-listening.html; design/wireframes/s03-*`.
- Hạn: 2026-12-04 (kế hoạch nội bộ, UTC+07:00; chưa xác nhận trên LMS); trạng thái: Cần làm.
- Phụ thuộc: LF-M1-06; LF-M1-07.
- Nhánh đề xuất: `feature/lf-m1-13-screen-s03` (chưa khẳng định nhánh đã tạo).
- Điều kiện hoàn thành: Có frame S03 Desktop/Mobile, nội dung thật, states phù hợp, navigation vào/ra, dùng components và review bởi SV2; gắn link frame online.
- Minh chứng cần điền: link frame; link commit/PR; người/ngày review; OBS khi đến mốc.

### LF-M1-14 — Wireframe + mockup S04 Student quiz

- Phụ trách: NGUYỄN HOÀ ĐÔNG (SV1); review: PHAM XUAN PHU.
- Phạm vi: `pages/student-quiz.html; design/wireframes/s04-*`.
- Hạn: 2026-12-04 (kế hoạch nội bộ, UTC+07:00; chưa xác nhận trên LMS); trạng thái: Cần làm.
- Phụ thuộc: LF-M1-06; LF-M1-07.
- Nhánh đề xuất: `feature/lf-m1-14-screen-s04` (chưa khẳng định nhánh đã tạo).
- Điều kiện hoàn thành: Có frame S04 Desktop/Mobile, nội dung thật, states phù hợp, navigation vào/ra, dùng components và review bởi SV2; gắn link frame online.
- Minh chứng cần điền: link frame; link commit/PR; người/ngày review; OBS khi đến mốc.

### LF-M1-15 — Wireframe + mockup S05 Student submission

- Phụ trách: NGUYỄN HOÀ ĐÔNG (SV1); review: PHAM XUAN PHU.
- Phạm vi: `pages/student-submission.html; design/wireframes/s05-*`.
- Hạn: 2026-12-04 (kế hoạch nội bộ, UTC+07:00; chưa xác nhận trên LMS); trạng thái: Cần làm.
- Phụ thuộc: LF-M1-06; LF-M1-07.
- Nhánh đề xuất: `feature/lf-m1-15-screen-s05` (chưa khẳng định nhánh đã tạo).
- Điều kiện hoàn thành: Có frame S05 Desktop/Mobile, nội dung thật, states phù hợp, navigation vào/ra, dùng components và review bởi SV2; gắn link frame online.
- Minh chứng cần điền: link frame; link commit/PR; người/ngày review; OBS khi đến mốc.

### LF-M1-16 — Wireframe + mockup T01 Teacher dashboard

- Phụ trách: PHAM XUAN PHU (SV2); review: NGUYEN ANH DUONG.
- Phạm vi: `pages/teacher-dashboard.html; design/wireframes/t01-*`.
- Hạn: 2026-12-04 (kế hoạch nội bộ, UTC+07:00; chưa xác nhận trên LMS); trạng thái: Cần làm.
- Phụ thuộc: LF-M1-06; LF-M1-07.
- Nhánh đề xuất: `feature/lf-m1-16-screen-t01` (chưa khẳng định nhánh đã tạo).
- Điều kiện hoàn thành: Có frame T01 Desktop/Mobile, nội dung thật, states phù hợp, navigation vào/ra, dùng components và review bởi SV3; gắn link frame online.
- Minh chứng cần điền: link frame; link commit/PR; người/ngày review; OBS khi đến mốc.

### LF-M1-17 — Wireframe + mockup T02 Teacher vocabulary

- Phụ trách: PHAM XUAN PHU (SV2); review: NGUYỄN HOÀ ĐÔNG.
- Phạm vi: `pages/teacher-vocab-manage.html; design/wireframes/t02-*`.
- Hạn: 2026-12-04 (kế hoạch nội bộ, UTC+07:00; chưa xác nhận trên LMS); trạng thái: Cần làm.
- Phụ thuộc: LF-M1-06; LF-M1-07.
- Nhánh đề xuất: `feature/lf-m1-17-screen-t02` (chưa khẳng định nhánh đã tạo).
- Điều kiện hoàn thành: Có frame T02 Desktop/Mobile, nội dung thật, states phù hợp, navigation vào/ra, dùng components và review bởi SV1; gắn link frame online.
- Minh chứng cần điền: link frame; link commit/PR; người/ngày review; OBS khi đến mốc.

### LF-M1-18 — Wireframe + mockup T03 Teacher content builder

- Phụ trách: PHAM XUAN PHU (SV2); review: NGUYỄN HOÀ ĐÔNG.
- Phạm vi: `pages/teacher-content-build.html; design/wireframes/t03-*`.
- Hạn: 2026-12-04 (kế hoạch nội bộ, UTC+07:00; chưa xác nhận trên LMS); trạng thái: Cần làm.
- Phụ thuộc: LF-M1-06; LF-M1-07.
- Nhánh đề xuất: `feature/lf-m1-18-screen-t03` (chưa khẳng định nhánh đã tạo).
- Điều kiện hoàn thành: Có frame T03 Desktop/Mobile, nội dung thật, states phù hợp, navigation vào/ra, dùng components và review bởi SV1; gắn link frame online.
- Minh chứng cần điền: link frame; link commit/PR; người/ngày review; OBS khi đến mốc.

### LF-M1-19 — Wireframe + mockup T04 Teacher assignments

- Phụ trách: PHAM XUAN PHU (SV2); review: NGUYỄN HOÀ ĐÔNG.
- Phạm vi: `pages/teacher-assignment.html; design/wireframes/t04-*`.
- Hạn: 2026-12-04 (kế hoạch nội bộ, UTC+07:00; chưa xác nhận trên LMS); trạng thái: Cần làm.
- Phụ thuộc: LF-M1-06; LF-M1-07.
- Nhánh đề xuất: `feature/lf-m1-19-screen-t04` (chưa khẳng định nhánh đã tạo).
- Điều kiện hoàn thành: Có frame T04 Desktop/Mobile, nội dung thật, states phù hợp, navigation vào/ra, dùng components và review bởi SV1; gắn link frame online.
- Minh chứng cần điền: link frame; link commit/PR; người/ngày review; OBS khi đến mốc.

### LF-M1-20 — Wireframe + mockup T05 Teacher grading

- Phụ trách: PHAM XUAN PHU (SV2); review: NGUYỄN HOÀ ĐÔNG.
- Phạm vi: `pages/teacher-grading.html; design/wireframes/t05-*`.
- Hạn: 2026-12-04 (kế hoạch nội bộ, UTC+07:00; chưa xác nhận trên LMS); trạng thái: Cần làm.
- Phụ thuộc: LF-M1-06; LF-M1-07.
- Nhánh đề xuất: `feature/lf-m1-20-screen-t05` (chưa khẳng định nhánh đã tạo).
- Điều kiện hoàn thành: Có frame T05 Desktop/Mobile, nội dung thật, states phù hợp, navigation vào/ra, dùng components và review bởi SV1; gắn link frame online.
- Minh chứng cần điền: link frame; link commit/PR; người/ngày review; OBS khi đến mốc.

### LF-M1-21 — Wireframe + mockup A01 Admin dashboard

- Phụ trách: NGUYEN ANH DUONG (SV3); review: PHAM XUAN PHU.
- Phạm vi: `pages/admin-dashboard.html; design/wireframes/a01-*`.
- Hạn: 2026-12-04 (kế hoạch nội bộ, UTC+07:00; chưa xác nhận trên LMS); trạng thái: Cần làm.
- Phụ thuộc: LF-M1-06; LF-M1-07.
- Nhánh đề xuất: `feature/lf-m1-21-screen-a01` (chưa khẳng định nhánh đã tạo).
- Điều kiện hoàn thành: Có frame A01 Desktop/Mobile, nội dung thật, states phù hợp, navigation vào/ra, dùng components và review bởi SV2; gắn link frame online.
- Minh chứng cần điền: link frame; link commit/PR; người/ngày review; OBS khi đến mốc.

### LF-M1-22 — Wireframe + mockup A02 Admin users

- Phụ trách: NGUYEN ANH DUONG (SV3); review: PHAM XUAN PHU.
- Phạm vi: `pages/admin-user-management.html; design/wireframes/a02-*`.
- Hạn: 2026-12-04 (kế hoạch nội bộ, UTC+07:00; chưa xác nhận trên LMS); trạng thái: Cần làm.
- Phụ thuộc: LF-M1-06; LF-M1-07.
- Nhánh đề xuất: `feature/lf-m1-22-screen-a02` (chưa khẳng định nhánh đã tạo).
- Điều kiện hoàn thành: Có frame A02 Desktop/Mobile, nội dung thật, states phù hợp, navigation vào/ra, dùng components và review bởi SV2; gắn link frame online.
- Minh chứng cần điền: link frame; link commit/PR; người/ngày review; OBS khi đến mốc.

### LF-M1-23 — Wireframe + mockup A03 Admin configuration

- Phụ trách: NGUYEN ANH DUONG (SV3); review: PHAM XUAN PHU.
- Phạm vi: `pages/admin-config.html; design/wireframes/a03-*`.
- Hạn: 2026-12-04 (kế hoạch nội bộ, UTC+07:00; chưa xác nhận trên LMS); trạng thái: Cần làm.
- Phụ thuộc: LF-M1-06; LF-M1-07.
- Nhánh đề xuất: `feature/lf-m1-23-screen-a03` (chưa khẳng định nhánh đã tạo).
- Điều kiện hoàn thành: Có frame A03 Desktop/Mobile, nội dung thật, states phù hợp, navigation vào/ra, dùng components và review bởi SV2; gắn link frame online.
- Minh chứng cần điền: link frame; link commit/PR; người/ngày review; OBS khi đến mốc.

### LF-M1-24 — Dựng state gallery cho từng nghiệp vụ

- Phụ trách: NGUYEN ANH DUONG (SV3); review: NGUYỄN HOÀ ĐÔNG.
- Phạm vi: `design/component-spec.md; design/wireframe-spec.md`.
- Hạn: 2026-12-05 (kế hoạch nội bộ, UTC+07:00; chưa xác nhận trên LMS); trạng thái: Cần làm.
- Phụ thuộc: LF-M1-08; LF-M1-09; LF-M1-10; LF-M1-11; LF-M1-12; LF-M1-13; LF-M1-14; LF-M1-15; LF-M1-16; LF-M1-17; LF-M1-18; LF-M1-19; LF-M1-20; LF-M1-21; LF-M1-22; LF-M1-23.
- Nhánh đề xuất: `feature/lf-m1-24-milestone-work` (chưa khẳng định nhánh đã tạo).
- Điều kiện hoàn thành: Có Loading/Empty/Success/Error/Pending/Rejected/Completed/Archived/Disabled; copy và CTA phục hồi hợp lý.
- Minh chứng cần điền: link frame; link commit/PR; người/ngày review; OBS khi đến mốc.

### LF-M1-25 — Nối prototype 5 luồng xuyên vai trò

- Phụ trách: PHAM XUAN PHU (SV2); review: NGUYỄN HOÀ ĐÔNG.
- Phạm vi: `design/prototype-flows.md`.
- Hạn: 2026-12-05 (kế hoạch nội bộ, UTC+07:00; chưa xác nhận trên LMS); trạng thái: Cần làm.
- Phụ thuộc: LF-M1-24.
- Nhánh đề xuất: `feature/lf-m1-25-milestone-work` (chưa khẳng định nhánh đã tạo).
- Điều kiện hoàn thành: Khách; từ vựng/nghe; quiz/tiến độ; giao–nộp–chấm; admin mở đúng frame; reset và quay lại hoạt động.
- Minh chứng cần điền: link frame; link commit/PR; người/ngày review; OBS khi đến mốc.

### LF-M1-26 — Review Desktop/Mobile và accessibility

- Phụ trách: NGUYEN ANH DUONG (SV3); review: NGUYỄN HOÀ ĐÔNG.
- Phạm vi: `design/wireframe-spec.md; design/component-spec.md`.
- Hạn: 2026-12-05 (kế hoạch nội bộ, UTC+07:00; chưa xác nhận trên LMS); trạng thái: Cần làm.
- Phụ thuộc: LF-M1-25.
- Nhánh đề xuất: `feature/lf-m1-26-milestone-work` (chưa khẳng định nhánh đã tạo).
- Điều kiện hoàn thành: Review đủ 16 màn, 390px không mất nội dung, label/focus/tương phản, bảng cuộn riêng; có danh sách lỗi và sửa.
- Minh chứng cần điền: link frame; link commit/PR; người/ngày review; OBS khi đến mốc.

### LF-M1-27 — Chốt data contract và trạng thái liên vai trò

- Phụ trách: PHAM XUAN PHU (SV2); review: NGUYEN ANH DUONG.
- Phạm vi: `assets/data/db.json; docs/architecture.md; docs/curriculum-guide.md`.
- Hạn: 2026-12-03 (kế hoạch nội bộ, UTC+07:00; chưa xác nhận trên LMS); trạng thái: Chờ duyệt.
- Phụ thuộc: LF-M1-01.
- Nhánh đề xuất: `feature/lf-m1-27-milestone-work` (chưa khẳng định nhánh đã tạo).
- Điều kiện hoàn thành: Nêu quan hệ assignment/submission/result/review, tách SRS, xác nhận nháp/chờ chấm/đã chấm/lưu trữ.
- Minh chứng cần điền: link frame; link commit/PR; người/ngày review; OBS khi đến mốc.

### LF-M1-28 — Cập nhật AI usage và kế hoạch tự làm lại

- Phụ trách: NGUYỄN HOÀ ĐÔNG (SV1); review: PHAM XUAN PHU.
- Phạm vi: `docs/ai-usage-report.md; docs/mentor-guide.md`.
- Hạn: 2026-12-03 (kế hoạch nội bộ, UTC+07:00; chưa xác nhận trên LMS); trạng thái: Chờ duyệt.
- Phụ thuộc: LF-M1-01.
- Nhánh đề xuất: `feature/lf-m1-28-milestone-work` (chưa khẳng định nhánh đã tạo).
- Điều kiện hoàn thành: Đúng công cụ/phần AI/phần SV; không nhận phần chưa tự sửa; mỗi người có bài tập sửa tại chỗ.
- Minh chứng cần điền: link frame; link commit/PR; người/ngày review; OBS khi đến mốc.

### LF-M1-29 — Review chéo và chốt minh chứng Mốc 1

- Phụ trách: NGUYEN ANH DUONG (SV3); review: PHAM XUAN PHU.
- Phạm vi: `docs/milestone-1-checklist.md`.
- Hạn: 2026-12-06 (kế hoạch nội bộ, UTC+07:00; chưa xác nhận trên LMS); trạng thái: Cần làm.
- Phụ thuộc: LF-M1-26; LF-M1-27; LF-M1-28; LF-M1-31; LF-M1-32.
- Nhánh đề xuất: `feature/lf-m1-29-milestone-work` (chưa khẳng định nhánh đã tạo).
- Điều kiện hoàn thành: Đối chiếu file/task/frame/PR; lỗi chặn đã sửa; link truy cập được bằng tài khoản được duyệt.
- Minh chứng cần điền: link frame; link commit/PR; người/ngày review; OBS khi đến mốc.

### LF-M1-30 — Hoàn thiện báo cáo tiến độ Mốc 1

- Phụ trách: NGUYỄN HOÀ ĐÔNG (SV1); review: NGUYEN ANH DUONG.
- Phạm vi: `docs/milestone-1-report.md`.
- Hạn: 2026-12-06 (kế hoạch nội bộ, UTC+07:00; chưa xác nhận trên LMS); trạng thái: Cần làm.
- Phụ thuộc: LF-M1-29.
- Nhánh đề xuất: `feature/lf-m1-30-milestone-work` (chưa khẳng định nhánh đã tạo).
- Điều kiện hoàn thành: 6 dòng đúng tình trạng, gắn link minh chứng, cả nhóm xác nhận trước khi nộp LMS.
- Minh chứng cần điền: link frame; link commit/PR; người/ngày review; OBS khi đến mốc.

### LF-M1-31 — Tạo/liên kết GitHub và cấu hình review

- Phụ trách: NGUYỄN HOÀ ĐÔNG (SV1); review: NGUYEN ANH DUONG.
- Phạm vi: `docs/git-workflow.md; README.md`.
- Hạn: 2026-12-03 (kế hoạch nội bộ, UTC+07:00; chưa xác nhận trên LMS); trạng thái: Cần làm.
- Phụ thuộc: LF-M1-02.
- Nhánh đề xuất: `feature/lf-m1-31-milestone-work` (chưa khẳng định nhánh đã tạo).
- Điều kiện hoàn thành: Xác nhận chủ repo/quyền, GitHub URL thật, main/dev, thành viên đúng, PR thử có review; ghi điều kiện nếu gói tài khoản không hỗ trợ bảo vệ nhánh.
- Minh chứng cần điền: link frame; link commit/PR; người/ngày review; OBS khi đến mốc.

### LF-M1-32 — Nhập thẻ và deadline thật lên bảng LMS

- Phụ trách: NGUYỄN HOÀ ĐÔNG (SV1); review: PHAM XUAN PHU.
- Phạm vi: `docs/lms-task-cards.csv; docs/lms-task-cards.md`.
- Hạn: 2026-12-03 (kế hoạch nội bộ, UTC+07:00; chưa xác nhận trên LMS); trạng thái: Cần làm.
- Phụ thuộc: LF-M1-03; LF-M1-04.
- Nhánh đề xuất: `feature/lf-m1-32-milestone-work` (chưa khẳng định nhánh đã tạo).
- Điều kiện hoàn thành: Chuyển thẻ với owner, hạn thật, trạng thái; ảnh/link board, không ghi đã đăng trước khi thao tác thật.
- Minh chứng cần điền: link frame; link commit/PR; người/ngày review; OBS khi đến mốc.
