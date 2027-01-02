# Tính năng AI

Tài liệu này mô tả phần AI thêm ở nhánh `feature/ai-integration`: có gì, dữ liệu đi đâu, cấu hình khóa và cách kiểm tra.

## Tính năng

| Người dùng | Màn hình | AI làm gì | Người dùng quyết định gì |
|---|---|---|---|
| Sinh viên | Luyện nói | Lumi đóng vai qua nhiều lượt, nhớ lượt trước, sửa từng câu, tổng kết ở cuối | Bắt đầu, kết thúc, xóa cuộc trò chuyện |
| Sinh viên | Bài được giao | Nhận xét bản nháp theo 4 tiêu chí, không có điểm | Tự sửa bài |
| Sinh viên | Trắc nghiệm | Soạn 5 câu mới từ các câu đã làm sai | Làm bài, xem giải thích sau khi nộp |
| Giảng viên | Chấm bài | Gợi ý điểm theo thang 3, 2, 3, 2 kèm trích dẫn từ bài | Sửa điểm, đưa vào phiếu, tự công bố |
| Giảng viên | Xây dựng học liệu | Soạn 5 đến 10 câu từ đoạn văn hoặc transcript | Chọn câu, sửa, tự lưu |
| Quản trị viên | Trợ lý AI | Không gọi AI. Hiện lượt dùng, lỗi, tốc độ, token | Bật tắt từng tính năng, đặt giới hạn mỗi ngày |

Khi AI tắt, hết lượt hoặc lỗi, các công cụ chạy trên máy vẫn dùng được như trước.

## Nhà cung cấp

| Dịch vụ | Mô hình | Vai trò | Chi phí |
|---|---|---|---|
| Google Gemini | `gemini-3.1-flash-lite` | Chính | Có gói miễn phí |
| Groq | `openai/gpt-oss-120b` | Dự phòng | Có gói miễn phí |
| Anthropic Claude | `claude-haiku-5-5` | Chỉ khi quản trị viên chọn | Trả phí |
| OpenAI | `gpt-6-luna` | Chỉ khi quản trị viên chọn | Trả phí |

Yêu cầu đi theo thứ tự: khóa chính, Gemini đặt trên máy chủ, Groq dự phòng. Khi một dịch vụ hết hạn mức, hệ thống bỏ qua dịch vụ đó 60 giây. Khi mất kết nối, hệ thống bỏ qua 15 giây. Hệ thống không tự chuyển sang dịch vụ trả phí.

Hạn mức gói miễn phí do nhà cung cấp quy định và có thể thay đổi. Xem hạn mức hiện tại trong Google AI Studio và Groq Console. Giới hạn mặc định của cả lớp là 400 lượt mỗi ngày.

## Cấu hình khóa

Không đưa khóa vào mã nguồn, Git, tin nhắn hay ảnh chụp. Chọn một trong hai cách.

**Cách 1: nhập trên trang quản trị.** Đăng nhập quản trị viên. Mở Cấu hình học tập, mục Trợ lý AI, chọn Google Gemini rồi dán khóa. Khóa Groq dự phòng nhập ở trang Trợ lý AI. Máy chủ gọi thử một lần rồi mới lưu vào `.env-campus-ai` trong thư mục dữ liệu, chỉ tài khoản chạy máy chủ đọc được.

**Cách 2: biến môi trường.** Dùng cách này với Render Free, vì đĩa tạm mất khi khởi động lại.

| Biến | Ý nghĩa |
|---|---|
| `LF_GEMINI_KEY` | Khóa Google Gemini |
| `LF_GROQ_KEY` | Khóa Groq dự phòng |

Các biến cũ `LF_AI_BASE_URL`, `LF_AI_MODEL`, `LF_AI_KEY` vẫn hoạt động.

## Dữ liệu và quyền riêng tư

- Người dùng phải đánh dấu đồng ý. Câu đồng ý nêu tên dịch vụ chính và dự phòng. Máy chủ chỉ gửi tới các dịch vụ có tên trong câu đó.
- Máy chủ không gửi tên hay email. Nội dung người học tự viết vẫn có thể chứa thông tin riêng, nên màn hình nhắc không viết thông tin riêng tư.
- Gói miễn phí của nhà cung cấp có thể dùng nội dung để cải thiện sản phẩm.
- Bảng nhật ký chỉ có thời gian, mã tài khoản, tính năng, dịch vụ, kết quả, tốc độ và số token. Không có bài làm. Dòng cũ hơn 90 ngày bị xóa.
- Cuộc trò chuyện và bài luyện chỉ chủ tài khoản mở được.
- Câu trả lời của AI được kiểm tra trên máy chủ: đúng cấu trúc, trích dẫn có thật trong bài, điểm trong khung, câu hỏi không trùng. Phần không đạt bị loại.

## Cơ sở dữ liệu

Chỉ thêm bảng mới vào `shared.sqlite`, không sửa bảng cũ. Bảng tự tạo khi máy chủ khởi động.

| Bảng | Nội dung |
|---|---|
| `ai_usage` | Mỗi lần gọi dịch vụ AI |
| `ai_rules` | Công tắc và giới hạn từng tính năng |
| `ai_chats` | Cuộc trò chuyện với Lumi và tổng kết |
| `ai_practice` | Bài luyện từ lỗi sai và kết quả |

## API

Tất cả cần đăng nhập. Yêu cầu gọi AI cần `accepted: true` và `providers`.

| Đường dẫn | Vai trò | Việc |
|---|---|---|
| `GET /api/ai` | Mọi vai trò | Dịch vụ đang bật và số lượt còn lại |
| `GET, POST /api/ai/admin` | Quản trị viên | Số liệu và thiết lập |
| `GET, POST /api/ai/tutor` | Sinh viên | `start`, `say`, `finish`, `delete` |
| `POST /api/ai/draft` | Sinh viên | Nhận xét bản nháp |
| `GET, POST /api/ai/practice` | Sinh viên | `create`, `submit` |
| `POST /api/ai/grade` | Giảng viên | Gợi ý chấm bài thuộc lớp mình |
| `POST /api/ai/questions` | Giảng viên | Soạn bộ câu hỏi |

## Kiểm tra

```bash
npm test
node tests/browser/ai-features.cjs            # tất cả kịch bản AI, cần Playwright
node tests/browser/ai-features.cjs grading    # một kịch bản: admin, tutor, grading, authoring, practice
```

Các kiểm thử dùng dịch vụ AI giả lập trên máy. Chúng kiểm tra mã của nhóm, không đo chất lượng câu trả lời của Gemini hay Groq.

Kiểm tra với khóa thật trước khi demo:

1. Nhập khóa Gemini, xác nhận trang Trợ lý AI báo Sẵn sàng.
2. Trò chuyện 3 lượt với một câu sai cố ý, xem phần sửa lỗi có đúng không.
3. Chấm thử 3 bài đã có điểm của giảng viên và so sánh.
4. Tạo 5 câu hỏi từ một đoạn văn, đọc lại từng đáp án.
5. Nhập khóa Groq, tạm nhập khóa Gemini sai ở môi trường thử để xem hệ thống chuyển dịch vụ.

## Giới hạn hiện tại

- Chưa chạy với khóa thật, nên chất lượng và tốc độ thực tế chưa được đo.
- AI chỉ đọc chữ. Bài nói được chấm theo kịch bản, không chấm phát âm.
- Điểm gợi ý có thể sai. Giảng viên phải đọc bài trước khi công bố.
