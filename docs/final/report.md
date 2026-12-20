# Bổ sung ngày 20/12/2026

Bản cục bộ trên nền dev 933ba9b đã kiểm tra Whisper, dịch tự động, phục hồi sau gián đoạn và nộp lại khi mất phản hồi. Xem [biên bản mới](media-recovery.md). Chạy lại npm test đạt 283/283, build máy chủ đạt. Các kết quả kiểm kê trang dưới đây thuộc vòng trước.

# LinguaFlow Campus · Biên bản kiểm thử

**Đủ để trình diễn cục bộ các luồng đã thử. Chưa đủ điều kiện xác nhận phát hành chính thức.** Bản nền dev 5036efb sau PR #3. Bản sửa d2e93e3. Không có lỗi P0 hoặc P1 đã xác nhận còn mở trong phạm vi thử. Chưa đánh giá độc lập toàn bộ nghiệp vụ hay khả năng bảo mật.

- [Kiểm kê](page-audit.md) gồm 36 trang với 58 lượt theo vai trò và đường dẫn. Bốn độ rộng, ảnh ở 390 và 1440 px. Hai chuyển hướng dự kiến là đăng ký sang đầu vào và trang cá nhân sang lộ trình. State Gallery cố ý hiển thị mẫu lỗi.
- [Quyền](access-matrix.md) và [việc cần làm](tasks.md). Đề HTML BTL-07 đã lưu nhắc tới OBS, Figma/Canva, responsive, mock API và các trạng thái. Chưa đối chiếu trực tiếp hạn nộp, đường dẫn thiết kế và video của từng thành viên trên LMS.
- npm test đạt 281 trước và 283 sau. Build bằng node scripts/build-server.mjs với thư mục mới thành công. Kiểm tra kiểu riêng khai báo và module ngữ pháp đạt. Không có kết luận typecheck toàn dự án.
- Cốc Cốc chạy tests/browser/acceptance.cjs, grammar-cms.cjs và các kịch bản update03 gồm access, course, signin, video, operations, reader và lab. Chạy reader và access với tham số staff. Trình duyệt cần Playwright, BROWSER_PATH và LF_BROWSER trỏ tới trình duyệt. Ảnh sinh vào output/acceptance. Vòng khảo sát không gọi dịch vụ ngoài.
- Lượt luyện đề có đồng hồ, kiểm tra quyền, phiên bản và chấm phía máy chủ. Kiểm thử trước hạn 1 ms, đúng hạn và sau hạn giữ nguyên đáp án hợp lệ cuối cùng. Không dùng chuyển tab làm bằng chứng gian lận. Quiz luyện tập cho xem giải thích. Chưa chứng nhận phù hợp tổ chức thi chính thức.
- Đăng nhập dùng băm scrypt, cookie HttpOnly và SameSite, kiểm tra vai trò từ phiên, giới hạn lượt thử. Secure phụ thuộc cấu hình triển khai. Không dùng máy chủ demo công khai.
- Chưa xác nhận Windows, Whisper, dịch, dịch vụ AI ngoài, thiết bị thật, mọi modal và tất cả tình huống gián đoạn. Nội dung mô phỏng cần giảng viên rà soát. Dữ liệu tạo cho kiểm thử tách biệt với máy chủ nhóm.

## Thử lại trong 10 phút

Chạy npm run team trên Node 24. Dùng ba hồ sơ trình duyệt khác nhau. Admin xem chính sách và tài khoản mẫu. Giảng viên nhân bản nhóm, sửa tiêu đề, xem trước, xuất bản và lưu. Sinh viên làm bài hai lần, kiểm tra lịch sử và ghi chú, thử mở hai tab để xác nhận không ghi đè. Sau đó giao, nộp, chấm và đọc phản hồi. Đăng xuất rồi mở lại trang bảo vệ. Xem [hướng dẫn chi tiết](../grammar-cms.md).
