# Quy trình kho mã — LinguaFlow

CSE122-67TTNT02 · AI Gánh Còng Lưng. Quy trình đề xuất theo S1 mục 16 và S2. Chủ trì SV1; tích hợp SV3; kiểm tra dữ liệu/logic SV2.

## 1. Trạng thái và ranh giới

Chưa có URL GitHub hoặc GitHub handle các thành viên được cung cấp. Không suy ra username từ email/tên. Việc chuẩn bị thư mục, .gitignore và PR template không có nghĩa đã tạo remote, mời thành viên hay push. Trạng thái Git cục bộ cuối lượt chuẩn bị được ghi ở milestone-1-checklist.md.

Tên repo đề xuất: `cse122-67ttnt02-linguaflow-ai-ganh-cong-lung`. Nhóm chọn chủ sở hữu, phạm vi quyền xem và quyền thành viên theo yêu cầu lớp; không mặc định public hay private. Tránh tải nguyên HTML đã lưu từ phiên LMS vào repo vì có thể kèm dữ liệu phiên.

## 2. Nhánh và phân quyền làm việc

`main` giữ bản ổn định; `dev` tích hợp. Mỗi task có nhánh riêng từ dev: `feature/lf-m1-12-student-flashcard`, `docs/lf-m1-01-project-proposal`, `fix/lf-m1-26-mobile-overflow`. Các tên trong tài liệu là đề xuất; branch chỉ tồn tại sau khi tạo thật.

Sau commit đầu và khi có quyền repo, nhóm tạo dev, push main/dev, mời đúng GitHub handle. Cấu hình review/bảo vệ nhánh theo khả năng gói GitHub: PR trước merge, ít nhất một review khác tác giả, không force-push main/dev theo quy trình nhóm. Nếu tài khoản không hỗ trợ cưỡng chế rule, ghi rõ và áp dụng review bằng quy ước; không khai đã bật branch protection.

## 3. Các bước khởi tạo để nhóm thực hiện

Kiểm tra `git status`, `git branch --show-current`, `git remote -v` trước. Nếu thư mục đã là repo thì không init lại, không xóa .git hoặc thay remote có sẵn. Nếu chưa là repo, `git init -b main` tạo repo cục bộ; branch chưa có commit đầu là unborn, chưa thể coi dev đã tồn tại.

Đặt user.name/user.email bằng danh tính Git mà từng thành viên tự xác nhận, không dùng tên AI hoặc tự đoán email. Kiểm tra danh sách tệp, .gitignore và không stage dữ liệu cá nhân thật.

Ví dụ sau khi đã review và đồng ý tạo commit đầu (không phải lệnh agent đã chạy):

```sh
git add README.md index.html package.json db.json pages css js assets docs design scripts tests .github .gitignore
git diff --cached --stat
git commit -m "docs: prepare LinguaFlow milestone one"
git switch -c dev
```

Tiếp theo tạo hoặc chọn repo GitHub thật rồi dùng URL được xác nhận với `git remote add origin <actual-repository-url>`. Nếu origin đã có, kiểm tra trước, không thay thế tự động. Push main/dev sau khi nhóm kiểm tra quyền và nội dung. Không copy nguyên placeholder URL vào remote.

## 4. Vòng đời một task

```text
LMS task → branch từ dev → thay đổi nhỏ có ý nghĩa → tự kiểm tra
→ Conventional Commit → PR vào dev → reviewer khác tác giả
→ sửa theo feedback → merge dev → kiểm tra liên vai trò
→ PR dev vào main khi chốt mốc → ghi link commit/PR vào LMS
```

Không gộp thay đổi không liên quan vào một PR. Tác giả dùng .github/pull_request_template.md để người chưa đọc cuộc trò chuyện vẫn hiểu vấn đề và kết quả. Người review đối chiếu DoD, frame/data, trạng thái và mobile. Nhóm trưởng chỉ tổng hợp, không tự xác nhận thay reviewer.

## 5. Conventional Commit

- `feat:` thêm hành vi hoặc chức năng.
- `fix:` sửa lỗi có trigger/kết quả rõ.
- `style:` đổi trình bày giao diện không đổi quy tắc nghiệp vụ.
- `docs:` đổi tài liệu, đặc tả, quy trình.
- Có thể dùng `refactor:` khi tổ chức lại mã giữ hành vi; không dùng chỉ để che thay đổi logic.

Ví dụ `docs(screen-list): add CRUD and state coverage`, `feat(quiz): explain each answer option`. Task ID ghi trong PR/commit body nếu cần. Không dùng “update/done/final” làm mô tả duy nhất.

## 6. Checklist minh chứng GitHub cho Mốc 1

- [ ] URL repo thật mở được bằng quyền người duyệt.
- [ ] Đúng ba thành viên/handle đã xác nhận; không mời nhầm người trùng tên.
- [ ] Có main và dev sau commit đầu; task branch gắn mã công việc.
- [ ] Có commit mô tả được thay đổi, không nhận mã AI là tự viết toàn bộ.
- [ ] Có PR review thật, kể cả phần tài liệu/thiết kế có quyết định thay đổi.
- [ ] Có ảnh/link cấu trúc repo và bảng việc LMS.
- [ ] Các link trong README/design/checklist trỏ đúng phiên bản và quyền truy cập.
