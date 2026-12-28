# BÁO CÁO MỐC 1 — LINGUAFLOW
## Chốt đề tài, phân tích nghiệp vụ và thiết kế giao diện

**Học phần** CSE122 — Lớp CSE122-67TTNT02  
**Đề tài** BTL-07 — LinguaFlow, hệ thống hỗ trợ giảng dạy và học tập tiếng Anh  
**Nhóm** AI Gánh Còng Lưng  
**Hạn nộp** 23:59 ngày 06/12/2026, giờ Việt Nam  
**Ngày cập nhật báo cáo** 05/12/2026  
**Trạng thái** Bản dự thảo để nhóm rà soát và bổ sung liên kết minh chứng trước khi nộp.

## 1. Tổ chức nhóm

| Thành viên | Vai trò | Phần phụ trách theo kế hoạch |
|---|---|---|
| NGUYỄN HOÀ ĐÔNG | Nhóm trưởng, SV1 | Điều phối, báo cáo, màn Khách và Sinh viên |
| PHAM XUAN PHU | SV2 | Màn Giảng viên, học liệu, giao bài, chấm bài và dữ liệu |
| NGUYEN ANH DUONG | SV3 | Màn Quản trị, thành phần dùng chung, điều hướng và tích hợp |

Phân công chi tiết và người kiểm tra chéo được ghi trong [bảng phân công](team-assignment.md). Nhóm cần xác nhận phân công trước khi cập nhật lên bảng công việc LMS.

## 2. Đề tài và mục tiêu

LinguaFlow hỗ trợ sinh viên luyện tiếng Anh ngoài giờ học và giúp giảng viên theo dõi quá trình học. Các nội dung chính gồm thẻ từ vựng, bài nghe, quiz, giao và nộp bài, chấm điểm và phản hồi.

Qua phân tích, nhóm tập trung vào bốn nhu cầu. Sinh viên cần học từ trong ngữ cảnh và ôn lại từ đã quên. Bài nghe cần có transcript và bài tập để tự kiểm tra. Giảng viên cần quản lý học liệu, hạn nộp và phản hồi trên cùng một hệ thống. Cả người học và giảng viên cần xem tiến độ để lựa chọn nội dung luyện tiếp.

Mục tiêu Mốc 1 là xác định phạm vi, phân công rõ người phụ trách, xây dựng danh sách màn hình và chuẩn bị tài liệu thiết kế cùng kho mã nguồn. Phân tích đầy đủ được trình bày trong [đề xuất dự án](project-proposal.md).

## 3. Người dùng và nghiệp vụ

| Vai trò | Nghiệp vụ chính |
|---|---|
| Khách | Xem giới thiệu, học thử và đăng ký |
| Sinh viên | Xem tiến độ, học thẻ từ, luyện nghe, làm quiz, xem bài giao, nộp bài và nhận phản hồi |
| Giảng viên | Quản lý học liệu, giao bài cho sinh viên, theo dõi bài nộp, chấm điểm và phản hồi |
| Quản trị viên | Quản lý tài khoản, xem tổng quan và cấu hình danh mục |

Luồng nghiệp vụ chính là giảng viên tạo học liệu, giao bài có hạn nộp, sinh viên làm và nộp bài, giảng viên chấm và công bố phản hồi, sinh viên xem kết quả. Hệ thống cần thể hiện rõ các trạng thái chưa nộp, chờ chấm, đã chấm, quá hạn và lưu trữ.

Dữ liệu được tổ chức quanh 10 thực thể cốt lõi gồm users, topics, vocabSets, flashcards, listeningLessons, quizzes, quizResults, assignments, submissions và progressLogs. Bài nộp liên kết với bài giao và sinh viên. Điểm và phản hồi chỉ được công bố sau thao tác chấm của giảng viên.

## 4. Phạm vi màn hình và thiết kế

Bảng kiểm kê có 16 màn hình cốt lõi, gồm 3 màn Khách, 5 màn Sinh viên, 5 màn Giảng viên và 3 màn Quản trị. Mỗi dòng có mục tiêu, tệp, dữ liệu, trạng thái và người phụ trách. Các chức năng mở rộng như học qua video và tự học được ghi bổ sung trong danh sách.

| Vai trò | Các màn hình cốt lõi | Phụ trách |
|---|---|---|
| Khách | Trang giới thiệu; học thử; đăng ký | SV1 |
| Sinh viên | Tổng quan; thẻ từ; luyện nghe; quiz; nộp bài | SV1 |
| Giảng viên | Tổng quan lớp; quản lý từ vựng; tạo bài nghe/quiz; giao bài; chấm bài | SV2 |
| Quản trị | Tổng quan hệ thống; quản lý người dùng; cấu hình | SV3 |

Nhóm đã có 32 wireframe cục bộ tương ứng bản desktop và mobile của 16 màn. Bộ tài liệu thiết kế mô tả thành phần dùng chung, trạng thái biểu mẫu và các luồng prototype. Giao diện định hướng màu kem, xanh ngọc, điều hướng theo vai trò, thẻ nội dung và nút thao tác có phân cấp. Thiết kế cần thể hiện đủ trạng thái tải dữ liệu, rỗng, thành công và lỗi.

