# LinguaFlow 03 · Hợp đồng thử nghiệm

Mọi đường dẫn dưới đây thuộc /api/. HTTP GET dùng để đọc. Ghi dưới dạng JSON với cùng nguồn. Máy chủ trả 400 cho dữ liệu sai, 403 cho quyền thiếu, 404 cho đối tượng ngoài phạm vi, 409 cho xung đột và 429 khi vượt hạn mức. Đăng nhập tiếp tục dùng phiên lf_session. Phiên khách lf_visit liên kết bài thi với hồ sơ. Mã LF riêng lẻ không cho quyền xem chi tiết.

| Đường dẫn | Vai trò và đầu vào | Đầu ra hoặc hiệu ứng chính |
|---|---|---|
| me/capabilities, trial/usage | GET theo phiên. POST trial/usage gồm group và unit | Hạn mức, số bài đã dùng, chế độ và lý do khóa. Mẫu trùng không trừ thêm lượt. |
| placement/attempts | POST đối tượng rỗng để mở, GET để tiếp tục | Mã lượt, bước, tổng và câu hiện tại. Không trả đáp án. |
| placement/attempts/{id} | PATCH gồm question và choice. Chỉ câu nghe mới nhận null | Tự lưu và trả câu kế tiếp. Đổi phiên hoặc câu cũ bị từ chối. |
| placement/attempts/{id}/submit | POST đối tượng rỗng | Trả kết quả, bằng chứng, gợi ý và kế hoạch. Nộp lại trả kết quả ban đầu. |
| placement/audio | GET cho câu hiện tại hoặc test=1 | Âm thanh WAV khi có giọng máy chủ. |
| applications, applications/me | POST gồm attempt, name, dial, phone, email, thêm revision khi sửa. GET /me theo quyền phiên | Hồ sơ, tình trạng thư và yêu cầu bổ sung. Điểm từ máy chủ. |
| applications/verify, auth/activate | POST code từ phần fragment của liên kết. Khi kích hoạt cần thêm password | Kiểm tra mã một lần và chuyển trạng thái. GET trang không tiêu thụ mã. |
| auth/resend-activation | POST email hoặc id theo phiên | Phản hồi tối thiểu, giới hạn 60 giây, 5 thư/giờ theo địa chỉ. |
| reviews, reviews?id=… | GET bởi quản trị hoặc người được phân | Danh sách che liên hệ hoặc ngăn chi tiết được phân quyền. |
| reviews/{id}/decision | POST action, requestId và expectedRevision. Các hành động assign, changes, reject, approve, reopen | Cập nhật hồ sơ và nhật ký. Khi duyệt ghi thêm tài khoản, lớp và hàng đợi cùng giao dịch. |
| reviews/grant | Quản trị POST teacher, classId và remove tùy chọn | Cấp hoặc thu quyền duyệt theo lớp. |
| me/tours | Học viên GET hoặc PATCH page, state, step. Quyết định mang dữ liệu theo trường import | Bước theo tài khoản, phiên bản và dữ liệu khách được chọn. |
| admin/features | Quản trị GET hoặc POST scope, module, mode, limit, message | Các mốc đếm và cấu hình lớp hoặc toàn hệ thống. |
| admin/packages/list | Quản trị GET | Lịch sử, phiên bản, người xuất bản, mã băm và gói. |
| admin/packages/{validate,preview,publish,rollback} | Quản trị POST pack. Hai lệnh cuối cần thêm checksum sau khi kiểm tra | Xác minh schema và nội dung, đổi danh mục hoặc hoàn tác. Ví tiếp tục dùng /rewards. |
| grammar/attempts | Học viên GET hoặc POST lesson, rev, type và nội dung phù hợp | Lưu từng lượt, bài vận dụng, sổ lỗi, lịch ôn. Loại view, answer, apply, review hoặc flag. |
| admin/admission-stats | GET chỉ quản trị. from và until dạng YYYY-MM-DD, stage 0–5, page từ 1 | Lọc theo ngày bắt đầu ở Việt Nam. Mỗi trang 12 lượt, trả về số lượng và mốc xa nhất. Không trả khóa phiên khách. |
| grammar/groups | GET quản trị hoặc giảng viên có quyền theo mã lớp | Tổng hợp theo bài và phiên bản. Mỗi câu cần 5 học viên trở lên, không trả tên, câu viết hay số lần sai cá nhân. |

