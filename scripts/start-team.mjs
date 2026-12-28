import { randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { join } from 'node:path';

if (Number(process.versions.node.split('.')[0]) < 24) {
  console.error('Cần Node.js 24. Tải tại https://nodejs.org/');
  process.exit(1);
}
process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const container = process.env.LF_TEAM_CONTAINER === '1';
const dir = container ? '/data/team' : join(process.cwd(), 'local-data', process.env.LF_TEAM_AI_PREVIEW==='1'?'team-ai':'team');
mkdirSync(dir, {recursive:true, mode:0o700});
process.env.VIDEO_DATA_DIR = dir;
process.env.HOST = container ? '0.0.0.0' : '127.0.0.1';
process.env.PORT ||= '5207';
if (!container) process.env.LF_VIDEO_TOOLS ||= join(process.cwd(),'local-data','video-tools');
// Local launch only. The packaged team version must not assume access to a personal key.
if (!container && process.env.LF_HOSTED!=='1' && !process.env.LF_AI_BASE_URL && process.env.LF_USE_CODEX_KEY==='1') {
  process.env.LF_AI_MODEL ||= 'auto';
  process.env.LF_AI_FALLBACKS ??= 'gpt-oss-20b';
}
// Hộp thư thử chỉ dành cho máy cá nhân: thư xác minh hiện ngay trên trang, không gửi ra ngoài.
// Bỏ qua khi chạy trong Docker, trên máy chủ công khai hoặc đã cấu hình dịch vụ thư thật.
if (!container && process.env.LF_HOSTED!=='1' && process.env.LF_MAIL_ENABLED!=='1') process.env.LF_TEST_MAIL ??= '1';
const { sharedStore } = await import('../backend/shared.js');
const { seedDemoClass } = await import('./demo-class.mjs');
  // Chỉ gói chạy thử trên máy cá nhân mới bật bí danh cho tài khoản demo.
  if (!container && process.env.LF_HOSTED !== '1' && process.env.LF_LOCAL_ADMIN === '1') {
    process.env.LF_TEAM_LOGIN = '1';
    console.log('Đăng nhập quản trị trên máy này: admin / admin. Tắt bằng LF_LOCAL_ADMIN=0.');
  }
const store = sharedStore(dir);
const file = join(dir, 'team-password.txt');
try {
  if (!existsSync(file)) writeFileSync(file, randomBytes(12).toString('hex'), {flag:'wx',mode:0o600});
  const password = readFileSync(file,'utf8').trim();
  const demo = {};
  for (const [role,name] of [['student','Sinh viên Demo'],['teacher','Giảng viên Demo'],['admin','Quản trị Demo']]) {
    const email = role+'@linguaflow.test';
    try {
      demo[role] = await store.create({name,email,password},role);
    } catch (error) {
      if(error.status !== 409) throw error;
      const existing = await store.authenticate({email,password});
      if(existing.role !== role) throw Error('Sai vai trò demo: '+email);
      demo[role] = existing;
    }
    console.log(name, email);
  }
  if (await seedDemoClass(store, demo)) console.log('Đã tạo lớp mẫu cho giảng viên demo.');
  console.log('Tệp mật khẩu demo trên máy này:', file);
} finally {
  store.close();
}
const url = 'http://127.0.0.1:'+process.env.PORT+'/';
if (!container && !process.env.LF_NO_BROWSER) {
  const timer=setInterval(async()=>{
    try {
      const response=await fetch(url+'api/health');
      if(!response.ok) return;
      clearInterval(timer);
      const [cmd,...args]=process.platform==='win32' ? ['rundll32','url.dll,FileProtocolHandler',url] :
        [process.platform==='darwin'?'open':'xdg-open',url];
      spawn(cmd,args,{stdio:'ignore'}).on('error',()=>console.log('Mở '+url));
    } catch { /* Wait for the server to start. */ }
  },500);
  timer.unref();
}
console.log('Mở trình duyệt:',url);
await import('../server.js');
