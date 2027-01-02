# Sử dụng AI · LinguaFlow

Codex hỗ trợ phát triển mã, biên soạn học liệu mẫu, nhập các màn web vào Figma, rà soát PR #1, chạy kiểm thử và tổng hợp báo cáo. Yêu cầu chính là đối chiếu đề BTL-07, tích hợp nhánh phát triển, bảo toàn tính năng mở rộng, phân công trên LMS và chuẩn bị minh chứng.

Codex tích hợp mã IPA đã có tại máy, chỉnh CSS của luồng khách và chọn vai trò, đồng thời soạn tài liệu. Các commit do AI thao tác dưới tài khoản Git hiện có cần được phân biệt với phần sinh viên tự thực hiện. Chưa có đủ bằng chứng để quy phần mã tự sửa cho từng thành viên.

Kết quả và giới hạn kiểm tra nằm trong [báo cáo Mốc 2](milestone-2-submission.md). Nhóm cần kiểm chứng nội dung tiếng Anh, quyền học liệu, việc dùng micro và các tình huống lỗi, sau đó cập nhật phần tự sửa bằng liên kết PR, commit và OBS của từng người.

- [Prompt 129](prompts-log.md#prompt-129) · 19/12/2026 11:05:33 +0700 — Bản deliverables/LinguaFlow-Campus, js/domain/campus.js và backend/coursework.js bổ sung 8 chủ điểm, 4 đề ngữ pháp, 4 bài đọc mô phỏng ULIS/USSH và 12 bài nghe. Nhóm cần rà đáp án, mức độ và định dạng tham khảo trước khi dùng để đánh giá.

- [Prompt 130](prompts-log.md#prompt-130) · 19/12/2026 11:05:33 +0700 — js/learning/listening.js bổ sung chọn đáp án và sắp xếp câu, giữ chép câu, điền từ, chép đoạn. 277 kiểm thử đạt. API tài khoản sinh viên trả về đủ 12 bài nghe mới. Nhóm cần thử phát giọng tiếng Anh, chấm và tải lại tiến độ từng kiểu trên Cốc Cốc.

- [Prompt 131](prompts-log.md#prompt-131) · 19/12/2026 11:20:13 +0700 — AI xây dựng CMS ngữ pháp, 18 bài, 54 câu, phân quyền và kiểm thử ba vai trò trên Campus. 280/280 kiểm thử đạt. Nhóm rà học thuật và thử theo lớp.

- [Prompt 132](prompts-log.md#prompt-132) · 19/12/2026 11:38:46 +0700 — Tách commit trên feature/campus-cms-subtitles. Cài bộ đọc YouTube, sửa phát hiện công cụ, bổ sung nhập bản chép lời có mốc. Đã thử Cốc Cốc với video mẫu BBC tới bước xuất SRT, API nhập SRT/VTT và văn bản. Build máy chủ và 281 kiểm thử đạt.

- [Prompt 133](prompts-log.md#prompt-133) · 19/12/2026 11:38:46 +0700 — Tạo docs/master-prompt-final.md từ danh mục 34 trang và hai trang gốc, quy định nhiệm vụ, minh chứng và tiêu chí nghiệm thu. Đây là prompt, chưa phải báo cáo nghiệm thu.

- [Prompt 134](prompts-log.md#prompt-134) · 20/12/2026 12:58:54 +0700 — Đã nhận xét và merge PR #3 vào dev tại 5036efb. Chạy kiểm thử gốc và khảo sát trang. Nhóm cần thử thiết bị thật.

- [Prompt 135](prompts-log.md#prompt-135) · 20/12/2026 12:58:54 +0700 — Sửa ghi chú, tiến độ và điều hướng. Đạt 283 kiểm thử, khảo sát 58 lượt trên Cốc Cốc. Xem docs/final/report.md. Nhóm cần thử thiết bị thật.

- [Prompt 136](prompts-log.md#prompt-136) · 20/12/2026 13:05:32 +0700 — Thử Whisper, dịch và khôi phục khi mất mạng trên macOS, cập nhật prompt nghiệm thu. Nhóm thử máy khác.

## Rà soát Campus · Mốc 3–4 · PR #5

- [Prompt 137](prompts-log.md#prompt-137) · 20/12/2026 21:36:15 +0700 · Đối chiếu dev 933ba9b, mã Recovery, bản Campus trên máy, đề BTL-07 đã lưu và docs/master-prompt-final.md. Tách thay đổi theo tính năng, thử trên SQLite tạm và mở [PR #5](https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/pull/5). Nhóm cần kiểm chứng — Đọc diff và phân biệt thay đổi do AI thực hiện với phần tự làm của sinh viên.

- [Prompt 137a](prompts-log.md#prompt-137a) · 20/12/2026 21:36:15 +0700 · Thử lại gói lưu cũ, giữ câu vừa sửa, kiểm tra hạn, phiên bản và biên nhận trong backend/exams.js, views/exams.js, exams.test.mjs và exam-session.cjs. Nhóm cần kiểm chứng — Thử mạng di động thật và chính sách thi trước khi sử dụng ngoài luyện tập.

- [Prompt 137b](prompts-log.md#prompt-137b) · 20/12/2026 21:36:15 +0700 · Sửa coursework.js, recordings.js và các màn lớp học. Thử hai lớp, chuyển lớp, giờ Việt Nam và đồng hồ trình duyệt chạy nhanh bảy ngày. Nhóm cần kiểm chứng — Thử lớp thật và xác nhận quy tắc cho tài khoản chưa xếp lớp.

- [Prompt 137c](prompts-log.md#prompt-137c) · 20/12/2026 21:36:15 +0700 · Rà studio.js, video-studio.js và video-vietnamese.js. Thử Whisper, video im lặng, SRT, VTT, lưu lại khi mất biên nhận, dịch chậm và sửa tay. Nhóm cần kiểm chứng — Nghe lại giọng khác, duyệt nghĩa dịch và kiểm tra máy Windows.

- [Prompt 137d](prompts-log.md#prompt-137d) · 20/12/2026 21:36:15 +0700 · Thử đường dẫn coach với dữ liệu tổng hợp. Mô hình trả về thay walk bằng walks và có giải thích. Không áp dụng vào bài sinh viên. Nhóm cần kiểm chứng — Giảng viên kiểm tra gợi ý trước khi dùng trong học liệu.

- [Prompt 137e](prompts-log.md#prompt-137e) · 20/12/2026 21:36:15 +0700 · Thử studio-ai với hai câu mẫu. Mô hình trả hai nghĩa, một câu hỏi và bốn lựa chọn. Không gửi tệp hay bài nộp thật, không lưu kết quả vào thư viện. Nhóm cần kiểm chứng — Duyệt cách dịch và phương án gây nhiễu.

- [Prompt 138](prompts-log.md#prompt-138) · 20/12/2026 21:36:15 +0700 · Tiếp tục sửa và review PR #5. Bản sạch cb9588d đạt 289 kiểm thử Node, 58 lượt mở trang với 6 phiên Cốc Cốc và kiểm thử CMS. Kiểm tra cú pháp 324 tệp. Lập [biên bản](final/report.md), ma trận quyền, bảng lỗi và gói ảnh. Đã sao lưu, thử phục hồi riêng và chạy lại máy chủ 5207. Tại thời điểm ghi, PR chờ bước xác nhận merge trên GitHub. Nhóm cần kiểm chứng — Kiểm tra trạng thái PR trên GitHub, nội dung, thiết bị thật, Figma, video OBS và LMS. Chưa xác nhận sinh viên tự sửa hoặc phê duyệt.

- [Prompt 139](prompts-log.md#prompt-139) · 26/12/2026 23:41:46 +0700 · Claude sửa nền tối khu Tự học, lệnh dựng demo trên Windows, bật hộp thư thử, thêm lớp mẫu cho giảng viên và bổ sung tài liệu README dẫn tới. 289/290 kiểm thử đạt, 1 bỏ qua. Mã do AI viết theo yêu cầu của PHAM XUAN PHU; cần sinh viên đọc hiểu, tự sửa thêm và thành viên khác review.

- [Prompt 140](prompts-log.md#prompt-140) · 26/12/2026 23:55:05 +0700 · Claude sửa kích thước mũi tên ở trang Ngữ pháp, ghi chú thích trong CSS và giải thích từng commit trong mô tả PR #6. Nhóm cần đọc hiểu và tự trình bày lại.

### Rà soát 28/12/2026

- [Prompt 144](prompts-log.md#prompt-144) · AI đối chiếu thông báo khóa sớm với LMS và kiểm tra trang demo.
- [Prompt 145](prompts-log.md#prompt-145) · AI viết kiểm thử Mock API và tổng hợp tiến độ. 289/290 đạt, hosted bị chặn mở cổng. Nhóm cần chạy lại, kiểm tra thiết bị và cung cấp OBS. Chưa xác nhận sinh viên tự sửa.

### Kiểm chứng và bài học kỹ thuật · 28/12

[Prompt 147](prompts-log.md#prompt-147) · Codex tích hợp mã Campus của nhóm, bổ sung biểu đồ điểm tuần, hướng dẫn quên mật khẩu, chuyển đăng nhập tắt quản trị sang chế độ chủ động bật, thêm kiểm thử và khôi phục tài liệu. Không quy tác giả mã có sẵn cho cá nhân. Nhóm chưa xác nhận phần tự sửa hoặc điều từng bạn đã học.

Ca kiểm tra trong tests/weekly-quiz.test.mjs dùng hai lượt 7 và 10 được 8,5. Một tuần không làm bài phải giữ null, khác điểm 0. Mốc 17:00 UTC chuyển ngày tại Việt Nam. Để tự kiểm chứng, đổi một điểm, dự đoán kết quả, chạy thử rồi giải thích vì sao phải nhóm theo ngày địa phương. Xem kết quả và giới hạn tại [báo cáo](final/milestones-3-4.md).

[Prompt 148](prompts-log.md#prompt-148) · Codex · Thêm trang chọn vai, sửa lỗi Back, kiểm thử Node, Chrome và Docker. Nhóm cần kiểm tra thực tế.

[Prompt 149](prompts-log.md#prompt-149) · Codex · Xuất bản GitHub Pages và chọn Render Free. Nhóm cần kiểm tra thực tế.

[Prompt 150](prompts-log.md#prompt-150) · Codex · Dùng kho công khai, không kết nối tài khoản GitHub riêng. Nhóm cần kiểm tra thực tế.

[Prompt 151](prompts-log.md#prompt-151) · Codex · Dùng Generate cho biến môi trường, không lưu mật khẩu trong mã hoặc báo cáo. Nhóm cần kiểm tra thực tế.

[Prompt 152](prompts-log.md#prompt-152) · Codex · Kiểm tra CI, merge PR 9 và 10, khởi chạy Render Singapore từ 8db9542. Nhóm cần kiểm tra thực tế.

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

- [Prompt 161](prompts-log.md#prompt-161) · 30/12/2026 09:53:53 +0700 · AI rà soát giao diện 41 trang, thống nhất màu và bớt bước ở các màn học. Phú cần tự thử trên điện thoại và giải thích mã.

- [Prompt 155](prompts-log.md#prompt-155) · 28/12/2026 20:31:58 +0700 · Claude kiểm tra T01–T05 theo hướng dẫn SV2, sửa tìm kiếm không dấu, liên kết Xem bài nộp và trạng thái trống ở commit fab99c3. Phú cần tự lặp lại, giải thích mã và quay OBS.

- [Prompt 156](prompts-log.md#prompt-156) · 28/12/2026 20:59:03 +0700 · Claude sửa thông báo lỗi tràn ngang ở 390 px (commit 13c6796), thêm kiểm thử và đặt lịch rà soát 8 tiếng. Phú cần tự lặp lại và giải thích.

- [Prompt 157](prompts-log.md#prompt-157) · 29/12/2026 23:11:03 +0700 · Claude sửa 4 lỗi ở màn giảng viên (nộp muộn, thẻ và bài giao dùng bộ từ đã lưu trữ, sinh viên bị khóa), thêm kiểm thử. Phú cần tự lặp lại và giải thích.

- [Prompt 158](prompts-log.md#prompt-158) · 30/12/2026 09:11:53 +0700 · Claude bỏ dòng đồng tác giả Claude ở 6 commit chưa gộp theo yêu cầu của Phú; mã không đổi. Việc dùng AI vẫn được khai báo trong báo cáo này.

- [Prompt 159](prompts-log.md#prompt-159) · 30/12/2026 09:20:01 +0700 · Rà soát định kỳ: Claude sửa nhãn nộp muộn ở Tổng quan sinh viên và lỗi đổi chủ đề khi sửa bộ từ, video; thêm kiểm thử. Phú cần tự lặp lại và giải thích.

- [Prompt 160](prompts-log.md#prompt-160) · 30/12/2026 09:52:04 +0700 · Claude rà soát backend trước khi đưa lên máy chủ: giảm dung lượng tải, sửa giới hạn đăng nhập, tải video, dữ liệu sai dạng và nhật ký lỗi; thêm 7 kiểm thử. Phú cần tự lặp lại và giải thích.

- [166](prompts-log.md#prompt-166) · 30/12/2026 14:08 +0700 · Codex triển khai df4b762, thử giao, lưu nháp, nộp, chấm và xem lại điểm trên Render bằng tài khoản mẫu. SV1 chạy lại kiểm thử PR #28.
- [167](prompts-log.md#prompt-167) · 30/12/2026 14:08 +0700 · Codex kiểm tra cấu hình AI và quyền nghe bài nói bằng WAV cục bộ. Nhóm cần xác nhận micro và loa thật. Chưa có AI chấm trực tiếp giọng nói.

- [168](prompts-log.md#prompt-168) · 30/12/2026 14:23 +0700 · Codex nối cấu hình Admin và chế độ thủ công khi AI ngừng hoạt động. Nhóm kiểm tra quyền và quy trình bật tắt.
- [169](prompts-log.md#prompt-169) · 30/12/2026 14:23 +0700 · Codex tích hợp ba nhà cung cấp và nhận dạng tiếng Anh có xác nhận. Kiểm thử mô phỏng, nhóm cần tự xác nhận khóa và micro thật.

- [170](prompts-log.md#prompt-170) · 30/12/2026 21:13 +0700 · Claude rà soát và sửa lỗi ở màn sinh viên, giảng viên, quản trị và máy chủ, mỗi lỗi một commit kèm kiểm thử. Nhóm cần tự đọc và thử lại trước khi gộp.

- [171](prompts-log.md#prompt-171) · 30/12/2026 22:26 +0700 · Claude rà soát và sửa lỗi ở duyệt hồ sơ, quản trị, biên tập và soạn quiz, mỗi lỗi một commit kèm kiểm thử. Nhóm cần tự đọc và thử lại trước khi gộp.

- [172](prompts-log.md#prompt-172) · 30/12/2026 23:04 +0700 · Claude rà soát và sửa lỗi khu tự học, mỗi lỗi một commit kèm kịch bản trình duyệt. Nhóm cần tự đọc và thử với micro thật trước khi gộp.

- [173](prompts-log.md#prompt-173) · 31/12/2026 02:12 +0700 · Claude rà soát sáu công cụ quản trị và sửa 18 lỗi, mỗi lỗi một commit kèm kịch bản trình duyệt. Nhóm cần tự đọc và thử lại trước khi gộp.

- [174](prompts-log.md#prompt-174) · 31/12/2026 07:13 +0700 · Claude rà soát qua đêm 44 đợt, 159 commit sửa lỗi và kiểm thử, `npm test` đạt 340/340. Nhóm cần tự đọc và thử lại trước khi gộp.

- [175](prompts-log.md#prompt-175) · 01/01/2027 23:27 +0700 · Claude sửa lỗi khu tự học, 30 commit kèm kịch bản bàn phím, `npm test` đạt 341/341. Nhóm cần tự đọc và thử lại trước khi gộp.

- [173-SV3](prompts-log.md#prompt-173-sv3) · 31/12/2026 00:50 +0700 · Claude tái hiện và sửa lỗi ở màn Người dùng và Cấu hình, mỗi lỗi một commit kèm kiểm thử. SV3 cần tự thử lại và giải thích trước khi gộp.

- [174-SV3](prompts-log.md#prompt-174-sv3) · 31/12/2026 01:05 +0700 · Claude cải tiến thêm ba màn quản trị, mỗi việc một commit, mở rộng kiểm thử trình duyệt. SV3 cần tự thử lại và giải thích trước khi gộp.

- [175-SV3](prompts-log.md#prompt-175-sv3) · 31/12/2026 01:55 +0700 · Claude tách quy tắc quản trị khỏi giao diện, sửa lỗi tiêu điểm và số liệu, thêm kiểm thử trên máy chủ thật. SV3 cần tự thử lại và giải thích trước khi gộp.
