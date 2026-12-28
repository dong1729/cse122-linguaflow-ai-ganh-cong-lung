# Mở rộng chuyên sâu · Giảng viên & Sinh viên

## Kiến trúc module

Ứng dụng giữ 16 HTML đa trang hiện có. Cả 10 trang teacher/student tải thêm `css/extended.css`; main.js vẫn là điểm vào duy nhất. Không cần framework, bundler, khóa API hay dịch vụ trả phí.

```text
js/
  main.js                         # Điều hướng, phiên demo, cleanup, nhận storage event
  api.js                          # Migration + CRUD + transaction + khóa ghi cùng origin
  domain/                         # Hàm thuần, không thao tác DOM
    srs.js                        # Again/Hard/Good/Easy, lịch ôn và xếp hàng
    assessment.js                 # Dictation, quiz, từ khóa, lỗi mẫu, nộp muộn
    analytics.js                  # Tiến độ lớp/cá nhân, cảnh báo và gói 10 phút
    ai-mock.js                    # Từ điển và quy tắc AI mô phỏng, delay/lỗi giả lập
  components/
    ai-panel.js                   # State machine AI dùng chung
    player.js                     # Web Speech, tốc độ, tua, WAV dự phòng
    learning-views.js             # Flashcard face / gap input dùng chung Live Preview
    charts.js                     # Biểu đồ cột và hồ sơ kỹ năng
  learning/
    dashboard.js                  # Biểu đồ, streak, phân bổ kỹ năng, AI-3
    flashcards.js                 # SRS, phím tắt, US/UK, AI-1, từ cá nhân
    listening.js                  # Gap/Dictation, gợi ý, transcript tra từ
    quiz.js                       # Phản hồi từng lựa chọn, lưu lượt/câu sai
    submission.js                 # Nháp, từ khóa, kiểm tra nháp, audio mô phỏng
  teaching/
    dashboard.js                  # Tỷ lệ nộp, điểm trung bình, cảnh báo và lọc
    assignments.js                # 4 kỹ năng, từ khóa, hạn nộp, cho phép nộp muộn
    grading.js                    # Khung đọc, bản đọc nói, AI-2, điểm chính thức
    author-assist.js              # Soạn AI + Live Preview trong editor CRUD
  modules/
    student.js                    # Router đến learning/*
    teacher.js                    # Router + CRUD chủ đề/bộ từ/thẻ/bài nghe/quiz
css/extended.css                  # Bố cục học chuyên sâu, AI panel, trạng thái
assets/audio/                     # WAV tổng hợp từ vựng + âm mô phỏng không lời
tests/extended.test.mjs           # Các kiểm thử thuật toán và migration
```

Mỗi module giao diện nhận context `{api, user, db, refresh, cleanup}`. Cleanup hủy timer, bàn phím và giọng đọc khi đổi màn hình hoặc tải lại dữ liệu. Các hàm domain được import trực tiếp vào kiểm thử Node vì không phụ thuộc trình duyệt.

## Luồng đồng bộ hai chiều

```text
Giảng viên tạo học liệu → API.save → LocalStorage
                                  ↓
Sinh viên đọc kho mới → học / làm quiz / lưu nháp / nộp
                                  ↓
Giảng viên nhận bài → AI gợi ý → sửa/xác nhận → công bố
                                  ↓
Sinh viên nhận storage event → Tải dữ liệu mới → xem điểm / feedback
```

- Mỗi tab có SessionStorage riêng để chọn vai trò; dữ liệu học chung nằm ở khóa `linguaflow.db.v1` trong LocalStorage của cùng origin.
- Migration nâng `extensionVersion=2`, thêm bảng/giá trị mặc định; không xóa bài hoặc tài khoản cũ. Không cần bấm reset để dùng phần mở rộng.
- API đọc lại dữ liệu mới nhất ngay trước khi ghi. Trên trình duyệt hỗ trợ Web Locks, mọi transaction dùng chung khóa `linguaflow-write`. Trình duyệt không có Web Locks dùng đọc/ghi đồng bộ trong lượt event-loop, không bảo đảm chống tranh chấp tuyệt đối giữa nhiều tab.
- Transaction gom kết quả quiz + log hoặc đánh giá thẻ + log thành một lần lưu. Nếu callback hoặc LocalStorage lỗi, cả thay đổi không được áp dụng.
- `cardReviews`, `submissions`, `personalWords`, `drafts` có khóa tự nhiên để không tạo bản sao khi cùng một người cập nhật.
- `storage` event báo thay đổi từ tab khác. Ứng dụng cập nhật kho trong bộ nhớ và hiện nút “Tải dữ liệu mới”; không tự thay DOM làm mất bài đang soạn. Bấm nút này có chủ đích sẽ dựng lại màn hình, vì vậy nên lưu nháp trước.
- Khi công bố điểm, so sánh updatedAt của bài đã mở với bài hiện tại; nếu sinh viên vừa cập nhật, giảng viên phải mở lại bài. Sinh viên không thể ghi đè bài đã chấm từ một form cũ.
- Không đồng bộ giữa máy tính/trình duyệt khác hoặc khác cổng. Đây là frontend demo, không phải phân quyền backend.

## Dữ liệu mở rộng

