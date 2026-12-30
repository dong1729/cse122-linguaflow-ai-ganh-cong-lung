// Kiểm tra máy chủ như khi chạy thật sau HTTPS: bộ nhớ đệm, nén, giới hạn đăng nhập, dữ liệu gửi sai.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {once} from "node:events";
import {spawn} from "node:child_process";
import {fileURLToPath} from "node:url";
import {brotliDecompressSync,gunzipSync} from "node:zlib";
import {sharedStore} from "../backend/shared.js";
import {clientAddress,limiter,report} from "../backend/operations.js";
import {encodingFor} from "../backend/static-files.js";

const root=fileURLToPath(new URL("../",import.meta.url));
const password="release-check-password";
// node:http keeps the raw bytes and headers that fetch would hide.
function call(base,path,{method="GET",headers={},body}={}){
  return new Promise((resolve,reject)=>{
    const req=http.request(base+path,{method,headers},res=>{
      const parts=[];
      res.on("data",part=>parts.push(part)).on("end",()=>resolve({status:res.statusCode,headers:res.headers,body:Buffer.concat(parts)}));
    });
    req.on("error",reject);
    req.end(body);
  });
}
async function serve(t,extra={}){
  const dir=fs.mkdtempSync(join(tmpdir(),"lf-ready-"));
  const store=sharedStore(dir);
  for(const role of ["student","teacher"])await store.create({name:"Demo "+role,email:role+"@example.test",password},role);
  store.close();
  const child=spawn(process.execPath,["server.js"],{cwd:root,stdio:["ignore","pipe","pipe"],
    env:{...process.env,VIDEO_DATA_DIR:dir,PORT:"0",HOST:"127.0.0.1",LF_HOSTED:"1",LF_SIGNUP_CODE:"release-invite",LF_AI_BASE_URL:"",LF_AI_KEY:"",...extra}});
  let errors="";child.stderr.on("data",part=>errors+=part);
  t.after(async()=>{if(child.exitCode===null){const done=once(child,"exit");child.kill();await done;}fs.rmSync(dir,{recursive:true,force:true});});
  const [line]=await once(child.stdout,"data");
  return {base:line.toString().match(/http:\/\/[\d.:]+/)[0],errors:()=>errors};
}
const login=(base,email,pass,address)=>call(base,"/api/auth/login",{method:"POST",
  headers:{"content-type":"application/json",...(address?{"x-forwarded-for":address}:{})},body:JSON.stringify({email,password:pass})});

test("Tệp tĩnh được nén, có ETag và chỉ giữ lâu khi địa chỉ có đúng mã nội dung",async t=>{
  const {base}=await serve(t);
  const page=await call(base,"/index.html",{headers:{"accept-encoding":"br"}});
  assert.equal(page.headers["cache-control"],"no-store");
  const html=brotliDecompressSync(page.body).toString();
  const {imports}=JSON.parse(html.match(/<script type="importmap">(.*?)<\/script>/)[1]);
  assert.ok(html.indexOf('type="importmap"')<html.indexOf('type="module"'),"Import map phải đứng trước mọi module");
  assert.match(imports["/js/ui.js"],/^\/js\/ui\.js\?v=[\w-]{16}$/);
  // Kịch bản mở trang giữ địa chỉ thường; nội dung theo tài khoản và đáp án không có trong bản đồ.
  for(const name of ["/js/main.js","/js/domain/grammar-course.js","/js/domain/exam-bank.js","/js/domain/placement-bank.js"])assert.equal(imports[name],undefined,name);
  assert.match(html,/href="css\/style\.css\?v=[\w-]{16}"/);

  const raw=fs.readFileSync(join(root,"js/ui.js"));
  const versioned=await call(base,imports["/js/ui.js"],{headers:{"accept-encoding":"gzip"}});
  assert.match(versioned.headers["cache-control"],/immutable/);
  assert.deepEqual(gunzipSync(versioned.body),raw);
  assert.ok(versioned.body.length<raw.length/2);
  for(const path of ["/js/ui.js","/js/ui.js?v=old"])
    assert.equal((await call(base,path)).headers["cache-control"],"no-cache",path);
  const again=await call(base,"/js/ui.js",{headers:{"if-none-match":versioned.headers.etag}});
  assert.equal(again.status,304);
  assert.equal(again.body.length,0);
  assert.equal((await call(base,"/js/domain/exam-bank.js")).status,404);
});

test("Nội dung theo tài khoản không dùng chung bộ nhớ đệm",async t=>{
  const {base}=await serve(t);
  const signed=await login(base,"student@example.test",password);
  const cookie=signed.headers["set-cookie"][0].split(";")[0];
  for(const path of ["/js/domain/grammar-course.js","/assets/data/db.json"]){
    const guest=await call(base,path),member=await call(base,path,{headers:{cookie}});
    assert.match(guest.headers["cache-control"],/^private, no-cache$/,path);
    assert.match(guest.headers.vary,/Cookie/);
    assert.notEqual(guest.headers.etag,member.headers.etag,path);
    // Đăng xuất rồi thì bản của học viên không được xác nhận lại là còn mới.
    assert.equal((await call(base,path,{headers:{"if-none-match":member.headers.etag}})).status,200);
    assert.equal((await call(base,path,{headers:{cookie,"if-none-match":member.headers.etag}})).status,304);
  }
});

