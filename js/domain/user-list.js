// Sắp xếp và chia trang danh sách người dùng.
export const PAGE_SIZE = 10;
export function sortUsers(users, order) {
  return [...users].sort((a, b) => order === "name" ? a.name.localeCompare(b.name, "vi") : b.id - a.id);
}
// Trang vượt quá số trang hiện có được đưa về trang cuối, ví dụ sau khi khóa làm danh sách ngắn lại.
export function pageOf(rows, page) {
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const current = Math.min(Math.max(1, page), pages);
  return { pages, page: current, rows: rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE) };
}
