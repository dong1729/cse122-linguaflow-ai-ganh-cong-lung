// Nhật ký lưu mã thao tác ("admission.approve"). Giao diện dùng bảng này để hiện tiếng Việt.
const LABELS = {
  account: { create: "Tạo tài khoản", update: "Cập nhật tài khoản" },
  notice: { save: "Lưu thông báo" },
  features: { update: "Đổi quyền sử dụng tính năng" },
  admission: {
    apply: "Gửi hồ sơ", correct: "Bổ sung hồ sơ", verified: "Xác minh email", assign: "Phân công",
    approve: "Duyệt hồ sơ", changes: "Yêu cầu bổ sung", reject: "Không cấp tài khoản", reopen: "Mở lại hồ sơ",
    activate: "Kích hoạt tài khoản", grant: "Cấp quyền duyệt theo lớp", revoke: "Thu hồi quyền duyệt theo lớp",
  },
  reader: { draft: "Lưu nháp bài đọc", publish: "Xuất bản bài đọc", restore: "Khôi phục bài đọc", hide: "Ẩn bài đọc" },
  tour: { save: "Lưu nháp hướng dẫn", publish: "Xuất bản hướng dẫn", restore: "Khôi phục hướng dẫn", discard: "Bỏ nháp hướng dẫn" },
  package: {
    publish: "Xuất bản gói Lumi", rollback: "Hoàn tác gói Lumi", schedule: "Hẹn mở bán gói Lumi",
    cancel: "Hủy lịch gói Lumi", open: "Mở bán gói Lumi",
  },
};
// Mã chưa có trong bảng vẫn hiện nguyên văn để không giấu thao tác nào.
export function auditLabel(action) {
  const [group, name] = String(action ?? "").split(".");
  return LABELS[group]?.[name] || String(action ?? "");
}