| Thực thể | Trường mới | Vai trò |
|---|---|---|
| cardReviews | rating, intervalDays, ease, nextReviewAt, repetitions, lapses, contextNote | Lịch ôn theo studentId/cardId |
| assignments | keywords[], targetWords, allowLate, resourceType | Mục tiêu 4 kỹ năng và chính sách nộp |
| quizResults | wrongQuestions[], questionSnapshot[] | Giữ câu sai dù quiz gốc thay đổi |
| progressLogs | mode, correct, total | Chấm gap/dictation và phân tích nghe |
| submissions | audioMeta | Metadata ghi/tải audio mô phỏng |
| drafts | studentId, assignmentId, text, audioMeta | Nháp riêng, chưa nộp |
| personalWords | studentId, word, meaning, sourceLessonId, nextReviewAt | Từ tra trên transcript ngoài bộ thẻ |
| reviewPlans | cardIds[], questions[], steps[], reflection, lastPractice | Gói ôn cá nhân và lượt sửa câu sai |

Lượt làm quiz gốc lưu quizResults. Quiz ôn từ reviewPlan lưu lastPractice trong chính gói ôn, không tạo quizId giả hoặc thay điểm gốc. Nháp không xuất hiện ở trang chấm bài.

## AI: vòng đời và giới hạn

`Input → Validation → Processing (650ms) → Result + Explanation → Accept/Edit/Reject/Retry/Manual`

- AI-1 tra từ điển cục bộ và ghép mẫu câu theo ngữ cảnh/cấp độ. Từ chưa có không bị bịa IPA; người dùng nhập thủ công. Giảng viên chấp nhận gợi ý vào editor rồi sửa và lưu. Sinh viên chỉ lưu ghi chú cá nhân.
- Soạn bài nghe/quiz lấy từ nguyên văn transcript để tạo chỗ trống. Phương án nhiễu mang tính minh họa, cần giảng viên sửa trước khi công bố. Live Preview dùng cùng thành phần thẻ và gap-input với trang sinh viên.
- AI-2 dựa trên độ dài, tỷ lệ từ khóa và một số lỗi ngữ pháp mẫu. Điểm gợi ý không phải đánh giá phát âm, lập luận hay năng lực thật. Accept chỉ điền form chấm; nút Công bố mới lưu điểm chính thức.
- AI-3 lấy thẻ Cần ôn và câu sai của 3 lượt quiz gần nhất. Gói gợi ý 4 phút từ vựng + 4 phút sửa câu + 2 phút tự viết. Không đủ dữ liệu có trạng thái rỗng. Lưu gói không tự cộng 10 phút; bài luyện và ghi chú được ghi nhận riêng.
- Kiểm tra nháp chỉ gợi ý diễn đạt và từ khóa, không hiển thị điểm như điểm chính thức.
- Mỗi panel có “Thử lỗi AI”, Retry, Reject và Dùng thủ công. Nếu đầu vào đổi sau khi tạo kết quả, Accept bị chặn cho đến khi tạo lại.
- Không có cuộc gọi LLM hoặc dữ liệu gửi ra dịch vụ AI.

## Thuật toán có thể giải thích khi bảo vệ

SRS đơn giản: Again = 10 phút; Hard = max(1 ngày, khoảng cũ × 1,2); Good = 1 ngày với từ mới hoặc khoảng cũ × ease; Easy = max(4 ngày, khoảng cũ × ease × 1,3). Hard giảm ease, Easy tăng ease trong giới hạn. Không tuyên bố đây là SM-2 chuẩn. Chế độ đến hạn loại thẻ chưa tới lịch; Cần ôn ưu tiên từ cần ôn khi xem danh sách.

Dictation chuẩn hóa chữ hoa/thường và dấu câu, dùng Levenshtein trên chuỗi từ để tách đúng/sai/thiếu/thừa. Không chỉ so từng vị trí vì một từ thiếu sẽ làm lệch cả câu. Gap kiểm tra riêng từng đáp án. Từ khóa so theo ranh giới từ/cụm, không tính “train” trong “training”.

Cảnh báo sớm: kỹ năng có điểm TB dưới 5/10 hoặc bài chưa nộp đã quá hạn. Không có điểm = “Chưa đủ dữ liệu”, không gán thành 0. Tỷ lệ hoàn thành = số bài đã nộp / tổng lượt giao cho từng sinh viên. Phân bổ hoạt động là số lượt, không phải tỷ lệ năng lực.

## Audio và phím tắt

Web Speech có US/UK; tốc độ 0.75/1.0/1.25. Vì Web Speech không hỗ trợ seek chính xác, tua lại 5 giây là ước lượng vị trí từ và có nhãn rõ. Khi có audio URL thật, player dùng currentTime để tua chính xác. Tám từ mẫu có WAV tổng hợp dự phòng; từ khác có audio mô phỏng không lời cùng transcript để thao tác thủ công. Nút Audio dự phòng luôn có sẵn nếu giọng thiết bị lỗi.

Ghi âm bài nói là ghi mô phỏng thời lượng, không mở micro. Upload lưu metadata, không nhúng tệp lớn vào LocalStorage. Giảng viên có player đọc kịch bản bằng giọng máy, không giả là audio của sinh viên. Muốn đánh giá phát âm thật cần bổ sung lưu file và bản thu thực.

Space lật thẻ, 1–4 đánh giá. Bỏ qua phím tắt khi đang nhập văn bản, chọn danh mục, mở dialog hoặc có modifier; tránh gửi đánh giá khi đang gõ bài.