## Cập nhật hợp nhất học thử

Với trial/usage, gửi nhóm grammar và unit 0 hoặc 1, có thể thêm action gồm lesson, rev, type và dữ liệu tương ứng. Máy chủ xử lý từng chuyển trạng thái và từ chối phiên bản cũ. Quyết định import yes/no ở me/tours gắn với phiên khách của hồ sơ đã kích hoạt. Lưu từ vào personalWords và bài vào grammar_attempts trong cùng giao dịch, giữ mục đã có. Các bài cũ chỉ có trên máy vẫn được giữ riêng. Không chuyển ví.

## Biên tập và giới hạn

- Mục tiêu hướng tới hành vi quan sát được, tham khảo [bộ mô tả CEFR](https://www.coe.int/en/web/common-european-framework-reference-languages/cefr-descriptors). Ngưỡng phân nhánh chỉ dành cho thử nghiệm, chưa chứng nhận mức CEFR.
- [Hướng dẫn IES](https://ies.ed.gov/ncee/wwc/PracticeGuide/1) gợi ý xen ví dụ và bài tự làm, luyện gợi nhớ. Lịch cụ thể trong ứng dụng là phương án thử từ đề bài. Độ khó cần giảng viên kiểm định.
- [British Council](https://learnenglish.britishcouncil.org/free-resources/grammar/b1-b2/present-perfect-simple-continuous) là cơ sở phân biệt kết quả và hoạt động. Câu hỏi, truyện, cảnh và lời giải trong dự án do AI soạn mới, cần duyệt học thuật trước khi dùng chính thức.
- [Hướng dẫn liên kết một lần của OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html) được tham khảo cho mã kích hoạt, lưu băm và hết hạn. Chưa có kiểm định bảo mật độc lập.
- Cảnh WebGL dựng bằng Three.js 0.187.0, giữ giấy phép MIT tại js/vendor/three/LICENSE. Chỉ tải sau khi mở bài có chuyển động.

## Điều hành và hướng dẫn Lumi · Đợt 161

- Quản trị viên dùng `GET /api/admin/tours?page=dashboard` để lấy `page`, `rev`, `draft` và `history`. `POST` cùng địa chỉ nhận `action` gồm `save`, `discard`, `publish` hoặc `restore` và `rev`. Khi lưu nháp, `content` gồm `trigger` (manual hoặc first) và `steps`. Mỗi bước có `target` là chỉ số vị trí đã duyệt, `title` tối đa 80 ký tự và `body` tối đa 320 ký tự. Mỗi vị trí xuất hiện đúng một lần. Chỉ phát hành từ nháp đã lưu. Khôi phục theo `version` ghi thêm phiên bản. Xung đột trả 409. Học viên nhận nội dung đã phát hành qua `/api/me/tours`.
- `GET /api/admin/features` trả thêm `windows`, `rev` và `now`. Khi ghi thay đổi theo lịch, gửi `scope` (mã lớp, * hoặc @students hoặc guest), `module`, `mode`, `limit`, `message`, `rev`, `timed: true`, `starts` và `ends`. Dùng mili giây Unix theo đồng hồ máy chủ, tính cả lúc bắt đầu và loại trừ lúc kết thúc. Mỗi cặp phạm vi và chức năng có một lịch tạm. Chọn `inherit` với `timed: true` để hủy lịch. Quy tắc thường trực được giữ lại. Khóa hoặc bảo trì toàn hệ thống được ưu tiên.

## Học qua video · Đợt 162–163

Cần đăng nhập học viên trên bản Node và được cấp quyền dùng video. Với kho thử riêng, `LF_VIDEO_TOOLS` có thể trỏ đến thư mục công cụ hiện có chứa `bin/python` và `ggml-base.en.bin`.

- `GET /api/studio/status` trả các cờ `subtitles`, `upload`, `embedded`, `youtube`, `whisper` cho công cụ đã cài. YouTube có thể giới hạn truy cập hoặc thiếu phụ đề công khai dù đã có bộ đọc.
- `POST /api/studio/captions` nhận `{ "url": "https://www.youtube.com/watch?v=f2FlKi3GNvQ" }`. Chỉ gửi mã video để đọc phụ đề tiếng Anh công khai. Kết quả gồm `rawCount`, `origin`, `duration` tính tới cuối phụ đề, `segments`, `questions`, `analysis` và mức `level` ước tính. Mã 422 khi nguồn không đọc được hoặc phụ đề không phù hợp, 503 khi thiếu bộ đọc. Có thể nhập SRT/VTT thủ công.
- `POST /api/studio/analyze` nhận `duration` tính bằng giây cùng `segments` hoặc chuỗi `subtitles`. Có thể thêm chuỗi SRT/VTT `vietnamese` để ghép từng dòng vào câu giao nhau nhiều nhất, tối thiểu 40% độ dài đoạn ngắn hơn. Kết quả trả thêm `alignment.matched` và `alignment.total` khi ghép. Giới hạn 1.000 dòng đầu vào, tối đa 500 câu sau chuẩn hóa và 2 giờ cho phụ đề. Đây là bước xem trước.
- `POST /api/studio/upload?mode=auto` nhận tệp MP4/WebM tối đa 100 MB, từ 1 giây tới 10 phút. Ưu tiên phụ đề nhúng rồi đến Whisper tiếng Anh cục bộ. Tệp chưa lưu được dọn định kỳ sau một giờ. Chỉ `POST /api/studio` mới lưu bài riêng cho người học. Ảnh bìa YouTube được tải trực tiếp từ `i.ytimg.com` theo mã video, không lưu bản sao ảnh trong kho bài học.
- Lỗi kết nối tạm thời được thử lại một lần, hết thời gian trả 504. Không tự thử lại khi nguồn từ chối hoặc thiếu phụ đề. Bản xem trước YouTube thành công được dùng lại trong bộ nhớ tối đa 5 phút theo tài khoản và mã video, tối đa 20 mục. Các lần gọi đồng thời cùng khóa dùng chung một yêu cầu. Không lưu vào cơ sở dữ liệu ở bước này.

## Phụ đề song ngữ · Đợt 164

Chạy `sh scripts/setup-vietnamese.sh` sau khi cài bộ video. Thư mục mặc định là `vi` bên trong `LF_VIDEO_TOOLS`. Có thể đặt `LF_VI_TOOLS` để tách riêng. Mô hình OPUS-MT do Jörg Tiedemann và Santhosh Thottingal phát triển, bản đóng gói Anh–Việt 1.9 từ [Argos](https://github.com/argosopentech/argospm-index) dùng [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Giữ tệp README.md kèm gói. Không đưa trọng số vào Git.

`POST /api/studio/vietnamese` cần phiên học viên có quyền dùng video. Nhận `lines` gồm 1–40 chuỗi tiếng Anh, tối đa 600 ký tự mỗi câu, tổng cộng 6.000 ký tự. Trả `translations` theo thứ tự. Bộ dịch đọc văn bản qua đầu vào của tiến trình con trên máy chủ, không gọi dịch vụ mạng bên ngoài. Trả 422 khi dữ liệu không hợp lệ, 503 khi bộ dịch chưa sẵn sàng. Bài đã lưu được bổ sung nghĩa khi đọc, không sửa dữ liệu cũ. Bài mới có thể sửa trước khi bấm lưu. Bản tĩnh dùng các bản dịch có sẵn.
