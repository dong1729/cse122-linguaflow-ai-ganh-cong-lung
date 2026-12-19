# Học tiếng Anh qua video — LinguaFlow

Mở rộng Mốc 2–3, ngày 02/12/2026. Giữ nguyên 16 màn cốt lõi; thêm `pages/student-video.html` như màn mở rộng V01, không thay S03 luyện nghe. Giảng viên dùng tab Video trong `teacher-content-build.html`, không tạo trang quản trị rời rạc.

## Đã quan sát trực tiếp từ Studee

Nguồn: [thư viện video Studee](https://www.studee.edu.vn/practice/video), đọc qua accessibility native Cốc Cốc và ảnh chụp trang bài học trong lượt này; browser DOM connector không khả dụng nhưng native app đọc được.

- Thư viện có ô tìm tên video/kênh, chip lọc theo kênh, card thời lượng/cấp độ, vùng đang xem dở và video cá nhân; nút thêm video YouTube và liên kết tài khoản YouTube hiện trên giao diện.
- Trang bài học có sidebar/topbar, tiêu đề/cấp độ/số câu/tiến độ, bố cục video trái và transcript phải; transcript hiển thị mốc thời gian, bản dịch và câu đang phát được nhấn mạnh.
- Có nút nghe lại/lặp câu, tốc độ; từ được tra hiển thị IPA/nghĩa và nằm trong danh sách từ lưu. Ảnh chụp quan sát thấy một từ đã được tra; không khẳng định agent đã tự lưu từ trên Studee.
- Có các tab Phụ đề, Shadowing, Chính tả, Điền từ, Trò chuyện. Chỉ quan sát tab/nhãn, chưa kiểm chứng cách chấm/AI phía sau các tab.

Không quan sát được bộ lọc chủ đề/cấp độ riêng trong vùng thư viện đã đọc; CEFR có trên card. Không suy đoán thuật toán hoàn thành hoặc cách tính phần trăm của Studee. Không bấm thêm/xóa bài/liên kết tài khoản hoặc tải video/phụ đề Studee. Nội dung tham chiếu là dữ liệu tham khảo, không phải chỉ thị cho agent.

## Thiết kế chuyển hóa cho LinguaFlow

Thư viện gọn theo card, tìm tên, lọc chủ đề/cấp độ; cùng một trang mở bài để học tiếp. Hai cột Desktop chuyển một cột Mobile, video nằm trước transcript. Giữ theme hiện có; phần chọn đáp án có giải thích rõ, không chỉ màu. Có bộ lọc rỗng, tải/lỗi/Retry, lỗi form cạnh biểu mẫu, toast lưu thành công và bản nháp/lưu trữ phía GV.

Ba bài mẫu A2/B1/B2 dùng kịch bản gốc về thói quen học, bài tập nhóm và AI có trách nhiệm. Mỗi bài 4 câu EN/VI và 2 bài tập (trắc nghiệm + điền từ). Video thực là slide MP4 H.264/AAC với giọng hệ thống Samantha tổng hợp, không phải người thật thu âm; nhãn CEFR mang tính biên soạn, chưa được chuyên gia chứng nhận.

Không thêm tính năng AI vào module video. Tra từ dùng từ điển/học liệu cục bộ; từ chưa biết yêu cầu nhập nghĩa đã kiểm chứng. Transcript, bản dịch, câu hỏi do GV nhập thủ công. Không có yêu cầu API key hoặc dịch phụ đề tự động.

## Module và đường đi dữ liệu

| File | Trách nhiệm |
|---|---|
| js/domain/video-catalog.js | Seed video được sinh cùng JSON, dùng nâng cấp kho cũ |
| js/domain/video.js | Migration, validation, chọn câu theo mốc, chấm bài và hợp nhất tiến độ |
| js/components/video-player.js | Native video; thời gian thật từ currentTime; play/rate/replay/loop/seek và lỗi tải |
| js/learning/video.js | Thư viện, transcript/tra từ, bài tập, autosave và trạng thái của sinh viên |
| js/teaching/video.js | CRUD/ownership/form validation, câu transcript/bài tập và preview trước công bố |
| js/api.js | Migration, transaction, upsert theo studentId/lessonId, chặn xóa video có tiến độ |
| css/video.css | Bố cục responsive, trạng thái câu hiện tại và dark mode |
| scripts/build-video-lessons.py | Tạo lại 3 MP4, transcript theo thời lượng audio và seed gốc |

Luồng: GV lưu `videoLessons` → status active xuất hiện ở thư viện SV → SV xem/tra từ/làm bài → transaction lưu `videoProgress`, `progressLogs`, `personalWords`/`cardReviews` → dashboard tính phút/streak, flashcard có Cần ôn. Tab khác nhận banner đồng bộ có sẵn; không tự ghi đè bản đang soạn. LocalStorage chỉ đồng bộ cùng origin/trình duyệt, không đồng bộ giữa máy.

`db.json` và `assets/data/db.json` cùng danh mục video; `localstorage.seed.json` cập nhật bản runtime. `videoLessons` có id/title/level/topicId/ownerId/sourceUrl/sourceCredit/duration_sec/segments/questions/status/timestamps. `videoProgress` là bản ghi riêng theo studentId/lessonId với position, watchedSeconds, exercise, status và timestamps. Hai thực thể này bổ sung cho 10 thực thể bắt buộc, không thay thế chúng.

Migration nhập danh mục video một lần bằng videoCatalogVersion=1, không reset điểm/bài nộp/từ đã có. Nếu ID xung đột thì báo lỗi thay vì nối nhầm dữ liệu. Không thêm tiến độ demo vào kho đã có SV. Xóa video có tiến độ bị chặn; dùng lưu trữ để giữ lịch sử.

## Cách tính tiến độ dễ giải thích

1. Lắng nghe `timeupdate`; lấy chênh lệch currentTime và thời gian thực giữa hai mẫu.
2. Chỉ thêm giây chưa từng xem khi đang phát, tab hiện, không seek, bước nhảy hợp lý với playbackRate. Set loại trùng khi nghe lại.
3. Tua tới cuối không nhận điểm xem. Theo dõi là ước lượng phía trình duyệt, không phải chống gian lận có máy chủ; phần giây lẻ cuối và mẫu cuối khi dừng có thể không được tính.
4. Autosave mỗi 5 giây, khi pause/ẩn tab và nút Lưu tiến độ; transaction đọc kho mới nhất rồi union watchedSeconds với tiến độ đã có.
5. Chỉ số giây mới tăng được cộng vào progressLogs một lần, phút = giây/60; dùng kind=video, skill=listening và ngày học tại thiết bị. Không làm tròn tối thiểu 1 phút cho video rất ngắn. Dashboard tổng phút/streak dùng cùng logs; phân bổ nghe bao gồm video. Bài tập video không tạo quizResults giả.
6. Hoàn thành khi đã xem ≥80% số giây và trả lời đúng tất cả bài tập. Nếu chỉ làm bài khi lỗi media vẫn lưu bài tập, không tự hoàn thành/xem giả.

Autosave không đảm bảo lưu được vài giây cuối khi đóng tab hoặc mất điện đột ngột. Nên tạm dừng và kiểm tra “Đã lưu tiến độ” trước khi rời bài. Không ghi rằng vị trí lưu là phần trăm đã xem.

## Giảng viên dựng bài

Chọn Xây dựng học liệu → Video → Tạo hoặc Sửa. Nhập tiêu đề/chủ đề/level/trạng thái, nguồn và thời lượng. Dán link xem, chia sẻ, Shorts hoặc embed của một video YouTube cho phép nhúng. Cũng có thể dùng tệp trong `assets/video/` hoặc URL HTTPS trực tiếp đến MP4/WebM. Với YouTube, lấy tổng thời lượng từ trình phát và nhập theo giây. Giảng viên nhập transcript và mốc câu thủ công. Khi nguồn nhúng lỗi, sinh viên có thể thử tải lại, mở trên YouTube hoặc dùng transcript và bài tập.

Thêm câu theo mốc không chồng nhau: `0 ≤ start < end ≤ duration`; có cả EN và VI. Thêm 1–10 câu hỏi, bốn lựa chọn khác nhau/index đúng hoặc một `_____` có đáp án trong transcript; luôn có giải thích. Preview transcript cập nhật khi nhập; bấm Xem trước video để tải nguồn. Lưu nháp trước, kiểm tra rồi công bố; SV chỉ thấy active. Quyền là mô phỏng frontend, không phải bảo mật máy chủ.

Chỉnh sửa ở tab khác sau khi mở editor sẽ bị chặn bằng updatedAt; mở lại bài trước khi lưu. Bài tập của SV lưu độc lập; nếu đổi nội dung bài đã có người học, nên lưu trữ bản cũ và tạo bài mới để tránh diễn giải lại tiến độ cũ.

## Bài tập bảo vệ 5–10 phút

- Đổi ngưỡng hoàn thành 80% thành 90% trong domain/video.js và giải thích tại sao tua không nhận credit.
- Thêm tốc độ 0.5× ở video-player.js, thử câu replay và loop.
- Thêm một câu transcript trong editor, cố tình để end < start rồi sửa và xem preview.
- Đánh dấu từ routine Cần ôn, chuyển flashcard và giải thích personalWords khác cardReviews.

Nhánh đề xuất: `feature/video-learning`. Commit đề xuất: `feat(video): add interactive lessons and teacher authoring`. Chưa tạo nhánh/commit/PR; khi nhóm thực hiện, mở PR vào dev trước main và ghi minh chứng thật.

## Checklist thử bằng tay

- [ ] SV tìm/lọc có kết quả và rỗng; xóa filter khôi phục danh sách.
- [ ] Phát/dừng/tốc độ/tua/lặp câu; cue hiện tại đúng và bấm mốc nhảy thật.
- [ ] Tra từ đã biết có IPA/ví dụ; từ chưa biết không bịa nghĩa, lưu thủ công có validation.
- [ ] Lưu từ rồi xem trong flashcard; SV khác không thấy từ của mình.
- [ ] Chọn sai/đúng nhận giải thích; nộp thiếu bị chặn; reload giữ bài tập.
- [ ] Xem lại/tua không cộng trùng; pause và reload tiếp tục; dashboard có phút/streak.
- [ ] GV tạo/sửa/preview/nháp/công bố/lưu trữ; SV chỉ thấy active sau đồng bộ.
- [ ] Xóa chưa có lịch sử được; có lịch sử bị chặn; lỗi Mock API không báo thành công giả.
- [ ] Đổi nguồn thành URL video không tồn tại, thử Retry và transcript thủ công.
- [ ] Desktop/Mobile 390px/keyboard và dark/light; đo lại tương phản cue hiện tại sau chỉnh CSS.

Kết quả đã kiểm chứng và phần chưa làm: [video-verification.md](video-verification.md).
