# Kiểm kê theo trang và vai trò

Bản sạch `cb9588d` · Cốc Cốc · 36 tệp HTML, gồm [16 màn cốt lõi](../screen-list.md), 18 liên kết hash và 4 lần mở thêm theo vai trò. Mỗi dòng tương ứng một lần mở URL trong ngữ cảnh của vai trò ghi bên cạnh. Cột tác vụ nêu mục tiêu cần đối chiếu. Chỉ các thao tác có tên kịch bản mới được xác nhận ngoài phép thử mở trang.

**Cách đọc kết quả** — Mở URL, chờ nội dung và phông chữ, nhấn Tab và Escape, đo tràn trang ở 390, 360, 768, 1440 px. Đổi giao diện hệ thống sang tối và đo thêm ở 720 × 450 CSS px. Mong đợi tải xong, không có lỗi JavaScript, cảnh báo ngoài dự kiến hoặc tràn toàn trang trên 1 px. Cả 58 lượt đạt phạm vi này. Kiểm tra tên hiển thị của nút và trường nhập là phép lọc tự động sơ bộ. Kiểm tra bàn phím điện thoại, tương phản và phóng to bằng điều khiển trình duyệt còn mở ở LF-07.

Ảnh nằm trong gói minh chứng. Mở index.html sau khi giải nén hoặc tìm mã ảnh trong recovery-before và recovery-after, hậu tố -390.jpg, -1440.jpg hoặc -dark-720.jpg. Số điều khiển trong DOM gồm cả phần ẩn và có thể thay đổi khi tải. Trạng thái chưa thử được ghi riêng để tránh suy diễn từ ảnh. Xem [nhiệm vụ và cách tái hiện](tasks.md).

