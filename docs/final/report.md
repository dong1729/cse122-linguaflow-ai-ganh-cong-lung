# LinguaFlow Campus · Nghiệm thu nội bộ ngày 20/12/2026

**Kết luận** — Đạt phạm vi thử nội bộ trên macOS và Cốc Cốc. Chưa đủ điều kiện công bố bản nghiệm thu cuối kỳ. Chưa ghi nhận P0 hoặc P1 còn tái hiện trong các luồng đã thử sau sửa. Phần việc còn lại liên quan đến thiết bị, chính sách lớp, nội dung và minh chứng của sinh viên.

Nền [dev 933ba9b](https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/commit/933ba9b83a08549203854bbccdaa9000594f6fad). Mã thực thi thử lại từ [cb9588d](https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/commit/cb9588dae51d51bc15cb5e4df0f27928c1c49803) trên [PR #5 vào dev](https://github.com/dong1729/cse122-linguaflow-ai-ganh-cong-lung/pull/5). Các tài liệu và nhật ký được cập nhật sau bước kiểm tra mã.

- [Kiểm kê từng trang](page-audit.md) · [Ma trận quyền](access-matrix.md) · [Lỗi, tác động và nhiệm vụ](tasks.md) · [Video, dịch và mất mạng](media-recovery.md)
- Đối chiếu bản HTML đề BTL-07 lưu trên máy với [16 màn cốt lõi](../screen-list.md). Có 3 màn khách, 5 sinh viên, 5 giảng viên và 3 quản trị. Kho nguồn giữ cả HTML, CSS responsive, Mock API và dữ liệu mẫu. Campus CMS, SQLite, luyện đề, Video Studio và AI là phần mở rộng. Trang register chuyển tới kiểm tra đầu vào theo luồng hiện tại. Việc cấp quyền giảng viên thuộc admin.
- [Biên bản Mốc 2](../milestone-2-submission.md) phản ánh thời điểm báo cáo trước. Chưa đối chiếu lại toàn bộ thông tin nộp trên LMS trong vòng này. [Figma desktop](https://www.figma.com/design/k4KVjsjVuRT9DmhxkHLfgc?node-id=6-2) được ghi trong hồ sơ cũ, chưa xác nhận bản mobile, prototype hoặc quyền xem hiện tại.

## Kết quả chạy

|Nội dung|Kết quả quan sát|
|---|---|
|Trước sửa|283 kiểm thử Node đạt. Bộ đo ban đầu chưa kiểm tra thông báo lỗi bị bắt bên trong trang. Ảnh nhiều tab cho thấy lỗi đồng bộ kho mẫu và có ảnh còn đang tải.|
|Bản sạch|Giải nén git archive cb9588d vào thư mục mới. npm test đạt 289/289, không bỏ qua. Có kiểm tra khởi động lại, sao lưu và phục hồi trên bản sao. Không thay schema trong PR này.|
|Build và kiểm tra tĩnh|node scripts/build-server.mjs với đích mới đạt. node --check đạt cho 324 tệp js, mjs, cjs. TypeScript --checkJs đạt cho phần khai báo, seed, dịch vụ và giao diện ngữ pháp cùng backend/grammar-cms.js. Chưa kiểm tra kiểu toàn dự án.|
|Cốc Cốc trên bản sạch|tests/browser/acceptance.cjs và grammar-cms.cjs đạt. Mở đủ 36/36 tệp HTML, 18 hash và 4 biến thể vai trò. 58/58 lượt trả 200, không tràn ngang toàn trang trên 1 px, không có lỗi JavaScript được bộ thử phát hiện. Hai chuyển hướng dự kiến và một trang trưng bày mẫu lỗi.|
|Hiển thị|Bốn độ rộng 360, 390, 768, 1440 px, Tab, Escape, giảm chuyển động và giao diện tối ở 720 × 450. 720 CSS px mô phỏng vùng hiển thị của khung 1440 khi phóng to 200%. Chưa thử nút zoom thực, mọi modal, độ tương phản toàn bộ hoặc bàn phím điện thoại.|
|Vai trò|Sáu phiên riêng biệt gồm khách, admin, hai giảng viên và hai sinh viên. Hai lớp giả lập kiểm tra riêng trong coursework-permissions. Cốc Cốc thử tạo, khóa, mở lại, từ chối sai vai trò, đăng nhập lại sau lỗi mạng và vô hiệu hóa tab cũ.|
|Giao, nộp và chấm|Lưu nháp, tải lại, nộp, giảng viên đúng chủ chấm 8 rồi 8,5 trên bài giả lập, sinh viên nhận lý do, dashboard khớp. Không thể chấm chéo lớp hoặc nộp tiếp khi đã chấm. Bài cũ sau chuyển lớp ở chế độ xem lại.|
|Ngữ pháp và học liệu|6 nhóm, 18 bài, 54 câu mẫu CMS. Đã thử chấm theo đáp án seed, ghi chú riêng, tạo thẻ, chỉnh sửa, xem trước, công bố và nhập xuất JSON. Đã thử cả trang classic và sổ lỗi. Từ điển tra library, thẻ lật bằng Enter, một bản ghi ôn sau tải lại. Quiz giải thích ngay và lưu một kết quả.|
|Nghe và nói|Năm chế độ nghe gồm chép câu, chọn đáp án, sắp xếp, điền từ và chép đoạn. Dữ liệu thử khớp cả năm bản ghi, chặn dùng một vị trí hai lần. IPA thử 44 âm, phục hồi buổi học, micro mô phỏng và quyền thu âm bị từ chối.|
|Phụ đề và thi thử|Whisper và dịch thật với MP4 mẫu, phụ đề nhúng, YouTube mẫu, SRT, VTT, thiếu công cụ, mất mạng, thử lại và tải lại. Kiểm tra thời hạn và biên nhận riêng. Không dùng điểm luyện để thay cho thi chính thức.|

### Chạy lại

Cần Playwright cài ngoài để chạy các phép thử giao diện. Đặt BROWSER_PATH và LF_BROWSER tới tệp thực thi của Cốc Cốc. Với hai kịch bản dùng mô hình, đặt LF_VIDEO_TOOLS tới thư mục tuyệt đối đã cài Whisper và bộ dịch. Bộ thử dùng SQLite tạm, không cần mật khẩu của nhóm.

```sh
npm test
node tests/browser/acceptance.cjs review
node tests/browser/grammar-cms.cjs
node tests/browser/update03/h.cjs review account-session staff node
node tests/browser/update03/h.cjs review classroom staff release node
node tests/browser/update03/h.cjs review exam-session node
node tests/browser/update03/h.cjs review listening-campus node
node tests/browser/update03/h.cjs review study-campus node
node tests/browser/update03/h.cjs review media-fallback node
node tests/browser/update03/h.cjs review offline node
node tests/browser/update03/h.cjs review subtitle-retry node
```

Các kịch bản bổ sung đã chạy trong vòng sửa gồm access staff, operations staff, grammar staff, reader staff, entry staff approval, signin, video, clips, ipa voice, course, lab, discover, tours staff và store staff. Thử thêm account-session với prefix, classroom và access với release. Các phép thử trên nhánh được chạy theo từng thay đổi. Phép đo toàn trang, CMS, build và bộ Node được lặp trên bản sạch.

## Demo ba vai trò trong 5–10 phút

1. Chạy `npm run team` và mở [trang chủ](http://127.0.0.1:5207/) bằng ba hồ sơ trình duyệt riêng. Mật khẩu chỉ ở `local-data/team/team-password.txt` trên máy chủ. Không chiếu nội dung tệp khi quay màn hình.
2. Admin dùng admin@linguaflow.test để tạo một sinh viên thử, khóa rồi mở lại và kiểm tra nhật ký. Khi chạy lớp có mã cần cấp quyền lớp cho giảng viên.
3. Giảng viên dùng teacher@linguaflow.test để nhân bản một nhóm ngữ pháp, xuất bản và giao một bài viết cho sinh viên demo. Kiểm tra thời hạn theo giờ Việt Nam.
4. Sinh viên dùng student@linguaflow.test để ghi chú, lật thẻ, làm một bài nghe, lưu nháp bài viết, tải lại và nộp. Kiểm tra biên nhận. Giảng viên chấm, sinh viên tải lại xem phản hồi.
5. Sinh viên mở Video, chọn MP4 mẫu hoặc nhập VTT, sửa một câu dịch, xuất SRT rồi lưu. Nếu thiếu mô hình, dùng nhập thủ công theo [hướng dẫn](../../DOC-TRUOC.txt).

## Việc cần nhóm trực tiếp làm

1. **SV1** thử thiết bị thật, Wi-Fi yếu, bàn phím, zoom, giọng đọc và micro. Xác nhận mất mạng không báo nộp thành công trước khi có biên nhận.
2. **SV2** cùng giảng viên duyệt ví dụ, đáp án, nghĩa Việt, mức độ và đề mô phỏng. Các bài mẫu CMS có mức A2 đến C1. Chưa có căn cứ xác nhận phủ đủ A1 cho CMS hoặc xem đề mô phỏng theo trường là đề chính thức. Duyệt tài khoản chưa xếp lớp và quyền kho nguồn chung.
3. **SV3 và cả nhóm** chạy ZIP trên Windows hoặc máy thứ hai, kiểm tra Docker nếu dùng, hoàn tất Figma mobile, prototype và quyền xem. Mỗi thành viên tự quay OBS, giải thích, sửa và commit phần thật của mình. Đối chiếu LMS trước khi nộp.

Máy chủ demo chạy trên loopback. Bản Git và ZIP không có mô hình, mật khẩu hay cơ sở dữ liệu riêng. Các máy tự chạy có dữ liệu tách biệt. Muốn cùng thấy bài giao phải dùng chung một máy chủ được cấu hình phù hợp. Không thay đổi main hay xuất bản máy chủ trong vòng này.
