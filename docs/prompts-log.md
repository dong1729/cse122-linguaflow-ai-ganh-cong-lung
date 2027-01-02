
<a id="prompt-129"></a>
## Prompt 129 · 19/12/2026 11:05:33 +0700 (thời điểm ghi) · Mốc 3

- Ý chính — Thêm ngữ pháp, đề luyện theo trường và nghe ngắn tham khảo DailyDictation.
- AI đã làm — Bản deliverables/LinguaFlow-Campus, js/domain/campus.js và backend/coursework.js bổ sung 8 chủ điểm, 4 đề ngữ pháp, 4 bài đọc mô phỏng ULIS/USSH và 12 bài nghe.
- Nhóm kiểm chứng — Rà đáp án, mức độ và định dạng tham khảo trước khi dùng để đánh giá.

<a id="prompt-130"></a>
## Prompt 130 · 19/12/2026 11:05:33 +0700 (thời điểm ghi) · Mốc 3

- Ý chính — Chia luyện nghe thành nghe hiểu chọn đáp án, viết lại câu và các kiểu khác.
- AI đã làm — js/learning/listening.js bổ sung chọn đáp án và sắp xếp câu, giữ chép câu, điền từ, chép đoạn. 277 kiểm thử đạt. API tài khoản sinh viên trả về đủ 12 bài nghe mới.
- Nhóm kiểm chứng — Thử phát giọng tiếng Anh, chấm và tải lại tiến độ từng kiểu trên Cốc Cốc.

<a id="prompt-131"></a>
## Prompt 131 · 19/12/2026 11:20:13 +0700 (thời điểm ghi) · Mốc 3

- Ý chính — Thực hiện master prompt ngữ pháp chuyên sâu và CMS giảng viên, rà soát phân cấp admin, giảng viên và học viên.
- AI đã làm — Bản deliverables/LinguaFlow-Campus, xem docs/grammar-cms.md. Tạo 6 nhóm, 18 bài, 54 bài tập, ghi chú, thẻ, CMS có xem trước và JSON. Kiểm tra quyền theo chủ sở hữu, bản nháp và chấm điểm. Giữ vai trò teacher hiện hữu.
- Minh chứng — Build máy chủ, kiểm tra kiểu module và phụ thuộc, npm test 280/280. Cốc Cốc tự động với SQLite tạm kiểm tra ba vai trò, màn hình 390 px, xem trước, xuất bản, JSON, điểm, ghi chú và thẻ.
- Nhóm kiểm chứng — Rà tiếng Anh, biến thể đáp án, quy định điểm hoàn thành, quyền nội dung theo lớp và thử đa máy trên máy chủ chung. Chưa xác nhận mọi màn hình hay triển khai công khai.

<a id="prompt-132"></a>
## Prompt 132 · 19/12/2026 11:38:46 +0700 (thời điểm ghi) · Mốc 3–4

- Ý chính — Sửa phân tích phụ đề, chia commit Campus, tạo PR, review và merge vào dev.
- AI đã làm — Tách commit trên feature/campus-cms-subtitles. Cài bộ đọc YouTube, sửa phát hiện công cụ, bổ sung nhập bản chép lời có mốc. Đã thử Cốc Cốc với video mẫu BBC tới bước xuất SRT, API nhập SRT/VTT và văn bản. Build máy chủ và 281 kiểm thử đạt.
- Nhóm kiểm chứng — Kiểm tra trạng thái PR trên GitHub, mạng YouTube, Whisper, dịch và Windows trên thiết bị nhóm.

<a id="prompt-133"></a>
## Prompt 133 · 19/12/2026 11:38:46 +0700 (thời điểm ghi) · Mốc 3–4

- Ý chính — Viết master prompt để Codex đánh giá từng trang, logic, quyền, đăng nhập, bảo mật, chống gian lận và hoàn thiện bản cuối.
- AI đã làm — Tạo docs/master-prompt-final.md từ danh mục 34 trang và hai trang gốc, quy định nhiệm vụ, minh chứng và tiêu chí nghiệm thu. Đây là prompt, chưa phải báo cáo nghiệm thu.
- Nhóm kiểm chứng — Đối chiếu đề LMS, quy định thi, quyền từng lớp và môi trường trước khi chạy.

<a id="prompt-134"></a>
## Prompt 134 · 20/12/2026 12:58:54 +0700 (thời điểm ghi) · Mốc 3–4

- Ý chính — Tiếp tục PR, review, merge dev, thực hiện master prompt.
- AI đã làm — Đã nhận xét và merge PR #3 vào dev tại 5036efb. Chạy kiểm thử gốc và khảo sát trang.
- Nhóm kiểm chứng — Thiết bị thật, nội dung, quyền lớp và minh chứng LMS.

<a id="prompt-135"></a>
## Prompt 135 · 20/12/2026 12:58:54 +0700 (thời điểm ghi) · Mốc 3–4

- Ý chính — Tiếp tục.
- AI đã làm — Sửa ghi chú, tiến độ và điều hướng. Đạt 283 kiểm thử, khảo sát 58 lượt trên Cốc Cốc. Xem docs/final/report.md.
- Nhóm kiểm chứng — Thiết bị thật, nội dung, quyền lớp và minh chứng LMS.

<a id="prompt-136"></a>
## Prompt 136 · 20/12/2026 13:05:32 +0700 (thời điểm ghi) · Mốc 3–4

- Ý chính — Kiểm tra Whisper, dịch phụ đề, mất mạng và viết master prompt hoàn thiện website, phân quyền, bảo mật, chống gian lận.
- AI đã làm — Cài và xác minh mô hình cục bộ. Sửa tự dịch tiếp, thông báo lưu nháp và trạng thái nộp. Cốc Cốc kiểm tra mất mạng, lưu trữ đầy và mất phản hồi. 283 kiểm thử đạt. Bổ sung mục 9 trong master prompt và biên bản media-recovery.md.
- Nhóm kiểm chứng — Windows, micro và mạng thực, rà chất lượng dịch, tình huống lớp học và minh chứng LMS.

<a id="prompt-137"></a>
## Prompt 137 · 20/12/2026 21:36:15 +0700 (thời điểm ghi) · Mốc 3–4 · docs/final và PR #5

