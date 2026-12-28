import { fileURLToPath } from "node:url";
import { sharedStore } from "../backend/shared.js";
const [role,email,name] = process.argv.slice(2);
if (!["teacher","student","admin"].includes(role)) throw Error("Dùng: node scripts/create-account.mjs teacher email 'Họ tên'. Đặt LF_ACCOUNT_PASSWORD trong môi trường.");
const user=await sharedStore(process.env.VIDEO_DATA_DIR || fileURLToPath(new URL("../local-data/",import.meta.url))).create({email,name,password:process.env.LF_ACCOUNT_PASSWORD},role);
console.log("Đã tạo tài khoản",user.email,user.role);
