// Tạo tài khoản quản trị đầu tiên cho chế độ server (backend/shared.js, SQLite).
// Không chứa mật khẩu trong mã: đọc từ biến môi trường rồi băm bằng scrypt.
//   PowerShell:  $env:LF_ADMIN_EMAIL="admin@truong.edu.vn"; $env:LF_ADMIN_PASSWORD="<ít nhất 10 ký tự>"; npm run create-admin
// Tùy chọn: LF_ADMIN_NAME, LF_ROLE=teacher (tạo giảng viên), VIDEO_DATA_DIR (mặc định ./local-data).
import path from "node:path";
import { fileURLToPath } from "node:url";
import { sharedStore } from "../backend/shared.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.resolve(process.env.VIDEO_DATA_DIR || path.join(root, "local-data"));
const role = process.env.LF_ROLE === "teacher" ? "teacher" : "admin";
const email = process.env.LF_ADMIN_EMAIL, password = process.env.LF_ADMIN_PASSWORD;
if (!email || !password) {
  console.error("Thiếu LF_ADMIN_EMAIL hoặc LF_ADMIN_PASSWORD.");
  process.exit(1);
}
const store = sharedStore(dir);
try {
  const account = await store.create({ name: process.env.LF_ADMIN_NAME || (role === "admin" ? "Quản trị viên" : "Giảng viên"), email, password }, role);
  console.log(`Đã tạo ${role} #${account.id} <${account.email}> trong ${dir}`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  store.close();
}
