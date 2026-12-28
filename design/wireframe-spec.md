# Wireframe specification — 16 màn hình LinguaFlow

Mốc 1 · AI Gánh Còng Lưng. Đọc component-spec.md trước. 32 SVG cục bộ ở wireframes/ là bản khởi đầu Desktop/Mobile, không phải mockup online đã duyệt. Dữ liệu/tên lớp lấy từ screen-manifest.json; frame online đặt theo screenId.

## Bố cục chung

Desktop nội bộ: sidebar 248px + topbar 84px; heading/CTA → filter → nội dung chính → vùng phụ. Bài học dùng main/rail khoảng 2:1; bảng quản trị dùng toàn chiều ngang. Khách dùng header ngang, không sidebar. Mobile: header gọn, drawer, heading, CTA, filter stacked, nội dung chính trước rail; viewport 390×844, cuộn dọc cho nội dung dài.

Trong mỗi màn, nhóm dựng default, một mobile tương ứng và các trạng thái có ý nghĩa trong screen-list.md. Dùng nội dung thật, không chỉ Lorem ipsum. Note ngoài khung chứa role, data, task, owner, rules và state links.

## G01 — Home / index.html

Owner SV1, review SV3, task LF-M1-08. Desktop: header logo/Khám phá/Học thử/Đăng ký; hero hai cột có lời giới thiệu và một thẻ mẫu; tiếp theo bốn level A2–C1, ba cách học và footer nhóm/môn. CTA chính “Bắt đầu học”, CTA phụ “Xem bài mẫu”. Mobile: hero một cột, minh họa dưới copy, level 2×2 hoặc một cột nếu chữ dài; CTA không bị đẩy ra ngoài ngang.

Dữ liệu: topics/sets/lessons đã xuất bản. Học liệu lưu trữ không được giới thiệu như bài đang học. Loading skeleton ở vùng mẫu, Empty thay bằng lời mời học thử, Error có thử lại. Liên kết đến G02/G03/C02; bấm level mở preview tương ứng. Không hứa chứng chỉ/AI thật trong copy.

## G02 — Visitor preview / pages/visitor-preview.html

Owner SV1, review SV2, task LF-M1-09. Desktop: heading + level filter; card hai mặt bên trái, quiz nhỏ bốn lựa chọn bên phải; cuối vùng là CTA đăng ký. Mobile: thẻ trước, quiz sau; control lật/nghe/trước/tiếp wrap rõ. Dựng front/back và correct/incorrect có giải thích.

Khách không lưu tiến độ. Success chỉ báo kết quả thử, không báo “đã lưu hồ sơ”. Empty bộ mẫu có quay lại; lỗi phát âm có transcript/text thay thế. Hai nút thẻ đầu/cuối disabled đúng vị trí. Từ G02 sang G03 hoặc Home, không yêu cầu đăng nhập để đọc ví dụ.

## G03 — Register / pages/register.html

Owner SV1, review SV2, task LF-M1-10. Desktop: intro trái, form phải rộng 420–520px. Name, email, role student/teacher, entry level và xác nhận hiểu lưu local; không có role admin trong đăng ký. Mobile: intro ngắn, form full width; bàn phím không che lỗi/submit trong prototype note.

Dựng empty/focus/invalid/duplicate email/submitting/success/error. Label không mất khi nhập; email trùng không xóa form; đang submit chặn bấm lặp. Success dẫn dashboard đúng role. Đây là đăng ký demo, không yêu cầu nhập mật khẩu thật. Có đường sang C02.

## S01 — Student dashboard / pages/student-dashboard.html

Owner SV1, review SV3, task LF-M1-11. Desktop: greeting/level → welcome CTA → bốn metric → main charts (từ theo tuần/điểm quiz) + rail skill profile/bài giao sắp tới. Gói ôn AI là panel tùy chọn trong main, không che CTA học. Mobile: greeting/CTA, metric 2×2, bài cần làm và chart xếp dọc; label số phải đọc được.

Không có quiz thì điểm “—”; không có hoạt động thì Empty có mở bài luyện. Biểu đồ có đơn vị/phạm vi thời gian và mô tả thay thế. Từ card bộ từ mở S02, deadline mở S05, quiz mở S04. Nếu có AI-3, dựng empty/processing/result/accept/edit/reject/manual; lưu gói không tự báo đã học 10 phút.

## S02 — Student flashcard / pages/student-flashcard.html

Owner SV1, review SV2, task LF-M1-12. Desktop: search/set/review filters; flashcard lớn ở main, pronunciation/context rail; dưới card có flip/mark/SRS và previous/next. Front: word, IPA, part of speech. Back: nghĩa, ví dụ EN–VI. Mobile: card đặt trước panel AI/từ cá nhân; bốn mức SRS chuyển 2×2, không ép chữ nhỏ.

