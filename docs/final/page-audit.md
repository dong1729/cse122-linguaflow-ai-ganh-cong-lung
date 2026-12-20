# Kiểm kê theo trang

Cốc Cốc với SQLite tạm. Mở đường dẫn, nhấn Tab và Escape, đo tại 390, 360, 768, 1440 px. Mỗi dòng ghi tiêu đề thực tế, số phần tử tương tác trong DOM và việc cần đối chiếu nghiệp vụ. Không ghi nhận ngoại lệ JavaScript hoặc tràn ngang trên 1 px. Các phép đo này không chứng nhận mọi thao tác. Xem tasks.md để biết phạm vi đã xử lý.

|URL|Vai trò|Tiêu đề quan sát|Số phần tử|Điểm kiểm tra|
|---|---|---|---:|---|
|404.html|guest|Trang này không tồn tại|11|Dùng nút quay lại khi URL sai|
|index.html|guest|Học tiếng Anh tự tin hơn mỗi ngày.|121|Đăng nhập từ liên kết sâu|
|pages/admin-config.html|admin|Danh mục học tập|40|Ẩn chủ đề còn được tham chiếu|
|pages/admin-dashboard.html|admin|Không gian vận hành LinguaFlow|34|So sánh thống kê với dữ liệu mới|
|pages/admin-user-management.html|admin|Người dùng & quyền truy cập|46|Khóa và phục hồi tài khoản thử|
|pages/content-sources.html|admin|Nguồn học liệu|163|Kiểm tra chia sẻ nguồn giữa hai giảng viên|
|pages/content-sources.html|teacher|Nguồn học liệu|164|Kiểm tra thay đổi nguồn hiển thị trong thư viện|
|pages/features.html|admin|Điều hành|28|Đóng và mở tính năng theo thời gian|
|pages/grammar-lab.html|student|Ngữ pháp trong đời sống|27|Kiểm tra tiếp tục câu đã học|
|pages/guest-lessons.html|guest|KHU LUYỆN KỸ NĂNG|38|Chuyển kết quả dùng thử khi đăng ký|
|pages/lumi-gallery.html|guest|Phòng mẫu Lumi|4|Đánh giá giảm chuyển động|
|pages/packages.html|admin|Thiết kế bộ sưu tập|17|Kiểm tra gói quà trước khi phát hành|
|pages/placement.html|guest|Tìm điểm bắt đầu của bạn|6|Kiểm tra âm thanh đầu vào|
|pages/reader.html|student|Bài đọc từ lớp|4|Đổi phiên bản bài đọc|
|pages/register.html|guest|Tìm điểm bắt đầu của bạn|6|Xác nhận chuyển tới placement theo chính sách|
|pages/reviews.html|admin|Hồ sơ đầu vào|13|Đối chiếu quyền phân công hồ sơ|
|pages/reviews.html|teacher|Hồ sơ đầu vào|9|Kiểm tra phạm vi lớp giảng viên|
|pages/state-gallery.html|guest|Bộ trạng thái dùng chung|14|Thông báo lỗi là mẫu giao diện có chủ đích|
|pages/student-dashboard.html|student|A change of plans|81|Đối chiếu tiến độ sau khi học|
|pages/student-dictionary.html|student|Tra từ cùng Lumi|82|Thử từ chưa có trong từ điển|
|pages/student-flashcard.html|student|Học đúng lúc, nhớ lâu hơn|84|Đổi chiều thẻ và ôn lại|
|pages/student-grammar.html|admin|Ngữ pháp|122|Kiểm tra sửa bài mẫu của admin|
|pages/student-grammar.html|student|Ngữ pháp|72|Kiểm tra ghi chú hai tab và tiến độ ngày|
|pages/student-grammar.html|teacher|Ngữ pháp|54|Kiểm tra nhân bản và xuất bản|
|pages/student-listening.html|student|Chép chính tả tiếng Anh|88|Thử giọng tiếng Anh trên máy khác|
|pages/student-personal-learning.html|student|Lộ trình học|70|Xác nhận tự mở lộ trình|
|pages/student-personal-learning.html#/chat|student|Hội thoại AI|48|Thử mất kết nối nhà cung cấp AI|
|pages/student-personal-learning.html#/dashboard|student|Tổng quan|77|Đối chiếu tổng thời gian|
|pages/student-personal-learning.html#/dictionary|student|Từ điển|190|Kiểm tra lưu từ cá nhân|
|pages/student-personal-learning.html#/exams|student|Luyện đề|48|Kiểm tra hết hạn và nộp trùng|
|pages/student-personal-learning.html#/flashcards|student|Thẻ từ vựng|61|Kiểm tra lịch ôn đến hạn|
|pages/student-personal-learning.html#/focus|student|Phòng tự học|55|Kiểm tra đồng hồ khi ẩn tab|
|pages/student-personal-learning.html#/grammar|student|Ngữ pháp & sổ lỗi|59|So sánh với giáo trình CMS|
|pages/student-personal-learning.html#/listen|student|Luyện nghe|54|Thử nghe lặp và giảm tốc|
|pages/student-personal-learning.html#/onboard|student|Thiết kế cách học dành riêng cho bạn.|13|Kiểm tra trở về sau đăng nhập|
|pages/student-personal-learning.html#/path|student|Lộ trình học|70|Thử cập nhật mục tiêu|
|pages/student-personal-learning.html#/placement|student|Biết mình đang ở đâu trước khi bắt đầu.|10|Đối chiếu kết quả đầu vào|
|pages/student-personal-learning.html#/planner|student|Lịch học|64|Thử ngày chuyển tuần|
|pages/student-personal-learning.html#/profile|student|Hồ sơ|111|Kiểm tra đổi hồ sơ|
|pages/student-personal-learning.html#/pron|student|Luyện phát âm|56|Thử khi không có micro|
|pages/student-personal-learning.html#/read|student|Luyện đọc|56|Kiểm tra đọc tiếp sau tải lại|
|pages/student-personal-learning.html#/rewards|student|Phần thưởng|58|Đối chiếu xu sau một lượt thi|
|pages/student-personal-learning.html#/speak|student|Luyện nói|51|Thử từ chối quyền thu âm|
|pages/student-personal-learning.html#/write|student|Luyện viết|69|Kiểm tra khôi phục bản nháp|
|pages/student-pronunciation.html|student|Luyện phát âm|151|Kiểm tra thiết bị không hỗ trợ giọng đọc|
|pages/student-quiz.html|student|Luyện đề ngắn, phản hồi ngay|67|Phân biệt điểm luyện với bài thi|
|pages/student-reading.html|student|Đọc sâu, hiểu đúng|83|Kiểm tra tra từ trong đoạn|
|pages/student-submission.html|student|Bản nháp hôm nay, bài làm tự tin hơn|58|Thử lưu nháp và chấm lại|
|pages/student-talk.html|student|Talk with LinguaFlow · LinguaFlow|43|Kiểm tra ghi âm trên điện thoại|
|pages/student-video.html|student|Nghe từng câu, hiểu từng ý|230|Kiểm tra phụ đề ngoài mạng|
|pages/teacher-assignment.html|teacher|Giao bài tập · LinguaFlow|19|Thử hạn giao và danh sách lớp|
|pages/teacher-content-build.html|teacher|Xây dựng bài học đáng nhớ|27|Kiểm tra ẩn bản nháp|
|pages/teacher-dashboard.html|teacher|Tổng quan lớp học · LinguaFlow|18|So sánh số bài chưa chấm|
|pages/teacher-grading.html|teacher|Phản hồi có căn cứ, điểm do bạn quyết định|22|Kiểm tra sửa điểm có lý do|
|pages/teacher-vocab-manage.html|teacher|Từ vựng có ngữ cảnh, học tập có chiều sâu|26|Kiểm tra chủ sở hữu bộ thẻ|
|pages/tour-editor.html|admin|Hướng dẫn cùng Lumi|17|Kiểm tra hướng dẫn sau đổi giao diện|
|pages/trial.html|guest|Học thử cùng Lumi|25|Thử giới hạn khách|
|pages/visitor-preview.html|guest|Một từ, một câu|16|Kiểm tra dữ liệu chuyển vào tài khoản|
