# Bộ học liệu nạp sẵn · LinguaFlow

## Tệp bàn giao

- `db.json`: JSON chuẩn, đầy đủ, có thể dùng làm nguồn Mock API/JSON Server.
- `assets/data/db.json`: bản giống hoàn toàn, được website hiện tại fetch.
- `assets/data/localstorage.seed.json`: wrapper `{storageKey, sessionKey, demoSession, data}`; `data` là cơ sở dữ liệu runtime đã thêm alias để dùng trực tiếp với giao diện LinguaFlow.
- `js/domain/curriculum.js`: chuyển cấu trúc, ghép danh mục và đặt ngày tiến độ mẫu theo lần dùng đầu.
- `js/dictionary-api.js`: helper tra bổ sung, có validation, timeout, lỗi 404/HTTP và dữ liệu phản hồi.
- `docs/dictionary-example.js`: ví dụ gọi endpoint ngắn.
- `scripts/build-curriculum.py` và `scripts/export-runtime.mjs`: nguồn tái tạo JSON; sửa nội dung tại script rồi chạy lại hai bước để hai bản JSON không lệch nhau.
- `assets/data/db.before-curriculum.json`: bản dữ liệu trước đợt nạp học liệu, không phải nguồn hiện tại.

## Quy mô và lộ trình

| Bộ từ | Cấp độ | Số thẻ | Mục tiêu |
|---|---|---:|---|
| Everyday study conversations | A2 | 4 | Hỏi lịch, xác nhận giờ và xin làm rõ |
| Campus teamwork essentials | B1 | 4 | Bài tập, deadline, feedback, phối hợp nhóm |
| Your first professional role | B1 | 4 | Thực tập, bằng cấp, trách nhiệm, thích nghi |
| Working with data and AI | B2 | 4 | Thuật toán, dữ liệu, riêng tư, xác minh |
| Evidence for better decisions | B2 | 4 | Bằng chứng, nguồn tin, bền vững, đánh đổi |
| Making a careful academic argument | C1 | 4 | Giả thuyết, thiên lệch, sắc thái, củng cố lập luận |

Có 24 thẻ, mỗi thẻ đủ nghĩa Việt, ví dụ Anh–Việt, hai ví dụ học tập/công việc, IPA UK, loại từ, đồng/trái nghĩa theo ngữ cảnh và lỗi dễ nhầm. Synonyms là gần nghĩa theo ngữ cảnh; không có trái nghĩa trực tiếp thì `antonyms: []` và có `antonym_note`, không cố gán từ đối lập.

4 bài nghe: A2 hẹn học nhóm (89 từ), B1 chuẩn bị phỏng vấn thực tập (112 từ), B2 khảo sát trường có AI hỗ trợ (131 từ), C1 lập luận nghiên cứu thận trọng (105 từ). Mỗi bài 8–10 đoạn theo lượt người nói; có 4–5 chỗ trống kèm gợi ý và giải thích. `duration_sec` và mốc segment là ước tính ở 130 từ/phút, không căn chỉnh audio thật. Website phát script bằng Web Speech; mỗi segment có thể phát riêng.

4 bộ quiz × 5 câu = 20 câu. Mỗi câu có đúng 4 phương án, 1 chỉ số đáp án, `skill_tag` và giải thích riêng cho 3 phương án sai. Đọc hiểu có passage trong `reading_text`. Quiz nghe liên kết `listeningLessonId=302`; mở bài nghe trước khi làm. Đáp án được phân bố ở các vị trí 0–3, không cùng một vị trí cho cả bộ.

6 bài giao gồm 2 bài nói, 2 bài viết, 1 bài từ vựng và 1 bài nghe/tóm tắt. Mỗi bài có yêu cầu, số từ mục tiêu, từ khóa, deadline, chính sách nộp muộn và rubric tổng 10 điểm.

## Nguồn dữ liệu và trạng thái SRS

`flashcards.status` trong JSON gốc là `new | learning | review | mastered`. Các thẻ gốc đều bắt đầu `new`, easeFactor=2.5, intervalDays=0, repetitions=0, nextReviewDate=null. Đây là mặc định cho người học mới, không phải tiến độ chung cho cả lớp.

Tiến độ thật nằm trong `cardReviews` theo khóa `(studentId, cardId)`. Mẫu có cả learning/review/mastered và ngày ôn hợp lệ. Nhờ vậy sinh viên mới không nhận tiến độ của sinh viên mẫu.

Giao diện cũ dùng `status=active` để lọc học liệu đã xuất bản, nên adapter giữ riêng:

