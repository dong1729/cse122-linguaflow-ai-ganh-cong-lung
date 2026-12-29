# Kiểm chứng Mốc 1 — cập nhật 02/12/2026

Phạm vi lượt này: audit repo cục bộ, cập nhật tài liệu và kiểm tra cấu trúc/logic tự động. Không kiểm tra trình duyệt, dịch vụ trực tuyến hoặc xác nhận nhóm. Các kết quả dưới đây đã chạy thực tế trong lượt prompt #008.

## Kiểm tra hồ sơ Mốc 1

Lệnh: `python3 scripts/check-milestone-one.py` — **PASS**.

- Tồn tại bộ tài liệu bắt buộc và tài liệu audit/closeout/evidence/review/prompt/state mới.
- Đúng 16 core routes, tỷ lệ 3/5/5/3; các HTML tồn tại; owner khác reviewer.
- Có 32 SVG XML hợp lệ, title, kích thước Desktop/Mobile; gallery tham chiếu đủ 32 tệp.
- 32 task IDs duy nhất; owner/reviewer đúng thành viên; MD/CSV/JSON được sinh từ một nguồn; CSV khớp JSON.
- Mọi task có ngày nội bộ từ 02 đến 06/12/2026; hạn phụ thuộc không sau hạn task; không có vòng phụ thuộc.
- Ma trận thiết kế có đủ Loading/Empty/Success/Error/Disabled/Pending/Rejected/Completed/Archived.
- Liên kết Markdown cục bộ trong các tài liệu được checker liệt kê trỏ tới tệp có thật; report đúng 6 dòng.

Checker xác minh cấu trúc, không chứng minh nội dung đã được nhóm duyệt, trạng thái UI chạy đúng hoặc thẻ đã nhập LMS.

## Kiểm tra ứng dụng hiện có

Lệnh: `npm test` — **24/24 pass**, 0 fail, 0 skipped.

Bộ kiểm tra bao phủ entity/khóa ngoại, 16 HTML và đường dẫn module/style, Mock API CRUD/persistence/reference guard/error recovery, curriculum và seed/adapter/migration, AI-1/AI-3 quy tắc, Dictionary helper, SRS, dictation, draft assessment, quiz snapshots, teacher analytics và WAV fallback. Đây là kiểm tra tự động hiện có, không phải kiểm thử UI trình duyệt hay chấm chất lượng ngôn ngữ của chuyên gia.

## Kiểm kê dữ liệu và Git

`assets/data/db.json`: users 6, topics 6, vocabSets 6, flashcards 24, listeningLessons 4, quizzes 4, assignments 6, submissions 6, quizResults 8, progressLogs 14. Đủ 10 thực thể; ngoài ra có dữ liệu mở rộng SRS/plan/personalWords/drafts/config. Bài nghe/quiz theo phạm vi gói curriculum mới; không tự khai mọi thực thể đều có 5–8 bản ghi.

Git cục bộ: symbolic HEAD `main`, **0 commit, không remote** tại thời điểm kiểm tra. Không có dev/feature branch được ghi nhận bằng ref. `design/mockups/` chỉ có README; `design/figma-link.txt` chưa có URL xác nhận. Không tạo commit, branch, remote, PR, prototype hoặc thẻ LMS trong lượt này.

## Giới hạn và bước kiểm tra của nhóm

- Chưa truy cập GitHub/Figma/Canva/LMS; không kết luận tài sản ngoài repo không tồn tại. Nhóm cung cấp và đối chiếu đúng phiên bản/quyền xem.
- Chưa kiểm tra gallery/SVG bằng mắt trong browser, chưa import vào thiết kế online, chưa có Auto Layout/component instances/prototype được xác nhận.
- Chưa chạy walkthrough UI Desktop/Mobile trong lượt audit này; báo cáo browser của các lượt trước là lịch sử riêng, không thay review mới.
- Hạn 06/12/2026 từ brief; chưa biết giờ đóng bài LMS. Lịch 02–06/12 là kế hoạch nội bộ đề xuất.
- Các biểu mẫu review/nghiệm thu chưa có người ký/xác nhận; phần SV tự sửa chưa được bổ sung. Không có video OBS mới.
- ZIP bàn giao cũ chưa được tạo lại; sử dụng thư mục hiện tại hoặc đóng gói lại sau khi nhóm duyệt.

Xem [audit](milestone-1-audit.md), [checklist](milestone-1-checklist.md) và [evidence index](milestone-1-evidence-index.md) để chốt phần còn thiếu.
