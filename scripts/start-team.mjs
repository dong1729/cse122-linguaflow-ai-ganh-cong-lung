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
const dir = container ? '/data/team' : join(process.cwd(), 'local-data', 'team');
mkdirSync(dir, {recursive:true, mode:0o700});
process.env.VIDEO_DATA_DIR = dir;
process.env.HOST = container ? '0.0.0.0' : '127.0.0.1';
process.env.PORT ||= '5207';
if (!container) process.env.LF_VIDEO_TOOLS ||= join(process.cwd(),'local-data','video-tools');
const { sharedStore } = await import('../backend/shared.js');
const store = sharedStore(dir);
const file = join(dir, 'team-password.txt');
try {
  if (!existsSync(file)) writeFileSync(file, randomBytes(12).toString('hex'), {flag:'wx',mode:0o600});
  const password = readFileSync(file,'utf8').trim();
  for (const [role,name] of [['student','Sinh viên Demo'],['teacher','Giảng viên Demo'],['admin','Quản trị Demo']]) {
    const email = role+'@linguaflow.test';
    try {
      await store.create({name,email,password},role);
    } catch (error) {
      if(error.status !== 409) throw error;
      const existing = await store.authenticate({email,password});
      if(existing.role !== role) throw Error('Sai vai trò demo: '+email);
    }
    console.log(name, email);
  }
  console.log('Mật khẩu demo riêng trên máy này:', password);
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
