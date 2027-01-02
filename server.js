import {visibleCoursework,checkCoursework} from "./backend/course-access.js";
import {days,timeline} from "./js/domain/grammar-scenes.js";
import {course,trialLessons} from "./js/domain/grammar-course.js";
import {placementLines} from "./js/domain/placement-bank.js";
import {entry,approval,guestKey} from "./backend/entry.js";
import {header as wavHeader} from "./backend/recordings.js";
import {ai,aiStatus,configureAI,configureBackup,loadAI,hearSpeech} from "./backend/ai-provider.js";
import {taskFeature} from "./backend/ai-usage.js";
import {aiRoute} from "./backend/ai-routes.js";
import {headers,secure,measure,allowed,gated,ready,diagnostics,hosted,clientAddress,limiter,report} from "./backend/operations.js";
import {staticFiles,encodingFor,compress} from "./backend/static-files.js";
import { createStudio } from "./backend/studio.js";
import { promisify } from "node:util";
import { execFile } from "node:child_process";
const runFile = promisify(execFile);

import { sharedStore, fail } from "./backend/shared.js";
import http from "node:http";
import { readFile, mkdir, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(process.env.VIDEO_DATA_DIR || path.join(root, "local-data"));
const dataFile = path.join(dataDir, "video-learning.json");
const port = Number(process.env.PORT || 5179);
let state;
let writes = Promise.resolve();

const json = (res, status, value) => {
  const head = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", Vary: "Accept-Encoding" };
  const payload = Buffer.from(JSON.stringify(value) ?? "");
  const encoding = payload.length > 1400 ? encodingFor(res.req.headers["accept-encoding"]) : null;
  if (!encoding) {
    res.writeHead(status, head);
    return res.end(payload);
  }
  // Callers do not wait for this step, so it has to deal with its own failure.
  return compress(payload, encoding).then(packed => {
    if (res.destroyed) return;
    res.writeHead(status, { ...head, "Content-Encoding": encoding });
    res.end(packed);
  }).catch(() => res.destroy());
};

async function loadState() {
  try {
    const parsed = JSON.parse(await readFile(dataFile, "utf8"));
    if (parsed.version !== 1 || !Array.isArray(parsed.library) || !Array.isArray(parsed.progress)) throw Error("invalid data");
    return parsed;
  } catch (error) {
    if (error.code !== "ENOENT") throw new Error("Kho video trên máy chủ không hợp lệ; giữ nguyên tệp để kiểm tra.");
    await mkdir(dataDir, { recursive: true });
    const initial = { version: 1, library: [], progress: [] };
    await writeFile(dataFile, JSON.stringify(initial, null, 2), "utf8");
    return initial;
  }
}

// Validate and mutate a working copy; readers only see successful disk writes.
function updateVideoState(userId, mutate) {
  const result = writes.then(async () => {
    const next = structuredClone(state);
    mutate(next);
    const temp = `${dataFile}.tmp`;
    await writeFile(temp, JSON.stringify(next), "utf8"); // Compact: each second watched is one number.
    await rename(temp, dataFile);
    state = next;
    return currentFor(userId);
  });
  writes = result.catch(() => {});
  return result;
}

async function body(req) {
  let text = "";
  req.setEncoding("utf8");
  for await (const part of req) {
    text += part;
    if (text.length > 1_000_000) throw Object.assign(new Error("Nội dung gửi lên vượt quá giới hạn 1 MB."), { status: 413 });
  }
  let value;
  try { value = JSON.parse(text || "{}"); } catch { /* Reported below with the other invalid shapes. */ }
  // Every endpoint takes an object. Without this, a bare null fails later as a server error.
  if (!value || typeof value !== "object") throw Object.assign(new Error("Dữ liệu JSON không hợp lệ."), { status: 400 });
  return value;
}

function validUser(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) throw Object.assign(new Error("Tài khoản học chưa hợp lệ."), { status: 400 });
  return id;
}

function validYoutubeId(value) {
  return typeof value === "string" && /^[A-Za-z0-9_-]{11}$/.test(value);
}

function currentFor(userId) {
  return {
    library: state.library.filter((row) => row.studentId === userId),
    progress: state.progress.filter((row) => row.studentId === userId),
  };
}

function mergeRows(collection, incoming, userId, key) {
  if (!Array.isArray(incoming) || incoming.length > 500) throw Object.assign(new Error("Danh sách video vượt giới hạn."), { status: 400 });
  for (const row of incoming) {
    if (!row || Number(row.studentId) !== userId) continue;
    const index = collection.findIndex((saved) => saved.studentId === userId && saved[key] === row[key]);
    const safe = { ...row, studentId: userId };
    if (index < 0) collection.push(safe);
    else if (String(row.updatedAt || "") >= String(collection[index].updatedAt || "")) collection[index] = { ...collection[index], ...safe };
  }
}

