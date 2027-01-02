import {aiUsage} from "./ai-usage.js";
import {aiStore} from "./ai-store.js";
import {reader} from "./reader.js";
import {admissionStats} from "./admission-stats.js";
import {packages} from "./packages.js";
import {grammarStore,classPractice} from "./grammar.js";
import {journey} from "./journey.js";
import {placement} from "./placement.js";
import {admissions} from "./admissions.js";
import {exams} from "./exams.js";
import {preferences} from "./preferences.js";
import { wallet } from "./wallet.js";
import { coursework } from "./coursework.js";
import { DatabaseSync } from "node:sqlite";
import { randomBytes, scrypt, createHash, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { applySourcePolicy, importChannelFeed, seedContentSources, validateSourceDraft, sourceStatuses } from "../js/domain/content-sources.js";
import { youtubeVideoId } from "../js/domain/video.js";

const hash = promisify(scrypt);
const digest = token => createHash("sha256").update(token).digest("hex");
export function fail(status, message) { throw Object.assign(new Error(message), {status}); }
const profile = ({id, name, email, role, level, status}) => ({id, name, email, role, level, status: status || "active"});
export const ROLES = ["student", "teacher", "admin"];
export const ACCOUNT_STATUSES = ["active", "disabled", "archived"];
const LEVELS = ["A1","A2","B1","B2","C1","C2"];

export function sharedStore(dir) {
  mkdirSync(dir, { recursive:true, mode:0o700 });
  const db = new DatabaseSync(path.join(dir, "shared.sqlite"));
  db.exec(`PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS accounts(id INTEGER PRIMARY KEY, email TEXT UNIQUE, name TEXT, role TEXT, level TEXT, salt TEXT, password_hash TEXT);
    CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY, user_id INTEGER, expires INTEGER);
    CREATE TABLE IF NOT EXISTS catalog(id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL);`);
  // Migration có đánh số (PRAGMA user_version). v1: trạng thái tài khoản + nhật ký quản trị.
  // Chỉ THÊM cột/bảng, không xóa dữ liệu cũ; tài khoản cũ mặc định "active".
  if (db.prepare("PRAGMA user_version").get().user_version < 1) {
    db.exec("BEGIN IMMEDIATE");
    try {
      const columns = db.prepare("PRAGMA table_info(accounts)").all().map(c => c.name);
      if (!columns.includes("status")) db.exec("ALTER TABLE accounts ADD COLUMN status TEXT NOT NULL DEFAULT 'active'");
      db.exec(`CREATE TABLE IF NOT EXISTS audit_log(id INTEGER PRIMARY KEY, at TEXT NOT NULL, actor_id INTEGER, action TEXT NOT NULL, target_id INTEGER, detail TEXT);
        CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
        PRAGMA user_version=1;`);
      db.exec("COMMIT");
    } catch (e) { db.exec("ROLLBACK"); throw e; }
  }
  const audit = (actorId, action, targetId, detail) =>
    db.prepare("INSERT INTO audit_log(at,actor_id,action,target_id,detail) VALUES(?,?,?,?,?)")
      .run(new Date().toISOString(), actorId ?? null, action, targetId ?? null, JSON.stringify(detail || {}));
  db.exec("CREATE TABLE IF NOT EXISTS site_notice(id INTEGER PRIMARY KEY CHECK(id=1),enabled INTEGER NOT NULL,title TEXT NOT NULL,body TEXT NOT NULL,revision INTEGER NOT NULL)");
  db.prepare("INSERT OR IGNORE INTO site_notice VALUES(1,?,?,?,1)").run(
    process.env.LF_TEAM_LOGIN==="1" ? 1 : 0, "Chào mừng bạn đến với LinguaFlow!",
    "Hôm nay, hãy thử nghe một đoạn hội thoại ngắn và lưu ba từ mới vào bộ thẻ của bạn.");
  function announcement(actor, draft) {
    if(actor && actor.role!=="admin" || !actor && draft!==undefined) fail(403,"Chỉ quản trị viên có thể chỉnh sửa.");
    if (draft!==undefined) {
      if(typeof draft?.enabled!=="boolean" || typeof draft.title!=="string" || typeof draft.body!=="string" ||
          !Number.isSafeInteger(draft.revision)) fail(400,"Dữ liệu thông báo không hợp lệ.");
      const title=draft.title.trim(), body=draft.body.trim();
      if(title.length>100 || body.length>1000 || (draft.enabled && (!title || !body)))
        fail(400,"Cần tiêu đề tối đa 100 ký tự và nội dung tối đa 1.000 ký tự khi bật.");
      db.exec("BEGIN IMMEDIATE");
      try {
        const result=db.prepare("UPDATE site_notice SET enabled=?,title=?,body=?,revision=revision+1 WHERE id=1 AND revision=?")
          .run(Number(draft.enabled),title,body,draft.revision);
        if(!result.changes)fail(409,"Thông báo đã thay đổi. Sao chép bản nháp rồi tải lại trang.");
        audit(actor.id,"notice.save",1,{enabled:draft.enabled,revision:draft.revision+1});
        db.exec("COMMIT");
      } catch(e) {db.exec("ROLLBACK");throw e;}
    }
    const row=db.prepare("SELECT title,body,enabled,revision FROM site_notice WHERE id=1").get();
    return actor || row.enabled ? {...row,enabled:Boolean(row.enabled)} : {enabled:false};
  }
  const snapshot = JSON.parse(readFileSync(new URL("../assets/data/studee-video-recommendations.json", import.meta.url)));
  if (!db.prepare("SELECT id FROM catalog").get()) {
    const initial = seedContentSources({videoRecommendations:snapshot});
    db.prepare("INSERT OR IGNORE INTO catalog VALUES(1,?)").run(JSON.stringify(initial));
  }
  const read = () => JSON.parse(db.prepare("SELECT data FROM catalog").get().data);
  function change(fn) {
    db.exec("BEGIN IMMEDIATE");
    try {
      const state = read();
      function put(entity, values) {
        const rows = state[entity];
        const row = rows.find(r => r.id === values.id || r.key === values.key);
        const now = new Date().toISOString();
        if (row) return Object.assign(row, values, {updatedAt:now});
        const added = {...values, id: Math.max(0,...rows.map(r=>r.id))+1, createdAt:now, updatedAt:now};
        rows.push(added);
        return added;
      }
      fn(state,put);
      db.prepare("UPDATE catalog SET data=? WHERE id=1").run(JSON.stringify(state));
      db.exec("COMMIT");
    } catch(e) { db.exec("ROLLBACK"); throw e; }
  }
  async function create(data, role="student") {
    const name = String(data.name || "").trim(), email = String(data.email || "").trim().toLowerCase();
    const password = data.password;
    if (name.length<2 || name.length>70 || email.length>120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        typeof password !== "string" || password.length<10 || password.length>200) fail(400,"Kiểm tra tên, email và mật khẩu (10–200 ký tự).");
    const salt=randomBytes(16).toString("hex"), derived=await hash(password,salt,64);
    if (!ROLES.includes(role)) fail(400,"Vai trò không hợp lệ.");
    const level = LEVELS.includes(data.level) ? data.level : "B1";
    const result=db.prepare("INSERT OR IGNORE INTO accounts(id,email,name,role,level,salt,password_hash,status) SELECT MAX(100000,COALESCE(MAX(id),0))+1,?,?,?,?,?,?,'active' FROM accounts")
      .run(email,name,role,level,salt,derived.toString("hex"));
    if (!result.changes) fail(409,"Email đã được đăng ký.");
    return profile({id:Number(result.lastInsertRowid),name,email,role,level});
  }
  const accountRow = id => db.prepare("SELECT id,name,email,role,level,status FROM accounts WHERE id=?").get(id);
  // Tài khoản đã có bài giao/bài nộp/học liệu thì không đổi vai trò (giữ lịch sử đúng nghĩa).
  function hasHistory(id) {
    const s = JSON.parse(db.prepare("SELECT data FROM coursework").get()?.data || "{}");
    if(db.prepare("SELECT 1 FROM grammar_private WHERE student=? LIMIT 1").get(id)
       ||db.prepare("SELECT 1 FROM grammar_attempts WHERE student=? LIMIT 1").get(id)
       ||JSON.parse(db.prepare("SELECT content FROM grammar_catalog WHERE id=1").get().content).some(g=>g.owner===id))return true;
    return !!db.prepare("SELECT 1 FROM learning_records WHERE student=? LIMIT 1").get(id) || (s.assignments||[]).some(a => a.teacherId===id || (a.studentIds||[]).includes(id))
      || (s.submissions||[]).some(r => r.studentId===id || r.graderId===id)
      || ["vocabSets","quizzes","listeningLessons","topics"].some(e => (s[e]||[]).some(r => r.ownerId===id));
  }
  /* Quản trị tài khoản: chỉ admin gọi (server.js kiểm tra vai trò). Không có id → tạo mới với mật khẩu tạm. */
  async function saveAccount(actor, data) {
    if (!data || typeof data !== "object") fail(400,"Dữ liệu tài khoản không hợp lệ.");
    if (!data.id) {
      const role = data.role || "student";
      const created = await create(data, role);
      // Cho phép tạo sẵn ở trạng thái vô hiệu hóa/lưu trữ (ví dụ chuẩn bị tài khoản trước học kỳ).
      const status = ACCOUNT_STATUSES.includes(data.status) ? data.status : "active";
      if (status !== "active") db.prepare("UPDATE accounts SET status=? WHERE id=?").run(status, created.id);
      audit(actor.id, "account.create", created.id, {role,status});
      return {...created, status};
    }
    const old = accountRow(Number(data.id));
    if (!old) fail(404,"Không tìm thấy tài khoản.");
    if(old.status==="pending_activation")fail(409,"Hãy hoàn tất kích hoạt qua hồ sơ đầu vào.");
    const next = {
      name: data.name === undefined ? old.name : String(data.name).trim(),
      email: data.email === undefined ? old.email : String(data.email).trim().toLowerCase(),
      role: data.role ?? old.role, level: data.level ?? old.level, status: data.status ?? old.status,
    };
    if (next.name.length<2 || next.name.length>70) fail(400,"Tên cần 2–70 ký tự.");
    if (next.email.length>120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(next.email)) fail(400,"Email không hợp lệ.");
    if (!ROLES.includes(next.role) || !ACCOUNT_STATUSES.includes(next.status) || !LEVELS.includes(next.level)) fail(400,"Vai trò, trạng thái hoặc cấp độ không hợp lệ.");
    if (old.id===actor.id && (next.role!=="admin" || next.status!=="active")) fail(409,"Không thể tự thu hồi quyền hoặc khóa tài khoản đang sử dụng.");
    const activeAdmins = db.prepare("SELECT COUNT(*) n FROM accounts WHERE role='admin' AND status='active'").get().n;
    if (old.role==="admin" && old.status==="active" && (next.role!=="admin" || next.status!=="active") && activeAdmins<=1)
      fail(409,"Hệ thống cần ít nhất một quản trị viên hoạt động.");
    if (next.role!==old.role && hasHistory(old.id)) fail(409,"Tài khoản có lịch sử học tập hoặc sở hữu học liệu. Hãy tạo tài khoản mới cho vai trò khác.");
    if (db.prepare("SELECT id FROM accounts WHERE email=? AND id<>?").get(next.email, old.id)) fail(409,"Email đã được đăng ký.");
    db.exec("BEGIN IMMEDIATE");
    try {
      if (data.expectedRevision !== undefined) {
        const current=db.prepare("SELECT COALESCE(MAX(id),0) rev FROM audit_log WHERE target_id=? AND action LIKE 'account.%'").get(old.id);
        if (current.rev !== data.expectedRevision) fail(409,"Tài khoản đã được quản trị viên khác cập nhật. Tải lại để kiểm tra.");
      }
      db.prepare("UPDATE accounts SET name=?,email=?,role=?,level=?,status=? WHERE id=?").run(next.name,next.email,next.role,next.level,next.status,old.id);
      // Đổi vai trò hoặc khóa → hủy mọi phiên đang mở để quyền mới có hiệu lực ngay.
      if (next.role!==old.role || next.status!=="active") db.prepare("DELETE FROM sessions WHERE user_id=?").run(old.id);
      const changed = Object.fromEntries(Object.entries(next).filter(([k,v]) => old[k]!==v).map(([k,v]) => [k,["email","name"].includes(k)?{edited:true}:{from:old[k],to:v}]));
      audit(actor.id, "account.update", old.id, changed);
      db.exec("COMMIT");
    } catch (e) { db.exec("ROLLBACK"); throw e; }
    return profile(accountRow(old.id));
  }
  const store=packages(db);
  const exam=placement(db);
  // A stable signing key keeps outbox retries identical after process recovery.
  // Keep it outside the database and all public/release directories.
  const keyFile=path.join(dir,".admission-key");
  try { writeFileSync(keyFile,randomBytes(32),{flag:"wx",mode:0o600}); }
  catch (error) { if(error.code!=="EEXIST")throw error; }
  const mailKey=readFileSync(keyFile);
  if(mailKey.length!==32)throw Error("Khoá ký thư không hợp lệ.");
  const admit=admissions(db,{
    placement:exam,mailKey,
    testMail:process.env.LF_TEST_MAIL==="1" && process.env.LF_HOSTED!=="1" &&
      ["localhost","127.0.0.1","::1"].includes(process.env.HOST||"127.0.0.1"),
    createPending(app,level){
      const result=db.prepare(`INSERT INTO accounts(id,email,name,role,level,salt,password_hash,status)
        SELECT MAX(100000,COALESCE(MAX(id),0))+1,?,?,'student',?,?,?,'pending_activation' FROM accounts`)
        .run(app.email,app.name,level,randomBytes(16).toString("hex"),randomBytes(64).toString("hex"));
      return Number(result.lastInsertRowid);
    },
    async derive(password){
      if(typeof password!=="string"||password.length<10||password.length>200)fail(400,"Mật khẩu cần 10–200 ký tự.");
      const salt=randomBytes(16).toString("hex");
      return {salt,key:(await hash(password,salt,64)).toString("hex")};
    },
    activateAccount(id,email,{salt,key}){
      const r=db.prepare("UPDATE accounts SET password_hash=?,salt=?,status='active' WHERE id=? AND email=? AND status='pending_activation'")
        .run(key,salt,id,email);
      if(!r.changes)fail(409,"Tài khoản không còn chờ kích hoạt.");
    }
  });
  // Wallet uses schema v2, preferences v3. Run migrations in order.
  const rewards=wallet(db,undefined,store.catalogue);
  const prefs=preferences(db);
  return {
    admissionStats:(user,params)=>admissionStats(db,user,params),
    reader:reader(db),exam,admit,grammar:grammarStore(db),classPractice:user=>classPractice(db,user),journey:journey(db,admit,prefs),
    store,wallet:rewards,
    preferences: prefs,
    courses: coursework(db),
    curriculum: grammarCMS(db),
    aiUsage: aiUsage(db),aiStore: aiStore(db),audit,
    exams: exams(db),
    create,
    saveAccount,
    accounts() { return db.prepare("SELECT id,name,email,role,level,status FROM accounts ORDER BY id").all().map(profile); },
    announcement,
    // Có account: chỉ lấy thao tác trên tài khoản đó, để nhật ký chung dài không đẩy mất mục cũ.
    auditLog(limit=100, account=null) {
      return db.prepare(`SELECT id,at,actor_id actorId,action,target_id targetId,detail FROM audit_log
        WHERE ?1 IS NULL OR (target_id=?1 AND (action LIKE 'account.%' OR action LIKE 'admission.%')) ORDER BY id DESC LIMIT ?2`)
        .all(account, Math.min(500, Math.max(1, Number(limit) || 100))).map(r => ({...r, detail: JSON.parse(r.detail || "{}")}));
    },
    // Đóng kết nối SQLite (cần trên Windows trước khi xóa thư mục dữ liệu test).
    ready() { return db.isOpen && !!db.prepare("SELECT 1 FROM accounts LIMIT 1").all(); },
    close() { if (db.isOpen !== false) db.close(); },
    async authenticate({email,password}) {
      if(typeof email!=="string" || typeof password!=="string" || password.length>200) fail(400,"Thông tin đăng nhập không hợp lệ.");
      const row=db.prepare("SELECT * FROM accounts WHERE email=?").get(email.trim().toLowerCase());
      const derived=await hash(password,row?.salt || "missing-account",64);
      if(!row || !timingSafeEqual(derived,Buffer.from(row.password_hash,"hex"))) fail(401,"Email hoặc mật khẩu chưa đúng.");
      if((row.status || "active") !== "active") fail(403,"Tài khoản đang bị vô hiệu hóa. Liên hệ quản trị viên.");
      return profile(row);
    },
    start(id) {
      db.prepare("DELETE FROM sessions WHERE expires<=?").run(Date.now());
      const token=randomBytes(32).toString("hex");
      db.prepare("INSERT INTO sessions VALUES(?,?,?)").run(digest(token),id,Date.now()+8*3600000);
      return token;
    },
    end(token) { db.prepare("DELETE FROM sessions WHERE token_hash=?").run(digest(token)); },
    user(token) {
      const row=db.prepare("SELECT a.* FROM accounts a JOIN sessions s ON a.id=s.user_id WHERE s.token_hash=? AND s.expires>? AND COALESCE(a.status,'active')='active'").get(digest(token),Date.now());
      return row ? profile(row) : null;
    },
    manage() { const {contentSources,contentSourceItems,videoRecommendations} = read(); return {contentSources,contentSourceItems,videoRecommendations}; },
    library() { const state=read(); return applySourcePolicy(state.videoRecommendations,state); },
    import(feed,id) { change((state,put)=>importChannelFeed(state,put,feed,id)); },
    edit({entity,values,remove}) {
      if(!["contentSources","contentSourceItems"].includes(entity) || !values || typeof values!=="object") fail(400,"Loại học liệu không hợp lệ.");
      change((state,put)=>{
        const old=state[entity].find(row=>row.id===values.id);
        if(values.id && !old) fail(404,"Không tìm thấy học liệu.");
        if(remove) {
          if(entity!=="contentSources" || !old || old.origin==="catalog" || state.contentSourceItems.some(r=>r.sourceId===old.id)) fail(409,"Nguồn còn video hoặc thuộc danh mục mẫu. Hãy lưu trữ.");
          state.contentSources=state.contentSources.filter(r=>r.id!==old.id);
        } else if(entity==="contentSources") {
          if(values.status && !sourceStatuses.some(v=>v.id===values.status)) fail(400,"Trạng thái nguồn không hợp lệ.");
          const draft=validateSourceDraft({...old,...values},state,old);
          if(old && old.youtubeChannelId && draft.youtubeChannelId!==old.youtubeChannelId) fail(400,"Hãy tạo nguồn mới khi đổi kênh.");
          put(entity,{...draft,key:old?.key || draft.key});
        } else {
          if(!old) fail(404,"Không tìm thấy video.");
          const status=values.status ?? old.status;
          if(!["active","hidden"].includes(status)) fail(400,"Trạng thái video không hợp lệ.");
          const edit={id:old.id,status};
          if(values.url!==undefined) {
            const id=youtubeVideoId(values.url);
            if(!id || state.contentSourceItems.some(r=>r.id!==old.id && r.youtubeId===id)) fail(400,"URL video chưa hợp lệ hoặc đã tồn tại.");
            Object.assign(edit,{youtubeId:id,url:"https://www.youtube.com/watch?v="+id,linkState:"declared"});
          }
          put(entity,edit);
        }
      });
    },
  };
}

import {grammarCMS} from "./grammar-cms.js";