| JSON gốc | LocalStorage runtime |
|---|---|
| flashcards.status = new | flashcards.learningStatus = new |
| flashcards.publicationStatus = active | flashcards.status = active |
| meaning_vi / example_en | giữ nguyên + alias meaning / example |
| type = adj / adv | type = adjective / adverb cho editor cũ |
| script_text / transcript_segments | giữ nguyên + transcript / sentences |
| dictation_blanks | giữ nguyên + questions |
| explain_correct / explain_wrong[4] | giữ nguyên + explain / optionExplanations[4] |
| cardReviews.easeFactor / nextReviewDate | giữ nguyên + ease / nextReviewAt |
| cardReviews.status | learningStatus giữ đúng giai đoạn; status review/remembered phục vụ UI cũ |

Các thao tác lưu của API cập nhật các alias liên quan cùng nhau. Không chuyển trạng thái học vào `flashcards.status` của runtime vì sẽ làm thẻ bị ẩn khỏi bộ lọc xuất bản.

## Cách dùng trong dự án hiện tại

Chạy server như README và đăng nhập demo Nguyễn Hoà Đông. `api.init()` đã tích hợp adapter:

1. Kho mới: fetch JSON → dịch ngày hoạt động demo theo ngày mở lần đầu → adapt → LocalStorage.
2. Kho cũ: nhập các chủ đề/học liệu/bài giao có ID mới; giữ nguyên tài khoản, thẻ đã sửa, quizResults, cardReviews, bài nộp và bản nháp. Không chèn điểm mẫu vào tiến độ hiện có.
3. Nếu trùng ID khác nguồn, dừng nhập và báo lỗi; không ghép nhầm khóa ngoại.

ID học liệu mới dùng các dải 101+, 201+, 301+, 401+, 501+, 1001+ để tránh đụng với dữ liệu MVP cũ. Khóa `curriculumVersion` khiến việc nhập lặp không nhân đôi.

Tài khoản demo sinh viên 1 có sẵn 4 lượt quiz (8/6/4/6), 78 phút luyện, streak 6 ngày, thẻ cần ôn và một gói 10 phút. Có 8 quizResults, 14 progressLogs, 8 cardReviews và 6 submissions cho cả lớp. Tất cả thành tích mẫu có `isDemo=true`; đây không phải điểm thật.

Nếu kho đã có dữ liệu, chỉ học liệu được thêm. Muốn xem nguyên trạng demo mới mà giữ kho cũ, mở dự án ở cổng khác, ví dụ `python3 -m http.server 5181`. LocalStorage khác cổng là một kho riêng.

## Nạp snapshot vào một bản demo mới

```js
const response = await fetch('/assets/data/localstorage.seed.json');
if (!response.ok) throw new Error('Không tải được dữ liệu mẫu.');
const seed = await response.json();
if (localStorage.getItem(seed.storageKey)) {
  throw new Error('Kho đã có dữ liệu. Dùng mergeCatalog để giữ bài làm cũ.');
}
localStorage.setItem(seed.storageKey, JSON.stringify(seed.data));
// Chỉ bật dòng dưới trong bản demo nếu muốn đăng nhập sẵn sinh viên 1:
// sessionStorage.setItem(seed.sessionKey, JSON.stringify(seed.demoSession));
```

Snapshot cố định ngày soạn. Nếu xây website khác và muốn ngày demo theo hôm nay, dùng `adaptCurriculum(anchorDemoDates(raw))` với JSON gốc, như api.init của dự án này.

## Gọi Dictionary API

Endpoint theo tài liệu chính thức: `https://api.dictionaryapi.dev/api/v2/entries/en/{word}`. Trả định nghĩa tiếng Anh, IPA/audio nếu có, loại từ và ví dụ; không tự dịch sang tiếng Việt.

```js
import { lookupDictionary } from '/js/dictionary-api.js';
try {
  const entry = await lookupDictionary('collaborate');
  const definition = entry.meanings[0]?.definitions[0]?.definition_en;
  document.querySelector('#dictionary-result').textContent =
    definition || 'Chưa có định nghĩa phù hợp.';
} catch (error) {
  document.querySelector('#dictionary-result').textContent = error.message;
}
```

Chỉ tra khi người học gửi form. Giữ lựa chọn “nhập thủ công” khi không tìm thấy từ/mất mạng. Không tự ghi định nghĩa tiếng Anh vào meaning_vi, không tự gọi API cho mọi từ trong transcript. Tôn trọng thông tin nguồn/giấy phép nếu lưu hoặc tái phân phối nội dung trả về.

Tài liệu: [Free Dictionary API](https://dictionaryapi.dev/). Một số IPA khó được đối chiếu [nuance](https://dictionary.cambridge.org/pronunciation/english/nuance), [dataset](https://dictionary.cambridge.org/pronunciation/english/dataset), [algorithm](https://dictionary.cambridge.org/pronunciation/english/algorithm). Câu ví dụ và bài nghe trong gói là nội dung biên soạn riêng, không sao chép câu ví dụ từ các nguồn này. Cấp độ là phân loại sư phạm tham khảo; nhóm/giảng viên nên rà soát trước khi dùng để đánh giá chính thức.