function validateProgress(row, userId) {
  if (!row || Number(row.studentId) !== userId || !Number.isInteger(Number(row.lessonId)) || Number(row.lessonId) < 1)
    throw Object.assign(new Error("Bản ghi tiến độ không hợp lệ."), { status: 400 });
  const position = Number(row.position || 0);
  if (!Number.isFinite(position) || position < 0 || position > 7200) throw Object.assign(new Error("Vị trí video không hợp lệ."), { status: 400 });
  if (!Array.isArray(row.watchedSeconds) || row.watchedSeconds.length > 7200 || row.watchedSeconds.some((v) => !Number.isInteger(v) || v < 0 || v > 7200))
    throw Object.assign(new Error("Dữ liệu thời gian xem không hợp lệ."), { status: 400 });
  return { ...row, studentId: userId, lessonId: Number(row.lessonId), position, watchedSeconds: [...new Set(row.watchedSeconds)].sort((a, b) => a - b) };
}

const mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".ico": "image/x-icon", ".woff2":"font/woff2", ".wav":"audio/wav", ".gz":"application/gzip", ".mp4": "video/mp4", ".webm": "video/webm" };

const files = staticFiles(root, { fixed: hosted, mime });
const shared = sharedStore(dataDir);
loadAI(dataDir);
// Chỉ launcher của nhóm có tệp mật khẩu demo. Kho tài khoản và phiên vẫn xác thực như bình thường.
function localTeam(req) {
  return process.env.LF_TEAM_LOGIN === "1" && process.env.LF_LOCAL_ADMIN !== "0" &&
    process.env.LF_HOSTED !== "1" && process.env.LF_TEAM_CONTAINER !== "1" && !secure &&
    host === "127.0.0.1" && req.socket.remoteAddress === "127.0.0.1" &&
    ["localhost:", "127.0.0.1:"].some(prefix => req.headers.host === prefix + req.socket.localPort) &&
    !Object.keys(req.headers).some(h=>h==="forwarded"||h.startsWith("x-forwarded-"));
}
const studio = createStudio(dataDir,{body,json,
  removeProgress:(owner,id)=>updateVideoState(owner,next=>{
    next.progress=next.progress.filter(p=>p.studentId!==owner||p.lessonId!==id);
  })
});
const cookieName = "lf_session";
// A class often shares one school address: limit guesses per account, with a wider cap per address.
const attempts = limiter();
const attemptWindow = 10 * 60 * 1000;
setInterval(attempts.prune, attemptWindow).unref();
const cookie = (token, seconds) => `${cookieName}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${seconds}${secure ? "; Secure" : ""}`;
async function discover(channel) {
  if (typeof channel !== "string" || !channel.trim() || channel.length > 300) fail(400,"Thông tin kênh không hợp lệ.");
  let result;
  try {
    // Trên Windows "python3" chỉ là lối tắt mở Microsoft Store.
    const { stdout } = await runFile(process.platform==="win32"?"python":"python3",[path.join(root,"backend/youtube_feed.py"),channel],{timeout:20000});
    result=JSON.parse(stdout);
  } catch { fail(503,"Chưa đọc được kênh. Kiểm tra Python 3 và kết nối YouTube."); }
  if(result.error) fail(result.status,result.error);
  return result;
}
const server = http.createServer(async (req, res) => {
  headers(res);
  try {
    if (!URL.canParse(req.url, "http://localhost")) fail(400,"Liên kết không hợp lệ.");
    const url = new URL(req.url, "http://localhost");
    if(url.pathname.startsWith("/lingflow/"))url.pathname=url.pathname.slice(9);
    if (url.pathname.startsWith("/api/")) {
      measure(req,res,url.pathname);
      if (req.method==="GET" && url.pathname==="/api/health"){
        const ok=await ready(dataDir,shared,studio);
        return json(res,ok?200:503,{ok,service:"linguaflow-video-api",version:1});
      }
      const token = (req.headers.cookie || "").match(/(?:^|; *)lf_session=([a-f0-9]{64})(?:;|$)/)?.[1] || "";
      const user = shared.user(token);
      const expected=req.headers["x-lf-account"];
      if(expected && expected!==String(user?.id)){
        res.setHeader("X-LF-Session","changed");
        fail(user?409:401,"Phiên đăng nhập đã thay đổi. Hãy mở lại trang.");
      }
      if(req.method==="GET"&&url.pathname==="/api/catalog"){
        const rules=!user||user.role==="student"?shared.journey.caps(user):null;
        return json(res,200,visibleCoursework(shared.courses.publicCatalog(),rules));
      }
      function checkProvider(label){
        if((label||aiStatus().providers.some(p=>p.vendor!=="custom"))&&label!==aiStatus().provider)
          fail(503,"AI đã đổi hoặc tắt. Hãy dùng chế độ thủ công hoặc tải lại trang.");
      }
      function requireRole(...roles) {
        if (!user) fail(401,"Hãy đăng nhập để tiếp tục.");
        if (!roles.includes(user.role)) fail(403,"Tài khoản không có quyền thao tác.");
      }
      if (req.method !== "GET" && req.headers.origin && (!URL.canParse(req.headers.origin) || new URL(req.headers.origin).host !== req.headers.host))
        fail(403,"Nguồn yêu cầu không hợp lệ.");
      if(req.method==="POST" && url.pathname==="/api/pronunciation/recognize"){
        requireRole("student");
        if(!shared.journey.caps(user).pronunciation.allowed)fail(403,"Phát âm đang tạm khóa.");
        if(req.headers["x-lf-consent"]==="cloud-once"){
          checkProvider(req.headers["x-lf-provider"]);
          if(!aiStatus().voice)fail(503,"AI đang tắt. Hãy nghe lại hoặc tự gõ.");
          if(!attempts.take("voice:"+user.id,5,60000))fail(429,"Hãy đợi một phút hoặc tự đối chiếu.");
          const size=Number(req.headers["content-length"]);
          if(req.headers["content-type"]!=="application/octet-stream"||!Number.isInteger(size)||size%2||size<12800||size>960000)
            fail(422,"Cần bản thu 0,4–30 giây.");
          const chunks=[wavHeader(size)];
          for await(const chunk of req)chunks.push(chunk);
          const control=new AbortController();
          res.once("close",()=>control.abort());
          checkProvider(req.headers["x-lf-provider"]);
          return json(res,200,await shared.aiUsage.run(user,"voice",()=>hearSpeech(Buffer.concat(chunks),control.signal)));
        }
        if(hosted&&aiStatus().managed)fail(503,"Hãy nghe lại hoặc tự gõ.");
        return json(res,200,await studio.recognize(req,user.id));
      }
      if(req.method==="POST" && url.pathname==="/api/recordings"){
        requireRole("student");
        if(!shared.journey.caps(user).speaking.allowed)fail(403,"Luyện nói đang tạm khóa.");
        return json(res,201,await shared.courses.speech.upload(req,user,Number(url.searchParams.get("assignment"))));
      }
      const recording=/^\/api\/recordings\/([a-f0-9]{40})$/.exec(url.pathname);
      if(recording&&["HEAD","GET","DELETE"].includes(req.method)){
        requireRole("student","teacher");
        if(user.role==="student"&&!shared.journey.caps(user).speaking.allowed&&req.method!=="DELETE")fail(403,"Luyện nói đang tạm khóa.");
        return shared.courses.speech.serve(req,res,user,recording[1]);
      }
      if (["POST","PATCH"].includes(req.method) && url.pathname !== "/api/studio/upload" && req.headers["content-type"]?.split(";")[0] !== "application/json")
        fail(415,"Hãy gửi dữ liệu JSON.");
      if(req.method==="GET" && url.pathname==="/api/announcement") return json(res,200,shared.announcement());
      if(["GET","POST"].includes(req.method) && url.pathname==="/api/admin/announcement"){
        requireRole("admin");
        return json(res,200,shared.announcement(user,req.method==="POST"?await body(req):undefined));
      }
      if(url.pathname==="/api/admin/ai"){
        requireRole("admin");
        if(req.method==="GET")return json(res,200,aiStatus());
        if(req.method!=="POST")fail(405,"Thao tác không hợp lệ.");
        const data=await body(req);
        if(["enable","backup-enable"].includes(data?.action)&&!attempts.take("ai-settings:"+user.id,6,60000))fail(429,"Hãy thử lại sau một phút.");
        const saved=await (["backup-enable","backup-remove"].includes(data?.action)?configureBackup:configureAI)(data);
        shared.audit(user.id,"ai.provider",null,{action:data.action,vendor:saved.vendor});
        return json(res,200,saved);
      }
      const trialProvider=()=>(process.env.LF_TRIAL_AI==="1"||aiStatus().managed&&process.env.LF_TRIAL_AI!=="0")&&ai.credential()?ai.label:null;
      if(req.method==="POST"&&url.pathname==="/api/trial/coach"){
        if(!trialProvider())fail(503,"AI học thử đang tắt. Bạn vẫn có thể luyện với bài mẫu.");
        // Clearing cookies makes a new guest, so the paid AI quota is also limited per address.
        if(!attempts.take("trial:"+clientAddress(req),30,3600000))fail(429,"Đã dùng hết lượt thử AI trong giờ này. Hãy thử lại sau.");
        const guest=guestKey(req,res),d=await body(req);
        checkProvider(d.provider);
        const {coach}=await import("./backend/coach.js");
        const control=new AbortController();
        res.once("close",()=>control.abort());
        const out=await shared.journey.suggest(guest,d,async payload=>{
          const result=await shared.aiUsage.run(null,"trial",()=>coach({id:"guest-"+guest,role:"student"},payload,control.signal));
          if(control.signal.aborted)fail(409,"Đã hủy yêu cầu.");
          return result;
        });
        return json(res,200,{...out,provider:trialProvider()});
      }
      if(req.method==="POST"&&url.pathname==="/api/trial/notebook"){
        const notebook=await body(req);
        if(!notebook)fail(400,"Thiếu thay đổi.");
        return json(res,200,{...shared.journey.trial(guestKey(req,res),{notebook}),provider:trialProvider()});
      }
      if(["GET","POST","PATCH"].includes(req.method) && ["/api/me/capabilities","/api/trial/usage","/api/admin/features","/api/me/tours"].includes(url.pathname)){
        const data=req.method==="GET"?null:await body(req);
        if(url.pathname==="/api/admin/features")return json(res,200,shared.journey.config(user,data));
        if(url.pathname==="/api/me/tours")return json(res,200,shared.journey.tours(user,data));
        if(url.pathname==="/api/me/capabilities"&&user)return json(res,200,{features:shared.journey.caps(user)});
        return json(res,200,{...shared.journey.trial(guestKey(req,res),data),provider:trialProvider()});
      }
      if(user?.role==="student"){
        const feature=({rewards:"rewards",exams:"exams",recordings:"speaking",studio:"video",video:"video",library:"video"})[url.pathname.split("/")[2]];
        if(feature){
          const rule=shared.journey.caps(user)[feature];
          if(!rule.allowed&&!(rule.mode==="view"&&req.method==="GET"))fail(403,rule.message||"Tính năng này đang tạm khóa.");
        }
      }
      if(url.pathname==="/api/admin/tours"&&["GET","POST"].includes(req.method)){
        requireRole("admin");
        const data=req.method==="POST"?await body(req):null;
        if(req.method==="POST"&&!data)fail(400,"Thiếu thay đổi.");
        return json(res,200,shared.journey.editTour(user,url.searchParams.get("page"),data));
      }
      if(url.pathname==="/api/reader"&&["POST","GET"].includes(req.method)){
        requireRole("admin","student");
        const data=req.method==="POST"?await body(req):null;
        const rule=user.role==="student"?shared.journey.caps(user).reading:null;
        if(rule&&!rule.allowed&&!(rule.mode==="view"&&!data))fail(403,rule.message||"Luyện đọc đang tạm khóa.");
        return json(res,200,{...shared.reader(user,data),readOnly:rule?.mode==="view"});
      }
      if(req.method==="GET"&&url.pathname==="/api/grammar/groups"){
        requireRole("admin","teacher");
        return json(res,200,shared.classPractice(user));
      }
      if(url.pathname==="/api/grammar/attempts"&&["GET","POST"].includes(req.method)){
        requireRole("student");
        const rule=shared.journey.caps(user).grammar;
        if(!rule.allowed&&!(rule.mode==="view"&&req.method==="GET"))fail(403,rule.message||"Tính năng tạm đóng.");
        return json(res,200,shared.grammar(user,req.method==="GET"?null:await body(req)));
      }
      if(req.method==="GET"&&url.pathname==="/api/placement/audio"){
        const track=url.searchParams.get("test")==="1"?"test":shared.exam.handle(guestKey(req,res),"load")?.question?.track;
        if(!track)fail(404,"Chưa có đoạn nghe.");
        const {placementClip}=await import("./backend/device-voice.js");
        const audio=await placementClip(track,placementLines[track]);
        res.writeHead(200,{"Content-Type":"audio/wav","Cache-Control":"private, no-store","Content-Length":audio.length});
        return res.end(audio);
      }
      if(/^\/api\/(?:applications|reviews|placement|auth\/(?:activate|resend-activation))(?:\/|$)/.test(url.pathname)){
        const response=await entry(req,res,url,shared,user,body);
        if(req.method==="POST")shared.admit.flush().catch(()=>{});
        return json(res,200,response);
      }
      if (/^\/api\/studio(?:\/|$)/.test(url.pathname)) {
        requireRole("student");
        if(url.pathname==="/api/studio/suggest")checkProvider(req.headers["x-lf-provider"]);
        if(url.pathname==="/api/studio/suggest")return await shared.aiUsage.run(user,"studio",()=>studio(req,res,url,user.id));
        return await studio(req,res,url,user.id);
      }
      if (req.method === "GET" && url.pathname === "/api/auth/session") return json(res,200,{user});
      if (req.method === "POST" && ["/api/auth/login","/api/auth/register"].includes(url.pathname)) {
        const data = await body(req);
        if (!data || typeof data !== "object") fail(400,"Thông tin tài khoản không hợp lệ.");
        const signingIn = url.pathname.endsWith("/login");
        const address = clientAddress(req);
        const limits = signingIn ?
          [["login:"+address,150],["login:"+address+":"+String(data.email).trim().toLowerCase().slice(0,120),10]] :
          [["register:"+address,25]];
        for (const [key,max] of limits)
          if (!attempts.take(key,max,attemptWindow)) fail(429,"Đã thử quá nhiều lần. Vui lòng thử lại sau 10 phút.");
        if(!signingIn && approval)fail(403,"Hoàn tất kiểm tra trình độ và gửi hồ sơ trước.");
        if(!signingIn && !allowed(data.invite))fail(403,"Mã mời không chính xác. Hãy hỏi người tổ chức.");
        const demo = signingIn && localTeam(req) && data.email === "admin" && data.password === "admin";
        const credentials = demo ? {email:"admin@linguaflow.test",password:(await readFile(path.join(dataDir,"team-password.txt"),"utf8")).trim()} : data;
        const account = signingIn ? await shared.authenticate(credentials) : await shared.create(data).catch(error=>{
          if(error.status===409)fail(400,"Không thể đăng ký với thông tin này. Hãy kiểm tra lại hoặc đăng nhập.");
          throw error;
        });
        if (demo && account.role !== "admin") fail(403,"Tài khoản demo đã thay đổi vai trò.");
        // Classmates who join together with a valid invitation do not use up each other's attempts.
        if (signingIn || gated) for (const [key] of limits) attempts.refund(key);
        shared.end(token);
        res.setHeader("Set-Cookie",cookie(shared.start(account.id),28800));
        return json(res,200,{user:account});
      }
      if (req.method === "POST" && url.pathname === "/api/auth/logout") {
        shared.end(token); res.setHeader("Set-Cookie",cookie("",0)); return json(res,200,{ok:true});
      }
      // Quản trị tài khoản: vai trò lấy từ phiên server, không tin dữ liệu client.
      if(url.pathname.startsWith("/api/admin/packages/")){
        requireRole("admin");
        const action=url.pathname.split("/").at(-1);
        if(req.method!==(action==="list"?"GET":"POST"))fail(405,"Phương thức không hợp lệ.");
        return json(res,200,shared.store.manage(user,action,action==="list"?null:await body(req)));
      }
      if(req.method==="GET"&&url.pathname==="/api/admin/admission-stats"){
        requireRole("admin");
        return json(res,200,shared.admissionStats(user,url.searchParams));
      }
      if (url.pathname === "/api/admin/users") {
        requireRole("admin");
        if (req.method === "POST") {
          const saved = await shared.saveAccount(user, await body(req));
          return json(res, 200, {user: saved, users: shared.accounts()});
        }
        if (req.method === "GET") return json(res, 200, {users: shared.accounts()});
      }
      if (req.method === "GET" && url.pathname === "/api/admin/audit") {
        requireRole("admin");
        const account = url.searchParams.has("account") ? Number(url.searchParams.get("account")) : null;
        if (account !== null && !Number.isSafeInteger(account)) fail(400,"Mã tài khoản không hợp lệ.");
        return json(res, 200, {entries: shared.auditLog(url.searchParams.get("limit"), account)});
      }
      if(url.pathname==="/api/voice"&&req.method==="GET"){
        requireRole("student");
        const voice=await import("./backend/device-voice.js");
        if(!url.searchParams.has("line"))return json(res,200,{device:voice.available,engine:voice.engine});
        const audio=await voice.clip(Number(url.searchParams.get("line")),url.searchParams.get("accent"));
        res.writeHead(200,{"Content-Type":"audio/wav","Cache-Control":"private, no-store","Content-Length":audio.length});
        return res.end(audio);
      }
      if(url.pathname==="/api/rewards" && ["GET","POST"].includes(req.method)) {
        requireRole("student");
        const data=req.method==="POST"?shared.wallet.act(user.id,await body(req)):shared.wallet.snapshot(user.id,url.searchParams.get('before'));
        return json(res,200,data);
      }
      if (url.pathname==="/api/exams" && ["GET","POST"].includes(req.method)) {
        requireRole("student");
        return json(res,200,shared.exams(user.id,req.method==="POST"?await body(req):null));
      }
      if (["/api/preferences","/api/me/preferences"].includes(url.pathname) && ["GET","POST"].includes(req.method)) {
        requireRole("student");
        return json(res,200,req.method==="POST" ? shared.preferences.save(user.id,await body(req)) : shared.preferences.read(user.id));
      }
      if (req.method==="POST" && url.pathname==="/api/coach") {
        requireRole("student","teacher");
        const {coach}=await import("./backend/coach.js");
        const control=new AbortController();
        res.once("close",()=>control.abort());
        const d=await body(req);
        checkProvider(d.provider);
        if(user.role==="student"&&!shared.journey.caps(user)[({writing:"writing",draft:"writing",pronunciation:"pronunciation",vocab:"cards",explain:"quiz",next:"planner"})[d?.task]||"chat"].allowed)fail(403,"Tính năng này đang tạm khóa.");
        return json(res,200,await shared.aiUsage.run(user,taskFeature(d?.task),()=>coach(user,d,control.signal)));
      }
      if(url.pathname==="/api/ai"||url.pathname.startsWith("/api/ai/")){
        requireRole("student","teacher","admin");
        const control=new AbortController();
        res.once("close",()=>control.abort());
        return json(res,200,await aiRoute(req,url,{shared,user,body,attempts,signal:control.signal}));
      }
      if(url.pathname==="/api/grammar/curriculum"){
        requireRole("student","teacher","admin");
        if(!["GET","POST"].includes(req.method)) fail(405,"Phương thức không hỗ trợ.");
        const rule=user.role==="student"?shared.journey.caps(user).grammar:null;
        if(rule&&!rule.allowed&&!(rule.mode==="view"&&req.method==="GET"))fail(403,rule.message||"Ngữ pháp đang tạm đóng.");
        const input=req.method==="POST"?await body(req):undefined;
        const current=shared.user(token);
        if(!current||current.role!==user.role)fail(403,"Phiên đăng nhập đã thay đổi.");
        return json(res,200,shared.curriculum(current,input,rule?.mode==="view",Number(url.searchParams.get("rev"))));
      }
      if (url.pathname === "/api/coursework") {
        requireRole("student","teacher","admin");
        const input=req.method==="POST"?await body(req):null;
        const rules=user.role==="student"?shared.journey.caps(user):null;
        if(req.method==="POST"){
          if(rules)checkCoursework(input?.operations,rules);
          shared.courses.write(user,input?.operations);
        }
        return json(res,200,visibleCoursework(shared.courses.snapshot(user),rules));
      }
      if (req.method === "GET" && url.pathname === "/api/library") {
        requireRole("teacher","admin","student"); return json(res,200,shared.library());
      }
      if (url.pathname.startsWith("/api/sources") || url.pathname === "/api/youtube/channel") {
        requireRole("teacher","admin");
        if (req.method==="GET" && url.pathname==="/api/youtube/channel") return json(res,200,await discover(url.searchParams.get("channel")));
        if (req.method==="GET" && url.pathname==="/api/sources") return json(res,200,shared.manage());
        if (req.method==="POST" && url.pathname==="/api/sources/import") {
          const {channel,sourceId}=await body(req);
          const feed=await discover(channel);
          try { shared.import(feed,sourceId); } catch(e) { if (e.code) throw e; fail(409,e.message); }
          return json(res,200,{name:feed.name,count:feed.videos.length});
        }
        if(req.method==="POST" && url.pathname==="/api/sources/edit") {
          try { shared.edit(await body(req)); } catch(e) { if (e.status || e.code) throw e; fail(400,e.message); }
          return json(res,200,{ok:true});
        }
      }
      if (req.method==="GET" && url.pathname==="/api/admin/system"){
        requireRole("admin");
        return json(res,200,await diagnostics(dataDir,shared,studio));
      }
      if (req.method === "POST" && url.pathname === "/api/video/sync") {
        requireRole("student");
        const data = await body(req);
        const userId = validUser(data.userId);
        if (userId !== user.id) fail(403,"Sai chủ sở hữu dữ liệu.");
        const library = data.library ?? [];
        const progress = data.progress ?? [];
        if (!Array.isArray(library) || !Array.isArray(progress) || library.length > 500 || progress.length > 500)
          throw Object.assign(new Error("Danh sách video vượt giới hạn."), { status: 400 });
        for (const row of library) {
          if (!row || !validYoutubeId(row.youtubeId) || typeof row.title !== "string" || !row.title.trim() || row.title.length > 120)
            throw Object.assign(new Error("Thông tin video YouTube không hợp lệ."), { status: 400 });
          row.studentId = userId;
        }
        const checked = progress.map(row => validateProgress(row, userId))
          .filter(row=>row.lessonId<2000000000||studio.owns(userId,row.lessonId));
        const saved = await updateVideoState(userId, next => {
          mergeRows(next.library, library, userId, "youtubeId");
          mergeRows(next.progress, checked, userId, "lessonId");
        });
        return json(res, 200, saved);
      }
      const removeMatch = url.pathname.match(/^\/api\/video\/library\/([A-Za-z0-9_-]{11})$/);
      if (req.method === "DELETE" && removeMatch) {
        requireRole("student");
        const userId = validUser(url.searchParams.get("userId"));
        if (userId !== user.id) fail(403,"Sai chủ sở hữu dữ liệu.");
        const saved = await updateVideoState(userId, next => {
          next.library = next.library.filter(row => !(row.studentId === userId && row.youtubeId === removeMatch[1]));
        });
        return json(res, 200, saved);
      }
      return json(res, 404, { error: "Không tìm thấy API." });
    }

    if (!new Set(["GET", "HEAD"]).has(req.method)) return json(res, 405, { error: "Phương thức không hỗ trợ." });
    let pathname = decodeURIComponent(url.pathname);
    if (pathname === "/") pathname = "/index.html";
    let file = path.resolve(root, `.${pathname}`);
    if (!file.startsWith(`${root}${path.sep}`)) return json(res, 403, { error: "Đường dẫn không hợp lệ." });
    if (file.startsWith(path.join(root,"local-data")+path.sep) || file === dataDir || file.startsWith(`${dataDir}${path.sep}`) || [".git", ".aws", ".codex", ".agents"].some((name) => file.includes(`${path.sep}${name}${path.sep}`)) || path.basename(file).startsWith(".env"))
      return json(res, 404, { error: "Không tìm thấy tệp." });
    // Windows trả "pages\\x.html"; chuẩn hóa về "/" để danh sách cho phép bên dưới khớp trên mọi hệ điều hành.
    const relative = path.relative(root,file).split(path.sep).join("/");
    if(["js/domain/exam-bank.js","js/domain/placement-bank.js"].includes(relative.toLowerCase()))return json(res,404,{error:"Không tìm thấy tệp."});
    const permitted=/^(index\.html|404\.html|db\.json|(?:css|assets|js|pages)\/.+)$/.test(relative);
    const lower=relative.toLowerCase();
    const isSeed=["db.json","assets/data/db.json"].includes(lower);
    const isCourse=["js/domain/grammar-course.js","js/domain/grammar-scenes.js"].includes(lower);
    if(permitted&&!isSeed&&!isCourse&&!lower.endsWith(".html"))try{
      return await files.sendFile(req,res,relative,url.searchParams.get("v"));
    }catch(e){if(!["ENOTDIR","ENOENT","EISDIR"].includes(e.code))throw e;}
    let contents,code=200;
    if(permitted)try{contents=await readFile(file);}
    catch(e){if(!["ENOTDIR","ENOENT","EISDIR"].includes(e.code))throw e;}
    if(!contents){
      if(!req.headers.accept?.includes("text/html"))return json(res,404,{error:"Không tìm thấy tệp."});
      code=404;
      file=path.join(root,"404.html");
      contents=await readFile(file);
    }
    // Keep the full seed inside the service. Public pages need only sample material.
    if(isSeed&&code===200){
      const token=(req.headers.cookie||"").match(/(?:^|; *)lf_session=([a-f0-9]{64})(?:;|$)/)?.[1]||"";
      const seed=JSON.parse(contents.toString());
      for(const k of ["users","assignments","submissions","quizResults","progressLogs","cardReviews","reviewPlans","personalWords","drafts","videoProgress"])seed[k]=[];
      const member=shared.user(token);
      if(!member){
        seed.quizzes=seed.quizzes.slice(0,1);
        seed.listeningLessons=seed.listeningLessons.slice(0,1);
        seed.vocabSets=seed.vocabSets.slice(0,1);
        seed.flashcards=seed.flashcards.filter(c=>c.setId===seed.vocabSets[0]?.id).slice(0,10);
        seed.videoLessons=seed.videoLessons.slice(0,2);
        seed.videoRecommendations=[];
      }
      for(const k of ["quizzes","listeningLessons","vocabSets","flashcards","videoLessons"])for(const item of seed[k]){
        delete item.ownerId;delete item.teacherId;
      }
      if(!member||member.role==="student")visibleCoursework(seed,shared.journey.caps(member));
      return await files.sendGenerated(req,res,JSON.stringify(seed),mime[".json"]);
    }
    if(isCourse&&code===200){
      const session=(req.headers.cookie||"").match(/(?:^|; *)lf_session=([a-f0-9]{64})(?:;|$)/)?.[1]||"";
      const member=shared.user(session);
      if(!member||member.role==="student"&&["off","maintenance"].includes(shared.journey.caps(member).grammar?.mode)){
        const open=!member&&!["off","maintenance"].includes(shared.journey.caps(null).grammar.mode);
        const samples=JSON.stringify(open?course.filter(item=>trialLessons.includes(item.id)):[]);
        contents=lower.endsWith("course.js")?
          `export const course=${samples};export const trialLessons=${JSON.stringify(trialLessons)};`:
          `export const lessons=${samples};export const days=${JSON.stringify(days)};export ${timeline.toString()}`;
      }
      return await files.sendGenerated(req,res,contents,mime[".js"]);
    }
    let head="";
    if (file.endsWith(".html")) {
      const base=req.url.startsWith("/lingflow/")?"/lingflow":"";
      ({html:contents,head}=await files.versionPage(contents.toString(),path.relative(root,file).split(path.sep).join("/"),base));
      if(process.env.LF_LIVE_PREVIEW==="1"&&process.env.LF_HOSTED!=="1"&&process.env.HOST==="127.0.0.1"&&req.socket.remoteAddress==="127.0.0.1"){
        contents=contents.toString().replace("<head>",'<head><script defer src="/js/live-preview.js"></script>');
      }
      const notice=shared.announcement();
      const basePath=req.url.startsWith("/lingflow/")?"/lingflow":"";
      if (notice.enabled || relative.endsWith("admin-config.html")) {
        const payload=encodeURIComponent(JSON.stringify(notice));
        contents=contents.toString().replace("<head>", `<head><link rel="stylesheet" href="${basePath}/css/notice.css"><script type="module" src="${basePath}/js/announcement.js" data-notice="${payload}"></script>`);
      }
      if(process.env.LF_TEMP_CLASSROOM==="1") {
        contents=contents.toString().replace("<head>",'<head><meta name="lf-temporary" content="1">');
      }
      if(localTeam(req)) contents=contents.toString().replace("<head>",'<head><meta name="lf-local-demo" content="1">');
      const token = (req.headers.cookie || "").match(/(?:^|; *)lf_session=([a-f0-9]{64})(?:;|$)/)?.[1] || "";
      const student=shared.user(token);
      if(student){
        const prefix=req.url.startsWith("/lingflow/")?"/lingflow":"";
        contents=contents.toString().replace("<head>", `<head><script src="${prefix}/js/session-guard.js" data-account="${student.id}"></script>`);
      }
      if(student?.role==="student"){
      const blocked=Object.entries(shared.journey.caps(student)).filter(([,r])=>["off","maintenance"].includes(r.mode)).map(([k])=>k);
      contents=contents.toString().replace("<head>",'<head><meta name="lf-blocked" content="'+blocked.join(",")+'">');
      const profile=encodeURIComponent(JSON.stringify({id:student.id,name:student.name,level:student.level,role:student.role,preferences:shared.preferences.read(student.id)}));
      contents=contents.toString().replace("<head>", `<head><meta name="lf-clock" content="${Date.now()}"><meta name="lf-member" content="${profile}">`);
      }
    }
    contents=contents.toString().replace("<head>",()=>'<head>'+head+'<meta name="linguaflow-backend" content="shared"><meta name="lf-ai" content="'+(aiStatus().provider||"")+'"><meta name="lf-voice" content="'+(aiStatus().voice?"cloud":hosted||aiStatus().managed?"manual":"local")+'">'+(approval?'<meta name="lf-approval" content="1">':"")+(gated?'<meta name="lf-invite" content="1">':""));
    await files.sendPage(req,res,contents,code);
  } catch (error) {
    if(res.headersSent||res.destroyed)return res.destroy();
    const status=error.status || (error.code==="ENOENT"?404:error instanceof URIError?400:500);
    if(status>=500&&!error.status)report(error,res);
    json(res,status,{error:error.status?error.message:status===404?"Không tìm thấy tệp.":status===400?"Liên kết không hợp lệ.":"Máy chủ đang bận. Vui lòng thử lại."});
  }
});

const mailTimer=setInterval(()=>shared.admit.flush().catch(()=>{}),30000);
mailTimer.unref();
server.once("close",()=>{clearInterval(mailTimer);studio.close();shared.close();});
for (const signal of ["SIGTERM","SIGINT"]) process.once(signal,()=>{
  server.close();
  server.closeIdleConnections();
});
// The studio page waits six minutes for a 100 MB upload. Node would cut it off after five.
server.requestTimeout = 370000;
state = await loadState();
const host = process.env.HOST || "127.0.0.1";
server.listen(port, host, () => console.log(`LinguaFlow: http://${host}:${server.address().port}`));