|Màn và URL|Vai trò|Tác vụ đối chiếu|Quan sát sau sửa và số điều khiển|Phạm vi kiểm tra chi tiết|Mã ảnh|
|---|---|---|---|---|---|
| `404.html`|guest|Dùng nút quay lại khi URL sai|Trang này không tồn tại · 11|Đạt mở trang. Chưa thử riêng thao tác này trên bản sạch.|`404_html-guest`|
|G01 `index.html`|guest|Đăng nhập từ liên kết sâu|Học tiếng Anh tự tin hơn mỗi ngày. · 121|LF-08 · account-session kiểm tra Enter sau lỗi kết nối và mở thẳng trang ngữ pháp.|`index_html-guest`|
|A03 `pages/admin-config.html`|admin|Ẩn chủ đề còn được tham chiếu|Danh mục học tập · 40|Đạt mở trang. Chưa thử riêng thao tác này trên bản sạch.|`pages_admin-config_html-admin`|
|A01 `pages/admin-dashboard.html`|admin|So sánh thống kê với dữ liệu mới|Không gian vận hành LinguaFlow · 34|operations kiểm tra bộ lọc báo cáo và từ chối gọi thống kê qua phiên sinh viên.|`pages_admin-dashboard_html-admin`|
|A02 `pages/admin-user-management.html`|admin|Khóa và phục hồi tài khoản thử|Người dùng & quyền truy cập · 46|LF-08 · Tạo, khóa, mở lại sinh viên. Tab học đang mở bị khóa và phiên cũ nhận 401.|`pages_admin-user-management_html-admin`|
| `pages/content-sources.html`|admin|Kiểm tra chia sẻ nguồn giữa hai giảng viên|Nguồn học liệu · 163|Kiểm tra quyền đọc trên hai vai trò nhân sự. Sinh viên thường nhận 403 khi đọc kho quản lý.|`pages_content-sources_html-admin`|
| `pages/content-sources.html`|teacher|Kiểm tra thay đổi nguồn hiển thị trong thư viện|Nguồn học liệu · 164|Kiểm tra quyền đọc trên hai vai trò nhân sự. Sinh viên thường nhận 403 khi đọc kho quản lý.|`pages_content-sources_html-teacher`|
| `pages/features.html`|admin|Đóng và mở tính năng theo thời gian|Điều hành · 28|access kiểm tra hạn chế mô-đun, giao dịch bị chặn và phục hồi.|`pages_features_html-admin`|
| `pages/grammar-lab.html`|student|Kiểm tra tiếp tục câu đã học|Ngữ pháp trong đời sống · 27|lab thử câu chuyện, thay chủ ngữ, phím mũi tên và phản hồi đáp án.|`pages_grammar-lab_html-student`|
| `pages/guest-lessons.html`|guest|Chuyển kết quả dùng thử khi đăng ký|KHU LUYỆN KỸ NĂNG · 38|Đạt mở trang. Chưa thử riêng thao tác này trên bản sạch.|`pages_guest-lessons_html-guest`|
| `pages/lumi-gallery.html`|guest|Đánh giá giảm chuyển động|Phòng mẫu Lumi · 4|Đạt mở trang. Chưa thử riêng thao tác này trên bản sạch.|`pages_lumi-gallery_html-guest`|
| `pages/packages.html`|admin|Kiểm tra gói quà trước khi phát hành|Thiết kế bộ sưu tập · 17|store thử quy trình quản lý gói bằng tài khoản quản trị giả lập.|`pages_packages_html-admin`|
| `pages/placement.html`|guest|Kiểm tra âm thanh đầu vào|Tìm điểm bắt đầu của bạn · 6|entry kiểm tra âm thanh và tải lại giữ câu hỏi đầu vào.|`pages_placement_html-guest`|
| `pages/reader.html`|student|Đổi phiên bản bài đọc|Bài đọc từ lớp · 4|reader kiểm tra bản học viên chưa được công bố và lịch sử phiên bản.|`pages_reader_html-student`|
|G03 `pages/register.html`|guest|Xác nhận chuyển tới placement theo chính sách|Tìm điểm bắt đầu của bạn · 6|LF-08 · Trang chuyển sang placement. Kịch bản entry thử duyệt hồ sơ và kích hoạt.|`pages_register_html-guest`|
| `pages/reviews.html`|admin|Đối chiếu quyền phân công hồ sơ|Hồ sơ đầu vào · 13|Đạt mở trang. Chưa thử riêng thao tác này trên bản sạch.|`pages_reviews_html-admin`|
| `pages/reviews.html`|teacher|Kiểm tra phạm vi lớp giảng viên|Hồ sơ đầu vào · 9|Đạt mở trang. Chưa thử riêng thao tác này trên bản sạch.|`pages_reviews_html-teacher`|
| `pages/state-gallery.html`|guest|Thông báo lỗi là mẫu giao diện có chủ đích|Bộ trạng thái dùng chung · 14|Mẫu lỗi hiển thị có chủ đích. Miễn kiểm tra cảnh báo nội dung cho trang này.|`pages_state-gallery_html-guest`|
|S01 `pages/student-dashboard.html`|student|Đối chiếu tiến độ sau khi học|A change of plans · 81|LF-12 · Hai tab từng hiện lỗi gán onclick khi chưa có vùng nội dung. Tab thứ hai nay tải được, tab đầu không hiện thông báo giả.|`pages_student-dashboard_html-student`|
| `pages/student-dictionary.html`|student|Thử từ chưa có trong từ điển|Tra từ cùng Lumi · 82|study-campus tìm được nghĩa tiếng Việt của library bằng dữ liệu có sẵn.|`pages_student-dictionary_html-student`|
|S02 `pages/student-flashcard.html`|student|Đổi chiều thẻ và ôn lại|Học đúng lúc, nhớ lâu hơn · 84|study-campus kiểm tra nút đánh giá bị khóa trước khi lật, nhấn Enter và lưu một lịch ôn sau tải lại.|`pages_student-flashcard_html-student`|
| `pages/student-grammar.html`|admin|Kiểm tra sửa bài mẫu của admin|Ngữ pháp · 122|grammar-cms kiểm tra số nhóm sau nhập JSON và quyền đọc bản chưa công bố.|`pages_student-grammar_html-admin`|
| `pages/student-grammar.html`|student|Kiểm tra ghi chú hai tab và tiến độ ngày|Ngữ pháp · 72|LF-01, LF-02 · grammar-cms kiểm tra ghi chú riêng, thêm thẻ và đồng bộ sau xuất bản. grammar thử lại bản classic=1.|`pages_student-grammar_html-student`|
| `pages/student-grammar.html`|teacher|Kiểm tra nhân bản và xuất bản|Ngữ pháp · 54|grammar-cms kiểm tra tạo nhóm, xem trước, xuất bản và xuất JSON.|`pages_student-grammar_html-teacher`|
|S03 `pages/student-listening.html`|student|Thử giọng tiếng Anh trên máy khác|Chép chính tả tiếng Anh · 88|LF-13 · listening-campus lưu 5 chế độ, chặn trùng vị trí câu và kiểm tra lại 5 bản ghi sau tải lại.|`pages_student-listening_html-student`|
| `pages/student-personal-learning.html`|student|Xác nhận tự mở lộ trình|Lộ trình học · 70|Chuyển hướng đúng vào #/path của tài khoản mới.|`pages_student-personal-learning_html-student`|
| `pages/student-personal-learning.html#/chat`|student|Thử mất kết nối nhà cung cấp AI|Hội thoại AI · 48|Đạt mở trang. Chưa thử riêng thao tác này trên bản sạch.|`pages_student-personal-learning_html__chat-student`|
| `pages/student-personal-learning.html#/dashboard`|student|Đối chiếu tổng thời gian|Tổng quan · 77|Đạt mở trang. Chưa thử riêng thao tác này trên bản sạch.|`pages_student-personal-learning_html__dashboard-student`|
| `pages/student-personal-learning.html#/dictionary`|student|Kiểm tra lưu từ cá nhân|Từ điển · 190|Đạt mở trang. Chưa thử riêng thao tác này trên bản sạch.|`pages_student-personal-learning_html__dictionary-student`|
| `pages/student-personal-learning.html#/exams`|student|Kiểm tra hết hạn và nộp trùng|Luyện đề · 48|LF-11 · exam-session kiểm tra hai tab, đổi tài khoản, sửa sau mất phản hồi và khôi phục biên nhận.|`pages_student-personal-learning_html__exams-student`|
| `pages/student-personal-learning.html#/flashcards`|student|Kiểm tra lịch ôn đến hạn|Thẻ từ vựng · 61|Đạt mở trang. Chưa thử riêng thao tác này trên bản sạch.|`pages_student-personal-learning_html__flashcards-student`|
| `pages/student-personal-learning.html#/focus`|student|Kiểm tra đồng hồ khi ẩn tab|Phòng tự học · 55|Đạt mở trang. Chưa thử riêng thao tác này trên bản sạch.|`pages_student-personal-learning_html__focus-student`|
| `pages/student-personal-learning.html#/grammar`|student|So sánh với giáo trình CMS|Ngữ pháp & sổ lỗi · 59|grammar trả lời sai, mở sổ lỗi, sửa đáp án và tải lại để kiểm tra trạng thái đã luyện.|`pages_student-personal-learning_html__grammar-student`|
| `pages/student-personal-learning.html#/listen`|student|Thử nghe lặp và giảm tốc|Luyện nghe · 54|Đạt mở trang. Chưa thử riêng thao tác này trên bản sạch.|`pages_student-personal-learning_html__listen-student`|
| `pages/student-personal-learning.html#/onboard`|student|Kiểm tra trở về sau đăng nhập|Thiết kế cách học dành riêng cho bạn. · 13|Đạt mở trang. Chưa thử riêng thao tác này trên bản sạch.|`pages_student-personal-learning_html__onboard-student`|
| `pages/student-personal-learning.html#/path`|student|Thử cập nhật mục tiêu|Lộ trình học · 70|Đạt mở trang. Chưa thử riêng thao tác này trên bản sạch.|`pages_student-personal-learning_html__path-student`|
| `pages/student-personal-learning.html#/placement`|student|Đối chiếu kết quả đầu vào|Biết mình đang ở đâu trước khi bắt đầu. · 10|entry kiểm tra âm thanh và tải lại giữ câu hỏi đầu vào.|`pages_student-personal-learning_html__placement-student`|
| `pages/student-personal-learning.html#/planner`|student|Thử ngày chuyển tuần|Lịch học · 64|Đạt mở trang. Chưa thử riêng thao tác này trên bản sạch.|`pages_student-personal-learning_html__planner-student`|
| `pages/student-personal-learning.html#/profile`|student|Kiểm tra đổi hồ sơ|Hồ sơ · 111|Đạt mở trang. Chưa thử riêng thao tác này trên bản sạch.|`pages_student-personal-learning_html__profile-student`|
| `pages/student-personal-learning.html#/pron`|student|Thử khi không có micro|Luyện phát âm · 56|Đạt mở trang. Chưa thử riêng thao tác này trên bản sạch.|`pages_student-personal-learning_html__pron-student`|
| `pages/student-personal-learning.html#/read`|student|Kiểm tra đọc tiếp sau tải lại|Luyện đọc · 56|Đạt mở trang. Chưa thử riêng thao tác này trên bản sạch.|`pages_student-personal-learning_html__read-student`|
| `pages/student-personal-learning.html#/rewards`|student|Đối chiếu xu sau một lượt thi|Phần thưởng · 58|Đạt mở trang. Chưa thử riêng thao tác này trên bản sạch.|`pages_student-personal-learning_html__rewards-student`|
| `pages/student-personal-learning.html#/speak`|student|Thử từ chối quyền thu âm|Luyện nói · 51|Đạt mở trang. Chưa thử riêng thao tác này trên bản sạch.|`pages_student-personal-learning_html__speak-student`|
| `pages/student-personal-learning.html#/write`|student|Kiểm tra khôi phục bản nháp|Luyện viết · 69|Đạt mở trang. Chưa thử riêng thao tác này trên bản sạch.|`pages_student-personal-learning_html__write-student`|
| `pages/student-pronunciation.html`|student|Kiểm tra thiết bị không hỗ trợ giọng đọc|Luyện phát âm · 151|LF-13 · ipa thử tiếp tục học và micro giả lập. media-fallback kiểm tra khi từ chối thu âm.|`pages_student-pronunciation_html-student`|
|S04 `pages/student-quiz.html`|student|Phân biệt điểm luyện với bài thi|Luyện đề ngắn, phản hồi ngay · 67|study-campus kiểm tra lời giải khi chọn, khóa lựa chọn đầu và tạo một kết quả kèm nhật ký.|`pages_student-quiz_html-student`|
| `pages/student-reading.html`|student|Kiểm tra tra từ trong đoạn|Đọc sâu, hiểu đúng · 83|Đạt mở trang. Chưa thử riêng thao tác này trên bản sạch.|`pages_student-reading_html-student`|
|S05 `pages/student-submission.html`|student|Thử lưu nháp và chấm lại|Bản nháp hôm nay, bài làm tự tin hơn · 58|LF-09 · Lưu nháp, tải lại, nộp, đọc biên nhận rồi xem điểm sửa lần hai. Sau khi chấm không thể nộp thêm.|`pages_student-submission_html-student`|
| `pages/student-talk.html`|student|Kiểm tra ghi âm trên điện thoại|Nói tiếng Anh theo tình huống · 59|Đạt mở trang. Chưa thử riêng thao tác này trên bản sạch.|`pages_student-talk_html-student`|
| `pages/student-video.html`|student|Kiểm tra phụ đề ngoài mạng|Nghe từng câu, hiểu từng ý · 230|LF-10 · Thử Whisper, dịch lại, tải SRT, mất biên nhận, VTT và lưu nghĩa sửa tay qua các kịch bản offline, subtitle-retry, media-fallback.|`pages_student-video_html-student`|
|T04 `pages/teacher-assignment.html`|teacher|Thử hạn giao và danh sách lớp|Giao bài theo kỹ năng, theo dõi từng sinh viên · 23|LF-09 · Trình duyệt UTC nhập hạn theo giờ Việt Nam. Sinh viên ngoài danh sách không thấy đề.|`pages_teacher-assignment_html-teacher`|
|T03 `pages/teacher-content-build.html`|teacher|Kiểm tra ẩn bản nháp|Xây dựng bài học đáng nhớ · 26|coursework-permissions kiểm tra quiz nháp chỉ hiện với người tạo trong hai giảng viên.|`pages_teacher-content-build_html-teacher`|
|T01 `pages/teacher-dashboard.html`|teacher|So sánh số bài chưa chấm|Nhìn rõ tiến độ, hỗ trợ đúng lúc · 26|LF-09 · classroom đối chiếu điểm 8,5 của dữ liệu thử sau lần chấm thứ hai.|`pages_teacher-dashboard_html-teacher`|
|T05 `pages/teacher-grading.html`|teacher|Kiểm tra sửa điểm có lý do|Phản hồi có căn cứ, điểm do bạn quyết định · 22|LF-09 · Giảng viên khác nhận 403, chủ bài sửa điểm có lý do và giữ hai bản ghi.|`pages_teacher-grading_html-teacher`|
|T02 `pages/teacher-vocab-manage.html`|teacher|Kiểm tra chủ sở hữu bộ thẻ|Từ vựng có ngữ cảnh, học tập có chiều sâu · 26|coursework-permissions kiểm tra quyền bộ thẻ và từ chối chuyển thẻ khác chủ.|`pages_teacher-vocab-manage_html-teacher`|
| `pages/tour-editor.html`|admin|Kiểm tra hướng dẫn sau đổi giao diện|Hướng dẫn cùng Lumi · 17|tours kiểm tra xem trước, phát hành, quyền và tiến độ.|`pages_tour-editor_html-admin`|
| `pages/trial.html`|guest|Thử giới hạn khách|Học thử cùng Lumi · 25|clips thử 2 video, lặp câu và khôi phục chép chính tả. entry thử chuyển tiếp tài khoản.|`pages_trial_html-guest`|
|G02 `pages/visitor-preview.html`|guest|Kiểm tra dữ liệu chuyển vào tài khoản|Một từ, một câu · 16|Đạt mở trang. Chưa thử riêng thao tác này trên bản sạch.|`pages_visitor-preview_html-guest`|

## Luồng chỉ hiện sau thao tác

- Trang chủ mở hộp thoại đăng nhập từ `?login=1&next=student-grammar.html`. Kịch bản signin kiểm tra hiện mật khẩu và Escape ở 320, 390 và 1440 px. account-session thử Enter, mất mạng và đổi trạng thái.
- Từ tab lớp học, mở bài giao, nháp, biên nhận, phản hồi và lịch sử điểm. Liên kết chấm dùng `teacher-grading.html?submission=…`. Quyền đối chiếu với bài nộp đã lưu.
- Từ Video chọn tệp hoặc YouTube, chọn tự động hay nhập tay, xem trước, ghép nghĩa, xuất SRT và lưu. Video thử riêng tư không xuất hiện ở tài khoản khác.
- Ngữ pháp còn có trang `student-grammar.html?classic=1`, màn soạn thảo và hộp thoại nhập JSON. Chế độ nghe theo câu có liên kết `student-listening.html?lesson=…`.
- Chưa đối chiếu từng URL thông báo, mọi tổ hợp modal và mọi phím trên thiết bị vật lý. Các gallery là công cụ kiểm tra trạng thái, không cộng thêm vào 16 màn nghiệp vụ.