Dựng chưa học/cần ôn/ghi nhớ, trước/sau, không có thẻ tới lịch, audio lỗi và saving. Đánh giá lưu theo studentId/cardId, không sửa thẻ chung. SRS là mở rộng; bản cơ bản vẫn có Ghi nhớ/Cần ôn. Nút quay về dashboard và chọn bộ luôn truy cập được. Phím Space/1–4 không chạy khi đang gõ input hoặc mở dialog.

## S03 — Student listening / pages/student-listening.html

Owner SV1, review SV2, task LF-M1-13. Desktop: danh sách bài trái, player/exercise phải; transcript bên dưới exercise. Player có play/pause/rate/replay, nguồn giọng/mô phỏng. Chế độ gap cơ bản; dictation là mở rộng. Mobile: chọn bài → player → exercise → kết quả → transcript; danh sách thu gọn hoặc cuộn, không làm bài tập tụt quá xa.

Dựng script hidden/visible, từng chỗ trống đúng/sai có giải thích, thiếu đáp án, complete/save-error và không có bài. Mỗi nhịp transcript có nút nghe lại và từ có thể tra; không gán mốc audio ước lượng thành seek chính xác. Sau chấm, có lượt mới; lỗi giữ câu trả lời. Điều hướng quay danh sách và dashboard.

## S04 — Student quiz / pages/student-quiz.html

Owner SV1, review SV2, task LF-M1-14. Desktop: catalogue/search/level; workspace gồm title, passage hoặc link nghe khi cần, câu hỏi và 4 radio options, explanation, số câu đã làm, Submit và summary. Mobile: một cột, option full width, passage ở trước câu hỏi; không đặt giải thích trong tooltip chỉ hover.

Variants: unanswered/selected/correct/incorrect/incomplete/saving/completed/error. Giải thích từng phương án, không chỉ chỉ đáp án. Lựa chọn đầu tiên được khóa nếu quy tắc hiện tại; điểm chỉ lưu khi nộp đủ. Retry tạo lượt mới, không sửa điểm cũ. Summary có mở dashboard/gói ôn. Nếu đóng quiz đang làm, prototype có note về việc chưa lưu.

## S05 — Student submission / pages/student-submission.html

Owner SV1, review SV2, task LF-M1-15. Desktop: assignment cards trái và detail/editor phải. Detail có yêu cầu, level/skill, deadline, từ khóa, số từ mục tiêu, học liệu đính kèm, editor hoặc kịch bản/audio metadata, Save draft/Submit và feedback. Mobile: list → detail, form một cột; khu audio có nhãn mô phỏng rõ.

Dựng chưa giao/draft/pending/late/graded/expired/locked; nộp muộn chỉ khi allowLate. Sau grade, editor readonly/disabled kèm lý do và feedback. Nháp không xuất hiện ở trang GV. Kiểm tra nháp AI không phải điểm chính thức. Form lỗi không xóa nội dung, nộp thành công phản ánh đúng trạng thái. Quay lại list, mở S02/S03 học liệu đính kèm.

## T01 — Teacher dashboard / pages/teacher-dashboard.html

Owner SV2, review SV3, task LF-M1-16. Desktop: bốn metric (sinh viên, tỷ lệ hoàn thành, điểm TB, cần hỗ trợ); table main và skill/activity rail. Filter theo tên, missing/late/weak/overdue và kỹ năng. Mobile: metric 2×2, filter stacked, table cuộn vùng hoặc card rõ từng SV.

Mẫu số hoàn thành là tổng lượt giao cho từng SV. Điểm chưa có không bị gán 0. Chọn SV mở chi tiết kỹ năng hoặc T05 lọc tương ứng. Cảnh báo giải thích ngưỡng, không tự kết luận phát âm yếu từ audio metadata. Empty lớp mới có CTA T04; loading/error có phục hồi.

## T02 — Teacher vocabulary / pages/teacher-vocab-manage.html

Owner SV2, review SV1, task LF-M1-17. Desktop: tabs Topics/Sets/Flashcards; toolbar search/level/status/Create; bảng dữ liệu; editor dialog và preview thẻ. Mobile: tab wrap/scroll rõ, editor full-screen sheet hoặc dialog đủ khoảng đệm, form một cột; action không chỉ icon.

Topic: name/level. Set: title/topic/level. Card: word/meaning/IPA/type/example. Đang dùng/archived có badge. Confirm delete và case có tham chiếu bị chặn; có lưu trữ thay thế. Filter archived để khôi phục nếu hỗ trợ. Optional AI có input/processing/proposal → editor để sửa trước Save. Hủy không ghi, saved toast không thay validation cạnh ô.

## T03 — Teacher content builder / pages/teacher-content-build.html

Owner SV2, review SV1, task LF-M1-18. Desktop: tabs Listening/Quiz, catalogue/table và editor đủ rộng. Listening: title/level/status/script, lặp prompt–answer/hint; quiz: title/level/status và nhóm question, bốn options, answer selector và explanations. Preview dùng cùng cấu trúc learner. Mobile: editor cuộn dọc, group từng câu có separator và nút remove rõ.

