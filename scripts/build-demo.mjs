// Build a public, browser-only copy without reading any live server data.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const source = fileURLToPath(new URL("../", import.meta.url));
if (!process.argv[2]) throw Error("Chỉ định thư mục đầu ra mới.");
const out = path.resolve(process.argv[2]);
fs.mkdirSync(out); // Never merge with an existing deploy directory.

function copy(name) {
  if(name==="js/domain/placement-bank.js")return;
  const filename = path.join(source, name);
  const file = fs.lstatSync(filename);
  if (file.isSymbolicLink()) throw Error("Không cho phép liên kết " + name);
  if (file.isDirectory()) {
    for (const child of fs.readdirSync(filename)) {
      if (!child.startsWith(".")) copy(name + "/" + child); // Luôn dùng / để các điều kiện bên dưới đúng cả trên Windows.
    }
    return;
  }
  if (!file.isFile() || !/(?:\.(?:css|js|html|svg|jpg|webp|woff2|wav|mp4|json\.gz)|\/LICENSE|\/ATTRIBUTION\.md)$/.test(name)
      && name !== "assets/data/studee-video-recommendations.json") return;
  const dest = path.join(out, name);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (name.endsWith(".html") && !name.startsWith("assets/")) {
    const html = fs.readFileSync(filename, "utf8");
    if (!/<head>/i.test(html)) throw Error("Thiếu head trong " + name);
    const meta = '<meta name="lf-trial" content="1"><meta name="robots" content="noindex,nofollow">';
    const icon = html.includes('rel="icon"') ? "" : `<link rel="icon" href="${name.startsWith("pages/")?"../":""}assets/images/brand/logo-mark.svg" type="image/svg+xml">`;
    const preview = '<meta property="og:title" content="LinguaFlow · Học tiếng Anh cùng Lumi"><meta property="og:description" content="Thử một bài nghe, luyện nói, khám phá video và nhận xu để thay đồ cho Lumi. Vào học ngay, không cần đăng ký.">';
    fs.writeFileSync(dest, html.replace(/<head>/i, "<head>" + meta + icon + (name === "index.html" ? preview : "")));
  } else fs.copyFileSync(filename, dest);
}

for (const item of ["index.html", "404.html", "pages", "css", "js",
  "assets/audio", "assets/fonts", "assets/icons", "assets/images", "assets/video", "assets/lexicon",
  "assets/member-experience/css", "assets/member-experience/js", "assets/member-experience/img",
  "assets/member-experience/integration.css", "assets/member-experience/integration.js",
  "assets/data/studee-video-recommendations.json"]) copy(item);

// Chỉ đóng gói sáu câu minh họa. Không có nhánh đề chính thức trong bản tĩnh.
const {placementBank,placementLines}=await import("../js/domain/placement-bank.js");
const sample=placementBank.filter(q=>q.pool==="entry");
const lines=Object.fromEntries(sample.filter(q=>q.track).map(q=>[q.track,placementLines[q.track]]));
fs.writeFileSync(path.join(out,"js/runtime.js"),"export const server=false;\n");
fs.writeFileSync(path.join(out,"js/domain/sample.js"),"export const sample="+JSON.stringify(sample)+",lines="+JSON.stringify(lines)+";");
const seed = "assets/data/db.json";
let text = fs.readFileSync(path.join(source, seed), "utf8");
const names = ["An Nhiên", "Bảo An", "Minh Khôi", "Phương Vy", "Cô Hạnh", "Quản trị viên"];
const users = JSON.parse(text).users;
if (users.length !== names.length || users.some((u,i) => u.id !== i+1 || !u.email.endsWith("@linguaflow.demo")))
  throw Error("Kiểm tra lại dữ liệu mẫu trước khi xuất bản.");
for (const [i,u] of users.entries()) {
  text = text.replaceAll(u.email, "demo" + (i+1) + "@linguaflow.demo").replaceAll(u.name, names[i]);
}
const db = JSON.parse(text);
db.users.push({id:7, name:"Bạn", email:"hoc-thu@linguaflow.demo", level:"B1", role:"student",
  status:"active", isTrial:true, createdAt:users[0].createdAt, updatedAt:users[0].updatedAt});
fs.writeFileSync(path.join(out, seed), JSON.stringify(db));
fs.writeFileSync(path.join(out, "_headers"), `/*
  X-Robots-Tag: noindex, nofollow
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: SAMEORIGIN
  Cache-Control: public, max-age=0, must-revalidate
`);
console.log("Bản trải nghiệm đã tạo tại", out);