test("Video và âm thanh mẫu trả đúng khoảng byte để Safari phát được",async t=>{
  const {base}=await serve(t);
  const path="/assets/video/lesson-1.mp4",file=fs.readFileSync(join(root,path));
  const part=await call(base,path,{headers:{range:"bytes=10-19"}});
  assert.equal(part.status,206);
  assert.equal(part.headers["content-range"],`bytes 10-19/${file.length}`);
  assert.deepEqual(part.body,file.subarray(10,20));
  assert.deepEqual((await call(base,path,{headers:{range:"bytes=-5"}})).body,file.subarray(-5));
  assert.equal((await call(base,path,{headers:{range:`bytes=${file.length}-`}})).status,416);
  assert.equal((await call(base,path)).body.length,file.length);
  const head=await call(base,path,{method:"HEAD"});
  assert.equal(Number(head.headers["content-length"]),file.length);
});

test("Một người đoán sai mật khẩu không khóa đăng nhập của cả lớp",async t=>{
  const {base}=await serve(t);
  for(let i=0;i<10;i++)assert.equal((await login(base,"student@example.test","wrong-password","203.0.113.7")).status,401);
  assert.equal((await login(base,"student@example.test",password,"203.0.113.7")).status,429);
  // Cùng mạng nhưng tài khoản khác, và cùng tài khoản từ mạng khác, vẫn vào được.
  assert.equal((await login(base,"teacher@example.test",password,"203.0.113.7")).status,200);
  assert.equal((await login(base,"student@example.test",password,"203.0.113.8")).status,200);
  // Phần khách tự khai trong X-Forwarded-For không đổi được địa chỉ do proxy ghi.
  assert.equal((await login(base,"student@example.test",password,"198.51.100.1, 203.0.113.7")).status,429);
});

test("Dữ liệu gửi sai nhận lỗi 400 hoặc 403, không thành lỗi máy chủ",async t=>{
  const {base,errors}=await serve(t);
  const signed=await login(base,"student@example.test",password);
  const headers={cookie:signed.headers["set-cookie"][0].split(";")[0],"content-type":"application/json"};
  for(const path of ["/api/video/sync","/api/studio","/api/studio/suggest","/api/coursework"])
    for(const body of ["null","1","{"])assert.equal((await call(base,path,{method:"POST",headers,body})).status,400,path+" "+body);
  assert.equal((await call(base,"/api/preferences",{method:"POST",headers:{...headers,origin:"null"},body:"{}"})).status,403);
  assert.equal(errors().includes('"level":"error"'),false,errors());
  const live=await call(base,"/api/health");
  assert.match(live.headers["strict-transport-security"],/max-age=\d+/);
});

test("Địa chỉ khách, bộ đếm và nhật ký lỗi",()=>{
  const req=(value,direct="10.0.0.2")=>({headers:{"x-forwarded-for":value},socket:{remoteAddress:direct}});
  assert.equal(clientAddress(req("203.0.113.9"),0),"10.0.0.2");
  assert.equal(clientAddress(req("1.1.1.1, 203.0.113.9"),1),"203.0.113.9");
  assert.equal(clientAddress(req("203.0.113.9, 10.0.0.1"),2),"203.0.113.9");
  for(const bad of [undefined,"","not-an-address"])assert.equal(clientAddress(req(bad),1),"10.0.0.2");
  let time=0;
  const limit=limiter(()=>time);
  assert.deepEqual([1,2,3].map(()=>limit.take("a",2,100)),[true,true,false]);
  limit.refund("a");
  assert.equal(limit.take("a",2,100),true);
  time=100;limit.prune();
  assert.equal(limit.size,0);
  const lines=[];
  report(new TypeError("học viên@example.test"),{getHeader:()=>"request-1"},line=>lines.push(line));
  assert.match(lines[0],/request-1.*TypeError.*release-ready/);
  assert.equal(lines[0].includes("example.test"),false);
  assert.equal(encodingFor("gzip, br;q=0"),"gzip");
  assert.equal(encodingFor("identity"),null);
});

test("Người tải video chậm không chặn người khác",async t=>{
  const {base}=await serve(t);
  const file=fs.readFileSync(join(root,"assets/video/lesson-1.mp4"));
  const invite="release-invite",made=await call(base,"/api/auth/register",{method:"POST",headers:{"content-type":"application/json"},
    body:JSON.stringify({name:"Demo second",email:"second@example.test",password,invite})});
  assert.equal(made.status,200);
  const cookie=res=>res.headers["set-cookie"][0].split(";")[0];
  const first=cookie(await login(base,"student@example.test",password)),second=cookie(made);
  if(!JSON.parse((await call(base,"/api/studio/status",{headers:{cookie:first}})).body).upload)return t.skip("Cần FFprobe");
  const headers=user=>({cookie:user,"content-type":"video/mp4","content-length":file.length});
  const slow=http.request(base+"/api/studio/upload?mode=manual",{method:"POST",headers:headers(first)});
  const answered=once(slow,"response");
  slow.write(file.subarray(0,1000));
  await new Promise(resolve=>setTimeout(resolve,150));
  const quick=await call(base,"/api/studio/upload?mode=manual",{method:"POST",headers:headers(second),body:file});
  assert.equal(quick.status,200,quick.body.toString());
  slow.end(file.subarray(1000));
  const [done]=await answered;
  done.resume();
  assert.equal(done.statusCode,200);
});