- Người dùng · Ý chính — Thực hiện master prompt, rà soát và hoàn thiện Campus, chia commit theo tính năng, đẩy GitHub, tạo PR, review rồi merge vào dev. Có thể dùng thêm mô hình từ FreeLLMAPI.
- AI đã làm — Đối chiếu dev 933ba9b, mã Recovery, bản Campus trên máy, đề BTL-07 đã lưu và docs/master-prompt-final.md. Tách thay đổi theo tính năng, thử trên SQLite tạm và mở [PR #5](https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/pull/5).
- Nhóm kiểm chứng — Đọc diff và phân biệt thay đổi do AI thực hiện với phần tự làm của sinh viên.

<a id="prompt-137a"></a>
## Prompt 137a · 20/12/2026 21:36:15 +0700 (thời điểm ghi) · Mốc 3–4 · docs/final và PR #5

- Tác vụ AI trung gian · Ý chính — Rà soát độc lập việc phục hồi thi thử, lưu nháp, nhiều tab và mất phản hồi.
- AI đã làm — Thử lại gói lưu cũ, giữ câu vừa sửa, kiểm tra hạn, phiên bản và biên nhận trong backend/exams.js, views/exams.js, exams.test.mjs và exam-session.cjs.
- Nhóm kiểm chứng — Thử mạng di động thật và chính sách thi trước khi sử dụng ngoài luyện tập.

<a id="prompt-137b"></a>
## Prompt 137b · 20/12/2026 21:36:15 +0700 (thời điểm ghi) · Mốc 3–4 · docs/final và PR #5

- Tác vụ AI trung gian · Ý chính — Đối chiếu giao, nộp, chấm lại và cách ly dữ liệu giữa hai giảng viên và sinh viên.
- AI đã làm — Sửa coursework.js, recordings.js và các màn lớp học. Thử hai lớp, chuyển lớp, giờ Việt Nam và đồng hồ trình duyệt chạy nhanh bảy ngày.
- Nhóm kiểm chứng — Thử lớp thật và xác nhận quy tắc cho tài khoản chưa xếp lớp.

<a id="prompt-137c"></a>
## Prompt 137c · 20/12/2026 21:36:15 +0700 (thời điểm ghi) · Mốc 3–4 · docs/final và PR #5

- Tác vụ AI trung gian · Ý chính — Kiểm tra phụ đề, lưu video riêng tư, thiếu công cụ và mất kết nối.
- AI đã làm — Rà studio.js, video-studio.js và video-vietnamese.js. Thử Whisper, video im lặng, SRT, VTT, lưu lại khi mất biên nhận, dịch chậm và sửa tay.
- Nhóm kiểm chứng — Nghe lại giọng khác, duyệt nghĩa dịch và kiểm tra máy Windows.

<a id="prompt-137d"></a>
## Prompt 137d · 20/12/2026 21:36:15 +0700 (thời điểm ghi) · Mốc 3–4 · docs/final và PR #5

- Thử FreeLLMAPI · Ý chính — Tìm một lỗi ngữ pháp trong câu mẫu She walk to school every Friday.
- AI đã làm — Thử đường dẫn coach với dữ liệu tổng hợp. Mô hình trả về thay walk bằng walks và có giải thích. Không áp dụng vào bài sinh viên.
- Nhóm kiểm chứng — Giảng viên kiểm tra gợi ý trước khi dùng trong học liệu.

<a id="prompt-137e"></a>
## Prompt 137e · 20/12/2026 21:36:15 +0700 (thời điểm ghi) · Mốc 3–4 · docs/final và PR #5

- Thử FreeLLMAPI · Ý chính — Dịch hai câu tự tạo về lớp tiếng Anh thứ Sáu và việc học ở thư viện rồi tạo câu hỏi có bằng chứng.
- AI đã làm — Thử studio-ai với hai câu mẫu. Mô hình trả hai nghĩa, một câu hỏi và bốn lựa chọn. Không gửi tệp hay bài nộp thật, không lưu kết quả vào thư viện.
- Nhóm kiểm chứng — Duyệt cách dịch và phương án gây nhiễu.

<a id="prompt-138"></a>
## Prompt 138 · 20/12/2026 21:36:15 +0700 (thời điểm ghi) · Mốc 3–4 · docs/final và PR #5

- Người dùng · Nguyên văn — tiếp tục
- AI đã làm — Tiếp tục sửa và review PR #5. Bản sạch cb9588d đạt 289 kiểm thử Node, 58 lượt mở trang với 6 phiên Cốc Cốc và kiểm thử CMS. Kiểm tra cú pháp 324 tệp. Lập [biên bản](final/report.md), ma trận quyền, bảng lỗi và gói ảnh. Đã sao lưu, thử phục hồi riêng và chạy lại máy chủ 5207. Tại thời điểm ghi, PR chờ bước xác nhận merge trên GitHub.
- Nhóm kiểm chứng — Kiểm tra trạng thái PR trên GitHub, nội dung, thiết bị thật, Figma, video OBS và LMS. Chưa xác nhận sinh viên tự sửa hoặc phê duyệt.

<a id="prompt-139"></a>
## Prompt 139 · 26/12/2026 23:41:46 +0700 (thời điểm ghi) · Mốc 3 · nhánh feature/sv2-review-fixes

- Người dùng (PHAM XUAN PHU) · Nguyên văn — hãy commit thêm vào link đấy và  hãy nhập vai là một người giám khảo chấm và bạn cần xem đang thiếu những cái gì rồi đưa ra ý kiến để tôi duyệt xem có được không
- Người dùng · Nguyên văn, sau khi xem 5 đề xuất — cập nhật cho tôi cả commit
- Người dùng · Nguyên văn, xác nhận làm cả 5 mục qua fork và PR — ok
- AI (Claude) đã làm — Sửa js/session-ui.js để nền tối khu Tự học dùng đúng màu; sửa đường dẫn trong scripts/build-demo.mjs trên Windows; bật hộp thư thử trong scripts/start-team.mjs; thêm scripts/demo-class.mjs và tests/demo-class.test.mjs; cập nhật README, DOC-TRUOC.txt và bổ sung tài liệu Mốc 1 cùng wireframe mà README dẫn tới.
- Kết quả — npm test trên Windows có 290 kiểm thử, 289 đạt, 1 bỏ qua. Đã mở các màn sinh viên và giảng viên ở 1440 px, 390 px, sáng và tối; đăng ký thử từ bài đánh giá tới đăng nhập; chạy lại kịch bản classroom, signin, study-campus. Chưa thử thiết bị thật, macOS và Docker.
- Nhóm kiểm chứng — Đọc hiểu từng commit, tự sửa thêm phần của mình, thành viên khác review PR trước khi gộp. Rà lại câu tiếng Anh trong lớp mẫu. Tài liệu Mốc 1 bổ sung là bản ghi ngày 02–05/12/2026.

<a id="prompt-140"></a>
## Prompt 140 · 26/12/2026 23:55:05 +0700 (thời điểm ghi) · Mốc 3 · PR #6

- Người dùng (PHAM XUAN PHU) · Nguyên văn — sửa commit nưã ghi chú thích vào đấy
- AI (Claude) đã làm — Hiểu là sửa tiếp lỗi mũi tên quá to ở trang Ngữ pháp khu Tự học và ghi chú thích. Đặt kích thước cho .gram-head .chev trong assets/member-experience/css/tools.css kèm chú thích tiếng Việt. Thêm phần giải thích từng commit vào mô tả PR #6, không viết lại lịch sử commit.
- Kết quả — Mũi tên còn 16 × 16 px ở 1440 px (sáng, tối) và 390 px, bấm mở chủ điểm được, không tràn ngang.
- Nhóm kiểm chứng — Mở trang Ngữ pháp, đọc chú thích và tự giải thích lại từng commit.

<a id="prompt-144"></a>
## Prompt 144 · 28/12/2026 10:59:17 +0700 (ghi nhận) · Mốc 3–4 · LMS

- Ý chính — Đọc thông báo VietCodeDi trên Cốc Cốc và hoàn thiện BTL.
- AI đã làm — Xác minh khóa nộp 23:59 ngày 28/12, hai mốc chưa nộp, đối chiếu dev ca3ee0e. Xem trang chủ GitHub Pages.
- Nhóm cần kiểm chứng — Phạm vi demo công khai và minh chứng OBS của từng người.

<a id="prompt-145"></a>
## Prompt 145 · 28/12/2026 10:59:17 +0700 (ghi nhận) · Mốc 3–4 · tests/app.test.mjs

- Ý chính — Cho phép commit, push feature, PR vào dev và nộp hai báo cáo đúng tiến độ.
- AI đã làm — Tạo nhánh feature/milestones-3-4, thêm kiểm thử nộp lại, chấm và tải lại trong bản sao dev. 289/290 đạt, hosted bị chặn mở cổng. Chưa tính PR hay nộp LMS là hoàn tất tại thời điểm ghi.
- Nhóm cần kiểm chứng — Chạy lại hosted trên máy có quyền mở cổng, tự giải thích và quay OBS, rà soát PR và biên nhận LMS.

<a id="prompt-147"></a>
## Prompt 147 · 28/12/2026 11:05:16 +0700 (ghi nhận) · BTL-07 · Campus, README, docs/final, PR #7

- Ý chính — Đọc lại đề, rà từng nhiệm vụ, hoàn thiện đúng bản LinguaFlow đang làm và cập nhật main.
- AI đã làm — Đọc đề LMS, đối chiếu 16 màn, bảng việc và thư mục LinguaFlow-Campus với dev. Tích hợp thay đổi Campus vào bản kiểm tra, bổ sung điểm quiz theo tuần và kiểm thử, hướng dẫn quên mật khẩu, giới hạn bí danh admin mặc định, phục hồi 16 tài liệu README. 291/292 đạt, hosted gặp EPERM. PR #7 đã mở. Chưa tính merge hay nộp LMS là hoàn tất khi ghi mục này.
- Nhóm kiểm chứng — Rà 3 thẻ M2 chờ minh chứng, quay OBS, giải thích thay đổi, kiểm tra bản mới trên thiết bị thật, chạy lại hosted, đối chiếu GitHub và biên nhận LMS.

<a id="prompt-148"></a>
## Prompt 148 · 28/12/2026 15:18:55 +0700 (ghi nhận) · Campus mốc 3–4

- Ý chính — Hoàn thiện ngoài OBS, triển khai Campus và cập nhật GitHub, LMS.
- AI — Thêm trang chọn vai, sửa lỗi Back, kiểm thử Node, Chrome và Docker.
- Nhóm kiểm chứng — Thử trên thiết bị thật, rà phân quyền và minh chứng cá nhân.

<a id="prompt-149"></a>
## Prompt 149 · 28/12/2026 15:18:55 +0700 (ghi nhận) · Campus mốc 3–4

- Ý chính — Chỉ dùng phương án miễn phí.
- AI — Xuất bản GitHub Pages và chọn Render Free.
- Nhóm kiểm chứng — Thử trên thiết bị thật, rà phân quyền và minh chứng cá nhân.

<a id="prompt-150"></a>
## Prompt 150 · 28/12/2026 15:18:55 +0700 (ghi nhận) · Campus mốc 3–4

- Ý chính — Người dùng tự đăng nhập Render.
- AI — Dùng kho công khai, không kết nối tài khoản GitHub riêng.
- Nhóm kiểm chứng — Thử trên thiết bị thật, rà phân quyền và minh chứng cá nhân.

<a id="prompt-151"></a>
## Prompt 151 · 28/12/2026 15:18:55 +0700 (ghi nhận) · Campus mốc 3–4

- Ý chính — Cho phép tạo mật khẩu demo ngẫu nhiên trên Render.
- AI — Dùng Generate cho biến môi trường, không lưu mật khẩu trong mã hoặc báo cáo.
- Nhóm kiểm chứng — Thử trên thiết bị thật, rà phân quyền và minh chứng cá nhân.

<a id="prompt-152"></a>
## Prompt 152 · 28/12/2026 15:18:55 +0700 (ghi nhận) · Campus mốc 3–4

- Ý chính — Tiếp tục nhiệm vụ chưa hoàn thành.
- AI — Kiểm tra CI, merge PR 9 và 10, khởi chạy Render Singapore từ 8db9542.
- Nhóm kiểm chứng — Thử trên thiết bị thật, rà phân quyền và minh chứng cá nhân.

<a id="prompt-152"></a>
## Prompt 152 · 28/12/2026 15:21:25 +0700 (thời điểm ghi) · Mốc 3–4

- Ý chính — Tiếp tục nhiệm vụ chưa hoàn thành.
- Codex — Xác minh CI 52223349621, hợp nhất PR 9 và 10, triển khai Render Free tại Singapore từ 8db9542. Mở trang chủ trên Cốc Cốc và xác nhận LMS lưu URL cùng mốc 3 đạt tiến độ 100%, mốc 4 80%, đều chờ duyệt.
- Nhóm kiểm chứng — Đăng nhập thực tế, kiểm tra trên thiết bị thật, review chéo và tự thực hiện OBS.

<a id="prompt-153"></a>
## Prompt 153 · 28/12/2026 15:34:38 +0700 (ghi nhận) · BTL-07 · kiểm tra trực tuyến

- Ý chính — Dùng tài khoản demo Render để kiểm tra ba vai trò, sửa lỗi và rà soát các mốc.
- Codex — Đã đăng nhập và đăng xuất cả ba vai trò trên Render, kiểm tra tải 23 màn. Bổ sung hai kịch bản sẵn có vào CI và xác nhận nhóm roles đạt. LMS sau tải lại hiển thị 90%, 90%, 100%, 80% và 6/7 thẻ xong. Không lưu mật khẩu. Không sửa mã ứng dụng khi chưa tái hiện lỗi.
- Nhóm kiểm chứng — SV1 review LF-M2-02, xác nhận quyền xem Figma và prototype, điện thoại thật, OBS. Thử riêng các thao tác ghi trên lớp demo nếu cần, kết quả CI dùng dữ liệu tách biệt.

<a id="prompt-154"></a>
## Prompt 154 · 28/12/2026 15:44:04 +0700 (ghi nhận) · LF-M2-02 và Figma

- Ý chính — SV1 nhờ review T01–T05, kiểm tra quyền xem Figma, hoàn thiện prototype mobile, cập nhật các mốc VietCodeDi trừ OBS.
- Codex — Đọc mã, xem 10 ảnh cũ, bổ sung kiểm thử ở [PR 15](https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/pull/15), commit b8080e3. [CI 52258862596](https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/actions/runs/52258862596) đạt test, roles, render. Trong campus-viewport-checks (7 ngày), tìm T01–T05 ở 390 và 1440 px. T01 có lớp, tìm rỗng, chặn tải module để kiểm tra đang tải và lỗi rồi tải lại. T02 tạo bộ từ, T03 mở form quiz, T04 đặt hạn, T05 chấm và xác nhận sinh viên nhận 8,5 cùng phản hồi. Không thấy tràn ngang toàn trang ở các điểm đo. Chưa kiểm tra lưu quiz trong kịch bản này.
- Figma — Share hiển thị Anyone can view. [Prototype](https://www.figma.com/proto/k4KVjsjVuRT9DmhxkHLfgc/LinguaFlow?page-id=21-2&node-id=122-2&starting-point-node-id=122%3A2&scaling=scale-down) dùng bản sao 16 màn mobile, 4 vai trò và 72 liên kết điều hướng đã đối chiếu đích. Đã mở màn chọn vai trò, cập nhật mốc 1 trên LMS.
- Nhóm kiểm chứng — Đây là review có AI hỗ trợ theo yêu cầu SV1. Thử cảm ứng trên điện thoại thật, đối chiếu ảnh và bổ sung OBS riêng. Không ghi nhận phê duyệt cá nhân thay sinh viên.

<a id="prompt-161"></a>
## Prompt 161 · 30/12/2026 09:53:53 +0700 (thời điểm ghi) · Đồng bộ giao diện, rút gọn thao tác

- Người dùng (PHAM XUAN PHU) · Nguyên văn — phần frontend kiểm tra lại toàn bộ web để các trang có chủ đề đồng bộ, dễ nhìn để học, người học dễ thao tác giảm bớt các thao tác rườm ra, tối ưu
- AI đã làm — Mở 41 trang ở 1440 px, 390 px và nền tối. Sửa trang Phát âm bị lỗi khi thẻ không có cấp độ, đồng hồ Phòng tự học khó đọc, hình Lumi đè chữ. Dùng một màu nút chính #2458df. Trắc nghiệm mở bằng một lần bấm, bài cần làm và cần chấm mở sẵn, thẻ từ vựng lên đầu trang.
- Kết quả — npm test 293/293. Đạt các kịch bản shared-coursework, acceptance, grammar-cms, arrival, study-campus, sidebar, classroom, learn, goal. Kịch bản entry báo 400 thay vì 403 ở dòng 70, giống hệt trên dev trước khi sửa.
- Nhóm kiểm chứng — Phú tự đi qua một đề trắc nghiệm, một lượt thẻ và một bài nộp trên điện thoại thật, giải thích isWide() và showDetail() trong js/ui.js.

<a id="prompt-155"></a>
## Prompt 155 · 28/12/2026 20:31:58 +0700 (thời điểm ghi) · LF-M2-02 · T01–T05

- Người dùng (PHAM XUAN PHU) · Nguyên văn — đọc file này và làm theo tất cả các mục trong file cho tôi r đẩy lên github tôi đang mở lưu ý nhớ cả commit
- Tệp kèm — LinguaFlow_SV2_Phu_GitHub_VSCode.pdf, hướng dẫn 19 bước cho SV2.
- AI (Claude) đã làm — Tạo nhánh feature/sv2-teacher từ dev, đi qua T01–T05 bằng Chrome tự động trên dữ liệu tách biệt. Tái hiện và sửa ba lỗi ở commit fab99c3: T04/T05 không tìm được khi gõ không dấu; nút Xem bài nộp báo trống khi sinh viên chỉ có bài đã chấm; danh sách trống hướng dẫn sai và thiếu nút xóa bộ lọc.
- Kết quả — Kịch bản tests/browser/shared-coursework.cjs thất bại trên mã cũ, đạt trên mã mới. Không thấy tràn ngang ở 360, 390, 768, 1440 px. npm test trên Windows, Node 26: 292 kiểm thử, 291 đạt, 1 lỗi demo-export đã có sẵn trên dev, bản sửa nằm ở PR 6.
- Nhóm kiểm chứng — Phú tự lặp lại các bước trên trình duyệt, giải thích showEmpty() và searchable(), quay OBS. SV1 review PR.

<a id="prompt-156"></a>
## Prompt 156 · 28/12/2026 20:59:03 +0700 (thời điểm ghi) · PR 6, PR 17

- Người dùng (PHAM XUAN PHU) · Nguyên văn — cứ mỗi 8 tiếng lại cập nhật lại commit với ra soát  xem có lỗi với các vấn đề thì xem lại giúp tôi và nếu có sáng kiến mới thì nhớ bảo tôi để tôi xem duyệt thì mới làm
- Người dùng · Nguyên văn — chỗ nào xung đột xử lí lỗi luôn với commit càng nhiều càng tốt
- AI (Claude) đã làm — Đặt lịch rà soát 06:00, 14:00, 22:00 trên máy của Phú. Tìm nguyên nhân lỗi tràn ngang lúc có lúc không ở màn báo lỗi 390 px: địa chỉ tệp dài trong .error-note không xuống dòng. Sửa ở commit 13c6796, kiểm thử tách commit riêng. Gộp thử dev vào nhánh PR 6 trên máy, chưa đẩy được vì GitHub yêu cầu quyền workflow.
- Kết quả — Kịch bản shared-coursework thất bại trên CSS cũ, đạt 6 lần liên tiếp trên CSS mới.
- Nhóm kiểm chứng — Chặn tải js/modules/teacher.js trong DevTools ở 390 px rồi xem thông báo lỗi; giải thích overflow-wrap.

<a id="prompt-157"></a>
## Prompt 157 · 29/12/2026 23:11:03 +0700 (thời điểm ghi) · Màn giảng viên T01, T02, T04, T05

- Người dùng (PHAM XUAN PHU) · Nguyên văn — cập nhật tiếp commit với các thứ cho tôi
- Cách hiểu — Rà soát tiếp từ dev mới nhất (sau khi PR 6 và PR 17 đã gộp), sửa lỗi thật, mỗi lỗi một commit, đẩy lên feature/sv2-teacher.
- AI (Claude) đã làm — Sửa 4 lỗi đã tái hiện: nhãn nộp muộn ở Tổng quan tính sai sau khi sửa hạn (96baa5a); sửa thẻ làm thẻ rời bộ từ đã lưu trữ (b107f2f); gia hạn bài giao làm mất học liệu đã lưu trữ (4fd29b0); không lưu được bài giao khi sinh viên đã nộp bị khóa tài khoản, tên bị để trống (f050b2b). Thêm 3 kiểm thử Node và kịch bản tests/browser/teacher-edits.cjs.
- Kết quả — Windows, Node 26: npm test 296/296 đạt; teacher-edits.cjs đạt 5/5 trên mã mới, trên dev cũ có 4 kiểm tra thất bại; shared-coursework.cjs đạt. Kịch bản mới chưa chạy trong CI vì chưa thêm vào workflow. Nhãn nộp muộn chỉ kiểm bằng kiểm thử Node.
- Nhóm kiểm chứng — Phú lưu trữ một bộ từ rồi sửa thẻ, gia hạn bài giao có bộ từ đó; giải thích vì sao dùng brief.dueAt và vì sao máy chủ chỉ nới điều kiện cho sinh viên, học liệu đã có sẵn trong bài. SV1 review PR.

<a id="prompt-158"></a>
## Prompt 158 · 30/12/2026 09:11:53 +0700 (thời điểm ghi) · Thông tin tác giả commit

- Người dùng (PHAM XUAN PHU) · Nguyên văn — “hãy xóa tên m đi tất  cả tên của m 1 là để tên tao 2 là m xóa tên m đi”; “đổi tên claude thành tên t”
- Cách hiểu — Bỏ dòng đồng tác giả Claude ở commit của Phú, commit chỉ đứng tên luuphamxuanphu-dotcom. Phần khai báo dùng AI trong tài liệu vẫn giữ.
- AI (Claude) đã làm — Tạo lại 6 commit của PR 23 trên nhánh feature/sv2-teacher-fixes với cùng nội dung mã, bỏ dòng đồng tác giả, và cập nhật mã commit ở Prompt 157. Không force push. 17 commit đã nằm trong dev và main còn dòng này vì cần viết lại lịch sử chung.
- Nhóm kiểm chứng — Phú và SV1 quyết định có viết lại lịch sử dev và main hay không.

<a id="prompt-159"></a>
## Prompt 159 · 30/12/2026 09:20:01 +0700 (thời điểm ghi) · Rà soát định kỳ · PR 24

- Nguồn — Lượt rà soát tự động theo lịch Phú đã đặt ở Prompt 156, không phải prompt gõ trực tiếp.
- AI (Claude) đã làm — Kiểm tra dev và PR 24, tái hiện rồi sửa 3 lỗi: Tổng quan sinh viên gắn nhãn nộp muộn sai sau khi giảng viên rút hạn (d8f2da0); sửa bộ từ làm đổi chủ đề khi chủ đề đã lưu trữ (2cc39b7); sửa bài video bị lỗi tương tự (ac6cf30). Thêm 1 kiểm thử Node và 3 kiểm tra trình duyệt.
- Kết quả — Windows, Node 26: npm test 297/297 đạt; teacher-edits.cjs 8/8 đạt, trên mã cũ có 3 kiểm tra mới thất bại; shared-coursework.cjs đạt. 7 màn giảng viên và sinh viên ở 390 và 1440 px, sáng và tối: không tràn ngang, không lỗi JavaScript.
- Nhóm kiểm chứng — Admin lưu trữ một chủ đề, giảng viên sửa bộ từ và video thuộc chủ đề đó; rút hạn một bài đã nộp rồi xem Tổng quan sinh viên. Phú giải thích topicChoices() và sub.brief. Chưa thử trên điện thoại thật.

<a id="prompt-160"></a>
## Prompt 160 · 30/12/2026 09:52:04 +0700 (thời điểm ghi) · Rà soát backend trước khi đưa lên máy chủ

- Người dùng (PHAM XUAN PHU) · Nguyên văn — kiểm tra lại toàn bộ backend, chuẩn bị kiểm tra lại tất cả lỗi trước khi đẩy lên sever hoàn thiện lại cho dự án vẫn chạy tốt nhưng tối ưu về dung lượng tải web, update thêm các phần bạn cho là nên sửa, chưa được tốt
- AI (Claude) đã làm — Đọc toàn bộ backend. Thêm nén, ETag và địa chỉ có mã nội dung (backend/static-files.js); nén lại 8 ảnh. Sửa: giới hạn đăng nhập gộp cả lớp khi đứng sau HTTPS; dữ liệu null hoặc Origin sai gây lỗi 500; tải video chậm giữ chỗ xử lý của người khác; AI học thử và gợi ý chưa giới hạn; lỗi máy chủ không có nhật ký; video mẫu không hỗ trợ khoảng byte cho Safari.
- Kết quả — Linux, Node 22: npm test 304/304 đạt. 30 màn theo 4 vai trò không có lỗi JavaScript hoặc HTTP. Tổng quan sinh viên lần đầu từ 1857 KB còn 753 KB, lần sau từ 1772 KB còn 41 KB. 40 học viên mở cùng lúc trên máy thử: không có lỗi.
- Chưa kiểm — Docker đầy đủ, Whisper, dịch Anh–Việt, YouTube, AI thật và gửi email thật; Safari thật; máy Arm của Oracle.
- Nhóm kiểm chứng — Phú mở DevTools, thẻ Network, tải một trang hai lần và so dung lượng; giải thích ETag, import map và vì sao db.json phải là private. SV1 review PR.

<a id="prompt-166"></a>
## Prompt 166 · 30/12/2026 14:08 +0700 (ghi nhận) · Mốc 4 · Render

- Ý chính — Kiểm tra Render, triển khai main nếu cũ, thử giao, nộp và chấm bài. Ghi nhận đóng góp SV1 qua các commit có nội dung thực.
- Codex — Render từ 8db9542 sang df4b762 (PR #27, Live). Trên lớp demo, giao bài viết B1 [QA df4b762] A study routine. Lưu nháp 84 từ và tải lại đúng nội dung. Nộp lúc 14:03:46 ngày 30/12/2026, giảng viên nhận đúng bài, công bố 9/10 và nhận xét thử. Sinh viên đăng nhập lại và tải lại thấy đủ điểm, phản hồi và bài đã khóa. Bổ sung kiểm thử trình duyệt trong PR #28.
- Nhóm kiểm chứng — Đây là dữ liệu thử trên Render Free có thể mất khi khởi động lại. SV1 tự giải thích và chạy lại kiểm thử, giữ nguyên tác giả các đóng góp trước.

<a id="prompt-167"></a>
## Prompt 167 · 30/12/2026 14:08 +0700 (ghi nhận) · Mốc 4 · AI và bài nói

- Ý chính — Kiểm tra AI và khả năng nghe giọng đọc của sinh viên.
- Codex — Đối chiếu cấu hình Render và backend/ai-provider.js. Chưa cấu hình mô hình bên ngoài. Gợi ý chấm đọc văn bản/kịch bản. Thêm tests/speaking-playback.test.mjs dùng word-routine.wav. Chạy cục bộ cùng tests/ai-routes.test.mjs đạt 3/3, kiểm tra giảng viên chỉ nghe sau khi nộp, sinh viên khác không nghe được và dữ liệu khi tua khớp.
- Nhóm kiểm chứng — Thử micro thật và phát lại trên Render. Kiểm thử cục bộ không xác nhận AI nghe và chấm phát âm.

<a id="prompt-168"></a>
## Prompt 168 · 30/12/2026 14:23 +0700 (ghi nhận) · Mốc 4 · Điều khiển AI

- Ý chính — Admin chỉ cần nhập khóa để kích hoạt, tự về chế độ không AI nếu khóa hết hạn hoặc bị tắt.
- Codex — Bổ sung kiểm tra khóa, tắt, gỡ, giới hạn lượt và hủy kết quả chờ. Nối các công cụ học, phản hồi và nhận dạng lời nói có xác nhận. Vẫn giữ thao tác thủ công. Điểm và việc công bố do giảng viên quyết định.
- Nhóm kiểm chứng — Dùng tài khoản quản trị riêng và khóa có hạn mức. Xác minh lại khi đổi nhà cung cấp, tắt AI và khởi động lại Render Free.

<a id="prompt-169"></a>
## Prompt 169 · 30/12/2026 14:23 +0700 (ghi nhận) · Mốc 4 · Nhà cung cấp AI

- Ý chính — Hỗ trợ nhiều loại API, gồm Claude và Gemini.
- Codex — Thêm Google Gemini, Anthropic Claude và OpenAI. Một nhà cung cấp hoạt động mỗi lần. Khi được phép, Gemini và OpenAI nhận dạng tối đa 30 giây lời nói. Tách riêng khóa theo nhà cung cấp. 75 kiểm thử cục bộ đạt với phản hồi mô phỏng và dữ liệu mẫu. Xuất được gói máy chủ.
- Nhóm kiểm chứng — Chưa thử khóa thật hoặc micro thật. Đối chiếu chữ không phải chấm phát âm. Khóa trên Render Free có thể mất khi triển khai lại. Không đưa khóa vào báo cáo, Git hoặc LMS.

<a id="prompt-170"></a>
## Prompt 170 · 30/12/2026 21:13 +0700 (ghi nhận) · Mốc 4 · Rà soát và sửa lỗi

- Nguyên văn — "commit nữa đi nhiều lên", sau đó "càng nhieueff càng tốt nhé".
- AI (Claude) — Đọc lại màn sinh viên, giảng viên, quản trị và máy chủ trên dev 8eada09, sửa lỗi trên nhánh `feature/sv2-ra-soat-3012`, mỗi lỗi một commit. Nhóm lỗi chính: bài đã khóa được mở sẵn và nhắc làm, máy chủ không cập nhật câu nghe chép khi giảng viên sửa transcript, gói ôn có bước rỗng hoặc ẩn thẻ, bản nháp trắc nghiệm bị ghi đè, bốn bài đọc sai tên, ngày học ghi theo múi giờ của máy, ô tìm kiếm phải gõ đúng dấu. Thêm `tests/student-flow.test.mjs`, `tests/study-days.test.mjs`, `tests/teacher-material-sync.test.mjs` và `tests/browser/student-flow.cjs`.
- Kết quả đã chạy — `npm test` trên Windows, Node 26 đạt 315/315. `student-flow.cjs` đạt ở 390 và 1440 px, bảy tình huống sửa lỗi đều hỏng khi chạy trên dev cũ. `teacher-edits.cjs` và `shared-coursework.cjs` đạt.
- Nhóm kiểm chứng — SV2 đọc từng commit, tự thử lại và giải thích được trước khi gộp. Trang hồ sơ đầu vào chưa được thử bằng trình duyệt; các ô tìm khác mới thử nhanh một từ khóa ở cỡ máy tính.

<a id="prompt-171"></a>
## Prompt 171 · 30/12/2026 22:26 +0700 (ghi nhận) · Mốc 4 · Rà soát duyệt hồ sơ và quản trị

- Nguyên văn — "commit tiếp di".
- AI (Claude) — Đọc trang duyệt hồ sơ, quản trị, Điều hành, Xưởng Lumi, biên tập bài đọc, học thử và trình soạn quiz trên dev 0c3c6ad, sửa lỗi trên nhánh `feature/sv2-quan-tri-3012`, mỗi lỗi một commit. Nhóm lỗi chính: lời giải quiz tự sinh giữ chữ "Đúng" sau khi đổi đáp án, hủy xác nhận làm mất biểu mẫu, bộ lọc thiếu cấp độ và trạng thái, nhật ký hiện mã thao tác, xem trước quyết định không báo phần thiếu, nội dung đang soạn bị xóa, lỗi máy chủ hiện bằng tiếng Anh. Thêm `tests/quiz-editor.test.mjs` và `tests/browser/admin-entry.cjs`.
- Kết quả đã chạy — `npm test` trên Windows, Node 26 đạt 318/318. `admin-entry.cjs` đạt 39/39 bước ở 390 và 1440 px; chạy trên dev cũ thì hỏng 38 bước, chỉ bước lưu quyết định đạt. `teacher-edits.cjs`, `shared-coursework.cjs` và `student-flow.cjs` đạt.
- Nhóm kiểm chứng — SV2 đọc từng commit, tự thử lại và giải thích được trước khi gộp. Nút "Đã lưu" ở học thử chưa được thử bằng trình duyệt.

<a id="prompt-172"></a>
## Prompt 172 · 30/12/2026 23:04 +0700 (ghi nhận) · Mốc 4 · Rà soát khu tự học

- Nguyên văn — "commit tài khoản tôi tiếp đi", sau đó "làm sao chạy cho tôi càng nhiều commit từ giờ đến 11h10".
- AI (Claude) — Đọc khu tự học của sinh viên và sửa lỗi trên nhánh `feature/sv2-luyen-tap-3012` nối tiếp PR 34, mỗi lỗi một commit. Nhóm lỗi chính: biểu đồ tuần dời sai chiều, thưởng tuần nhận lại mỗi ngày, mốc ngày theo múi giờ của máy, mất phần đã nhận giọng, nháp viết bị ghi đè, thông báo nêu số liệu mẫu, tên bộ thẻ bị dựng thành HTML. Ở danh mục bài học, xóa ô tìm bằng nút × nay bỏ luôn bộ lọc. Bản sửa đầu của biểu đồ tuần tính sai số ngày nghỉ, kịch bản trình duyệt phát hiện và đã sửa ở commit sau. Thêm `tests/browser/practice-tools.cjs`.
- Kết quả đã chạy — `npm test` trên Windows, Node 26 đạt 318/318. `practice-tools.cjs` đạt 50/50 bước ở 390 và 1440 px với micro giả; 46 bước đầu đều hỏng trên dev cũ, 4 bước thêm sau chưa chạy trên dev cũ.
- Nhóm kiểm chứng — SV2 đọc từng commit, tự thử lại với micro thật và giải thích được trước khi gộp.

<a id="prompt-173"></a>
## Prompt 173 · 31/12/2026 02:12 +0700 (ghi nhận) · Mốc 4 · Rà soát công cụ quản trị

- Nguyên văn — "ccommit tiêp cho tk luuphu".
- AI (Claude) — Ba màn Tổng quan, Người dùng, Cấu hình đã có PR 36, 37, 38 nên không làm trùng. Đọc sáu công cụ còn lại (Hồ sơ đầu vào, Điều hành, Xưởng Lumi, Biên tập bài đọc, Hướng dẫn Lumi, Nguồn học liệu) và sửa 18 lỗi trên nhánh `feature/sv2-cong-cu-quan-tri-3112` nối tiếp PR 35, mỗi lỗi một commit. Nhóm lỗi chính: mất ghi chú hoặc gói đang soạn mà không hỏi, lưu xong nhảy về mục đầu, nút Lưu bị chặn mà không báo lỗi, báo đã gỡ khi không có gì để gỡ, sao chép hỏng khi mở web qua http trong mạng lớp, mất tiêu điểm bàn phím. Biên tập bài đọc không sửa gì. Thêm `tests/browser/admin-tools.cjs` và sửa hai bước chờ sai trong `admin-entry.cjs`.
- Kết quả đã chạy — `npm test` trên Windows, Node 26 đạt 318/318. `admin-tools.cjs` đạt 28/28 bước ở 390 và 1440 px với máy chủ và dữ liệu tạm; trên bản trước khi sửa thì 26 bước hỏng (bước gộp nhiều lỗi dừng ở lỗi đầu tiên). `admin-entry.cjs` trước đó lúc đạt lúc hỏng, sau khi sửa đạt 6/6 lần chạy; `teacher-edits.cjs` đạt.
- Nhóm kiểm chứng — SV2 đọc từng commit, tự thử lại và giải thích được trước khi gộp. Sao chép qua http được thử bằng cách tắt bộ nhớ tạm của trình duyệt, chưa thử trên máy khác trong mạng lớp.

<a id="prompt-174"></a>
## Prompt 174 · 31/12/2026 07:13 +0700 (ghi nhận) · Mốc 4 · Rà soát qua đêm

- Nguyên văn — "hãy chạy cho tôi từ giờ đến sáng nay liên tục cập nhật tìm lỗi và commit liên tục để đẩy lên github , tôi chấp nhận hết yêu cầu của bạn liên quan đến công việc nên là không phải hỏi lại đâu tôi luôn duyệt và hãy đừng để máy tính tắt khi làm việc", sau đó "hãy làm sao để ít xin quyền nhất có thể".
- AI (Claude) — Chạy 44 đợt rà soát trên nhánh `feature/sv2-ra-soat-dem-3112` nối tiếp PR 39, tổng 159 commit, không thêm tính năng. Nhóm lỗi chính: nút nghe và luyện nói; giảng viên mất nhận xét đang viết khi sinh viên nộp bản mới; sửa bài nghe hoặc video làm mất tên người nói và phần sinh viên đã luyện; câu bị cắt ở "Dr. Smith"; phút luyện bị cộng dư; thẻ của bộ từ lưu trữ vẫn bị đếm; đường dẫn tới bài đã gỡ không có lời báo; dữ liệu dài làm tràn màn hình; nhiều chỗ lệch bố cục ở điện thoại, máy tính bảng và chế độ tối. Một lỗi ngày huy hiệu do chính AI gây ra trong đêm đã được tìm thấy và sửa.
- Kết quả đã chạy — `npm test` trên Windows, Node 26 đạt 340/340. Lượt cuối các kịch bản trình duyệt `member-core`, `long-content`, `student-flow`, `study-review`, `shared-coursework`, `teacher-edits`, `sample-content` đều đạt. Trên GitHub, `grammar-cms.cjs` hỏng một lần do hết thời gian chờ, các lượt sau đạt, chạy lại trên máy 5/5 lần đạt; chưa chắc nguyên nhân, đã nới thời gian chờ và cho in lý do khi hỏng (chạy 3/3 lần đạt khi máy bị ép tải). Chưa chạy được `perf`, `grammar-before`, `offline`, `subtitle-retry` và `campus-online` vì thiếu công cụ hoặc máy chủ thật.
- Nhóm kiểm chứng — SV2 đọc từng commit, tự thử lại và giải thích được trước khi gộp. Micro, giọng đọc và máy chủ phụ đề trong kịch bản là giả lập, cần thử lại trên máy thật.

<a id="prompt-175"></a>
## Prompt 175 · 01/01/2027 23:27 +0700 (ghi nhận) · Mốc 4 · Rà soát khu tự học

- Nguyên văn — "commit tiep cho toi de di".
- AI (Claude) — Tìm và sửa lỗi trên nhánh `feature/sv2-ra-soat-0101` nối tiếp PR 40, 30 commit sửa lỗi và kiểm thử, không thêm tính năng. Nhóm lỗi chính: khu tự học làm mất tiêu điểm bàn phím sau mỗi thao tác; câu trả lời đúng bị chấm sai vì dấu nháy cong hoặc khoảng trắng trước dấu chấm; hết giờ kiểm tra đầu vào khi đang hỏi thoát thì dễ mất kết quả; trắc nghiệm thẻ từ có thể thiếu hoặc trùng đáp án; bộ thẻ mới không đúng bốn từ đã hiện; nút Phát kẹt ở audio dự phòng; chọn lại cùng một tệp không được nạp.
- Kết quả đã chạy — `npm test` trên Windows, Node 26 đạt 341/341. Kịch bản mới `tests/browser/keyboard-focus.cjs` đạt 11/11 phần; 8 phần viết đầu tiên khi chạy trên bản trước khi sửa đều không đạt. Các kịch bản `member-core`, `practice-tools`, `student-flow`, `study-review`, `long-content`, `teacher-edits`, `sample-content`, `grammar-cms` đều đạt. Chưa thử trên trình duyệt: bảng so sánh cài đặt hai thiết bị, nạp lại tệp JSON ngữ pháp và tệp phụ đề, ôn lỗi quiz với dấu nháy cong.
- Nhóm kiểm chứng — SV2 đọc từng commit, tự thử lại và giải thích được trước khi gộp, nhất là các phần chưa thử trên trình duyệt ở trên.

<a id="prompt-173-sv3"></a>
## Prompt 173-SV3 · 31/12/2026 00:50 +0700 (ghi nhận) · Mốc 4 · Quản trị: bộ lọc, xác nhận và bảng trên điện thoại

- Nguyên văn — "làm theo" kèm hướng dẫn GitHub và VS Code cho SV3, sau đó "commit được càng nhiều càng tốt".
- AI (Claude) — Chạy bản máy chủ, thử A01, A02, A03, tái hiện từng lỗi rồi sửa, mỗi lỗi một commit: lưu xong mất bộ lọc ở Người dùng và Cấu hình; chuyển trang mất tiêu điểm bàn phím; nút xác nhận chỉ ghi "Lưu thay đổi"; lỗi danh mục không nêu ô sai; lưu danh mục xóa thông báo đang soạn; lịch sử tài khoản không ghi tên và nằm ngoài tầm nhìn; nút thao tác nằm ngoài màn hình ở 390 px. Thêm `tests/taxonomy-messages.test.mjs` và `tests/browser/admin-screens.cjs`.
- Kết quả đã chạy — Linux, Node 24: `npm test` đạt 316/316. `admin-screens.cjs` đạt ở 360, 390, 768 và 1440 px. Thử giữ thông báo đang soạn bằng tay trên bản máy chủ, chưa có kiểm thử tự động.
- Nhóm kiểm chứng — SV3 tự lặp lại, đọc và giải thích được từng commit. SV1 review trước khi gộp. Số 171 và 172 đã dùng ở nhánh của SV2.

<a id="prompt-174-sv3"></a>
## Prompt 174-SV3 · 31/12/2026 01:05 +0700 (ghi nhận) · Mốc 4 · Quản trị: đợt cải tiến thứ hai

- Nguyên văn — "trên 60 commit nhé". Chỉ commit thay đổi có nội dung, không tạo commit rỗng để đủ số.
- AI (Claude) — Rà lại Tổng quan, Người dùng và Cấu hình: hộp thoại có tên và báo đang xử lý; lưu xong tiêu điểm về đúng dòng; tài khoản mới đứng đầu danh sách; xem được mật khẩu tạm; Tổng quan dẫn tới đúng nhóm vai trò; chi tiết số liệu ghi tên học viên và bài; hỏi lại khi rời trang có thông báo chưa lưu; đếm mục khi lọc.
- Kết quả đã chạy — Linux, Node 24: `npm test` đạt 316/316. `admin-screens.cjs` đạt ở 360, 390, 768 và 1440 px. Mật khẩu tạm, phím Enter ở ô khóa API và câu hỏi khi rời trang được thử trên bản máy chủ, chưa có kiểm thử tự động.
- Nhóm kiểm chứng — SV3 đọc, tự thử và giải thích được từng commit. SV1 review trước khi gộp.

<a id="prompt-175-sv3"></a>
## Prompt 175-SV3 · 31/12/2026 01:55 +0700 (ghi nhận) · Mốc 4 · Quản trị: tách quy tắc, sửa tiêu điểm và kiểm thử trên máy chủ

- Nguyên văn — "thế thêm cho tôi pull requests và commit nốt đi".
- AI (Claude) — Tách quy tắc tài khoản, chia trang và số liệu Tổng quan khỏi giao diện để kiểm thử được. Sửa lỗi tái hiện được: mất tiêu điểm sau khi lưu lỗi, lưu thông báo, dùng Trợ lý AI và kiểm tra máy chủ; đổi kỳ làm đóng mục đang xem; bản mẫu đếm 0 flashcard hoạt động; email thiếu tên miền chỉ báo lỗi chung. Thêm mật khẩu tạm ngẫu nhiên, bỏ thay đổi và đếm ký tự thông báo, số tài khoản đang khóa. Thêm `tests/browser/admin-server.cjs` cho bốn phần ở Prompt 174 còn thiếu kiểm thử tự động.
- Kết quả đã chạy — Linux, Node 24: `npm test` đạt 328/328. `admin-screens.cjs` đạt ở 360, 390, 768 và 1440 px. `admin-server.cjs` đạt ở 1440 px.
- Nhóm kiểm chứng — SV3 thử theo `docs/admin-manual-check.md`, đọc và giải thích được từng commit. SV1 review trước khi gộp.