Minh chứng cục bộ gồm [kiểm kê màn hình](screen-list.md), [wireframe](../design/wireframes/index.html), [đặc tả thành phần](../design/component-spec.md) và [luồng prototype](../design/prototype-flows.md). Link Figma/Canva cùng quyền xem đang chờ xác nhận tại [figma-link.txt](../design/figma-link.txt).

## 5. Kho mã nguồn và bộ tài liệu

Các tệp theo yêu cầu LMS đã có trong thư mục dự án.

| Tệp | Nội dung |
|---|---|
| README.md | Giới thiệu, thành viên, cấu trúc, cách chạy và trạng thái dự án |
| docs/project-proposal.md | Phân tích vấn đề, mục tiêu, vai trò và nghiệp vụ |
| docs/team-assignment.md | Phân công, phối hợp và kiểm tra chéo |
| docs/screen-list.md | Màn hình theo vai trò và người phụ trách |
| design/figma-link.txt | Vị trí ghi liên kết thiết kế và quyền truy cập |

Ngày 05/12/2026, đã tạo [kho GitHub Public](https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung), đăng 5 tệp bắt buộc của Mốc 1 lên `main` và tạo nhánh `dev`. Đã đọc lại từng tệp từ GitHub và xác nhận cả hai nhánh. Mã nguồn ứng dụng chưa được đẩy lên kho này.

Tên kho hiện tại là `cse122-linguaflow-ai-ganh-cong-lung`. Mẫu tên `teamXX` trong thông báo LMS là gợi ý; số nhóm chưa được xác nhận nên không suy diễn BTL-07 thành số nhóm.

## 6. Bảng công việc

Đã chuẩn bị 32 thẻ công việc trong [danh sách thẻ LMS](lms-task-cards.md), có người phụ trách, hạn dự kiến, phạm vi và điều kiện hoàn thành. Danh sách này cần được cập nhật lên bảng công việc LMS cho đủ ba thành viên. Các ngày 02–06/12 trong bản phân công là kế hoạch nội bộ đã soạn trước, cần điều chỉnh các thẻ còn mở theo tiến độ thực tế.

| Công việc cần chốt | Phụ trách theo kế hoạch | Hạn đề xuất |
|---|---|---|
| Rà soát đề tài, proposal và báo cáo | SV1 | 06/12/2026 trước 18:00 |
| Kiểm tra nghiệp vụ và màn Giảng viên | SV2 | 06/12/2026 trước 18:00 |
| Kiểm tra màn Quản trị, danh sách màn và liên kết thiết kế | SV3 | 06/12/2026 trước 18:00 |
| Kiểm tra quyền xem, link GitHub và cập nhật LMS | SV1, phối hợp SV2 và SV3 | 06/12/2026 trước 22:00 |

Các hạn trên là đề xuất để nhóm xác nhận khi nhập thẻ.

## 7. Đối chiếu yêu cầu nộp

| Yêu cầu LMS | Trạng thái kiểm chứng | Việc còn cần hoàn tất |
|---|---|---|
| Chốt đề tài trên LMS | Có tên đề tài trong tài liệu | Kiểm tra trạng thái đề tài trên LMS |
| GitHub Public, có main và dev | Đã xác nhận Public, `main`, `dev` trên GitHub | Nhóm rà soát và xác nhận tên kho phù hợp yêu cầu giảng viên |
| Cập nhật link GitHub và thiết kế ở “Đề tài của nhóm” | Chưa có minh chứng thao tác | Điền hai link thật và lưu |
| Đẩy năm tệp bắt buộc | Đã đăng và mở lại từng tệp trên `main` | Nhóm duyệt nội dung trước khi nộp |
| Phân công trên bảng việc LMS | Có nội dung thẻ cho ba thành viên | Nhập thẻ và xác nhận chủ sở hữu, hạn |
| Nộp link minh chứng | Đã có link `screen-list.md` trên GitHub | Dán link vào LMS và xác nhận hệ thống ghi nhận |

Yêu cầu minh chứng cho phép dùng link screen-list.md trên GitHub. Nhóm vẫn cần xử lý trường link thiết kế trong mục “Đề tài của nhóm” theo chỉ dẫn LMS.

## 8. Sử dụng AI và trách nhiệm rà soát

AI hỗ trợ biên soạn tài liệu, đề xuất phân công, xây dựng wireframe và kiểm tra cấu trúc. Các thành viên cần đọc, sửa và xác nhận nội dung phần mình phụ trách, kiểm tra nội dung tiếng Anh và bổ sung minh chứng thực tế. Lịch sử được ghi tại [nhật ký prompt](prompts-log.md) và [báo cáo sử dụng AI](ai-usage-report.md).

## 9. Liên kết cần điền trước khi nộp

- Kho GitHub Public — https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung
- Nhánh main và dev — đã xác nhận trên GitHub.
- Figma/Canva có quyền xem — chưa xác nhận.
- Link docs/screen-list.md trên GitHub — https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/blob/main/docs/screen-list.md
- Đề tài và bảng công việc LMS — chưa xác nhận.

Báo cáo được chuẩn bị theo nội dung thông báo Mốc 1 người dùng cung cấp ngày 05/12/2026. Trạng thái “Chưa nộp” được giữ cho đến khi có xác nhận nộp trên LMS.