Dựng draft/active/archived, missing input, duplicate options, save success/error, delete referenced blocked. Live Preview không buộc người soạn trả lời bài mới để lưu học liệu. AI chỉ gợi ý từ transcript, cần sửa phương án nhiễu. Bài active hiện ở S03/S04; bài draft/archive không vào danh sách luyện mới.

## T04 — Teacher assignments / pages/teacher-assignment.html

Owner SV2, review SV1, task LF-M1-19. Desktop: toolbar → cards bài giao → table trạng thái từng SV; form có title, skill, target level, description, deadline, keywords, target words, resource, student checkboxes, allowLate, status. Mobile: card đầy đủ tiêu đề/deadline/đã nộp; danh sách SV trong detail, form một cột.

Nói/viết là cơ bản; từ vựng/nghe có liên kết học liệu. Không giao khi thiếu người nhận hoặc hạn không hợp lệ. Đã có bài nộp không bỏ SV khỏi danh sách hoặc đổi kỹ năng tùy ý. Dựng missing/late/pending/graded và archived. CTA mở T05 đúng bài, trạng thái khớp S05 của từng SV.

## T05 — Teacher grading / pages/teacher-grading.html

Owner SV2, review SV1, task LF-M1-20. Desktop: filters và danh sách bài nộp trái; bài đọc/player, context/rubric, AI hỗ trợ và form điểm/feedback phải. Mobile: chọn bài → reader/player → form; panel AI collapsible tùy chọn để không đẩy nút Công bố quá xa.

Filter pending/graded/late tách nghĩa. Điểm 0–10, feedback cụ thể, đang công bố disabled. AI-2 có evidence/khung điểm/giải thích; Accept chỉ điền form, Publish mới công bố. Dựng lỗi stale khi SV vừa sửa bài, giữ nội dung chấm và yêu cầu mở lại bài. Bài nói chỉ đọc kịch bản bằng giọng máy phải gắn nhãn. Success dẫn trạng thái graded và phản hồi ở S05.

## A01 — Admin dashboard / pages/admin-dashboard.html

Owner SV3, review SV2, task LF-M1-21. Desktop: metric users/materials/results/submissions, chart hoạt động, table học liệu theo trạng thái, role distribution. Mobile: metric 2×2, chart/table xếp dọc; đơn vị và tiêu đề không bị cắt.

Counts lấy từ kho dùng chung; không cộng draft thành published. New system dùng Empty và CTA quản lý, lỗi có Retry. Card/link mở A02/A03. Dựng state active/disabled/archived qua thống kê, không thêm nút sửa học liệu ngoài quyền màn hình.

## A02 — Admin users / pages/admin-user-management.html

Owner SV3, review SV2, task LF-M1-22. Desktop: search/name/email, role/level/status filters, bảng users, Create/Edit dialog; action disable/reactivate/archive. Mobile: bảng cuộn riêng hoặc cards, tên/email wrap, nhóm actions không che nhau.

Editor name/email/role/level/status; email trùng báo tại form. Confirm giải thích khóa vs archive; bảo vệ admin đang dùng và admin hoạt động cuối. Tài khoản có lịch sử không đổi role làm mất liên kết. Lưu trữ là xóa logic, không xóa điểm/bài nộp. Dựng success/error/blocked/empty-filter và disabled action.

## A03 — Admin configuration / pages/admin-config.html

Owner SV3, review SV2, task LF-M1-23. Desktop: tabs Topics/Levels & practice types, search/list/editor. Mobile: tab và filter stacked, form một cột, mô tả dài wrap. Hiển thị code/category/description và trạng thái áp dụng.

Không nhận việc thêm code danh mục là tự tạo động cơ học mới. Code cố định A2–C1 và loại bài engine có chú thích, code đã tạo có thể readonly theo quy tắc. Có duplicate validation, Empty, saving/error/success. Không thêm thao tác xóa nếu phạm vi chỉ C/R/U. Quay A01 hoặc A02 đúng nav.

## Quy trình dựng từng màn trên công cụ

1. Nhập SVG hoặc vẽ low-fi, giữ screenId và block chức năng.
2. Tạo Desktop/Mobile frame đúng kích thước; Auto Layout/constraints nếu dùng Figma.
3. Thay block bằng component instance, điền nội dung từ dữ liệu thật, chỉnh thứ tự mobile.
4. Dựng các variants/state phù hợp và nối CTA, kể cả hủy/quay lại/retry.
5. Đặt note data/validation, gắn task và owner/reviewer.
6. Export mockup đúng tên vào mockups/ nếu cần nộp; ghi link online thật vào figma-link.txt.
7. Review theo checklist, sửa lỗi rồi mới đánh dấu hoàn thành trên screen-list.md/LMS.
