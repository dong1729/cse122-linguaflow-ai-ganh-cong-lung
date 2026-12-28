// Generate a standalone publishing tree. Only the static demo is permitted here.
import {execFileSync} from "node:child_process";
import {existsSync,readFileSync,writeFileSync,unlinkSync,readdirSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {resolve,join} from "node:path";

if (!process.argv[2]) throw new Error("Chọn một thư mục mới cho bản GitHub Pages.");
const out=resolve(process.argv[2]);
execFileSync(process.execPath,[fileURLToPath(new URL("./build-demo.mjs",import.meta.url)),out]);
const files=readdirSync(out,{recursive:true});
for(const path of files) {
  if (/(^|[/\\])(?:\.env|local-data|backend|server\.js|\.git|docs|output|scripts|tests|deploy)(?:[/\\.]|$)|\.(?:sqlite|pem|key|bin)$/i.test(path))
    throw new Error("Kiểm tra lại tệp trước khi xuất bản "+path);
}
for(const page of files.filter(name=>name==="index.html"||/^pages[/\\].*\.html$/.test(name))) {
  const html=readFileSync(join(out,page),"utf8");
  if(!html.includes('name="lf-trial"')||/name="linguaflow-backend"/.test(html))
    throw Error("Thiếu chế độ học thử ở "+page);
}
if(existsSync(join(out,"js/domain/placement-bank.js")))throw Error("Không dùng ngân hàng đề thật trên Pages.");
unlinkSync(join(out,"_headers"));
writeFileSync(join(out,".nojekyll"),"");
console.log("GitHub Pages · "+out);
// Keep the presentation entry outside the production server and its auth routes.
writeFileSync(join(out,"campus.html"),readFileSync(new URL("./campus.html",import.meta.url)));
