/** Ghi nhớ nhỏ trên thiết bị: mục mở gần nhất, tiến độ bản mẫu, tùy chọn chuyển động.
 * Trình duyệt có thể chặn lưu, hết chỗ, hoặc giữ bản ghi hỏng. Mất ghi nhớ thì vẫn phải học tiếp được,
 * nên hai hàm này không ném lỗi. Dữ liệu học thật vẫn đi qua js/api.js hoặc máy chủ. */
export function readObject(key, store = () => localStorage) {
  try {
    const value = JSON.parse(store().getItem(key));
    return value && typeof value === "object" && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}
export function remember(key, value, store = () => localStorage) {
  try {
    store().setItem(key, typeof value === "string" ? value : JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
