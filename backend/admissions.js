import { randomBytes, randomUUID, createHash, createHmac } from "node:crypto";

const DAY = 86400000;
const digest = value => createHash("sha256").update(value).digest("hex");

const fail = (status, message) => { throw Object.assign(new Error(message), {status}); };
const badLink = () => fail(400, "Liên kết đã hết hạn hoặc đã được sử dụng. Hãy yêu cầu liên kết mới.");
const unavailable = () => fail(404, "Không tìm thấy hồ sơ trong phạm vi của bạn.");
const conflict = () => fail(409, "Hồ sơ đã thay đổi. Hãy tải lại trước khi tiếp tục.");
const text = (s, max=1200) => {
  if (typeof s !== "string" || s.length > max || /[\u0000-\u0008\u000b-\u001f]/u.test(s)) fail(400, "Nội dung không hợp lệ hoặc quá dài.");
  return s.trim().normalize("NFC");
};
const required = (s, message) => text(s ?? "") || fail(400, message);
const emailOf = s => text(s,120).toLowerCase();
const levels = ["A1","A2","B1","B2","C1","C2"];
const fields = ["name","phone","email"];
const iso = time => new Date(time).toISOString();
const vn = time => new Date(time).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"});
const classCode = (value, optional=false) => {
  const code = text(value??"",40);
  if (!(optional && !code) && !/^[\p{L}\d][\p{L}\p{M}\d ._-]*$/u.test(code)) fail(400,"Hãy nhập mã lớp hợp lệ.");
  return code;
};

export function normalizeContact(data) {
  const name = text(data.name,70).replace(/\s+/gu," ");
  if (!/^\p{L}[\p{L}\p{M} .’'·-]*$/u.test(name) || name.length < 2) fail(400,"Hãy nhập họ tên bằng chữ.");
  const email = emailOf(data.email);
  if (!/^[a-z0-9_+%.'-]+@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(email) || email.startsWith(".") || email.includes("..") || email.includes(".@")) fail(400,"Hãy kiểm tra địa chỉ email.");
  const dial = text(data.dial??"+84",4);
  if (!/^\+[1-9]\d{0,2}$/.test(dial)) fail(400,"Mã quốc gia cần bắt đầu bằng dấu +.");
  let local = text(data.phone,32).replace(/[ .()-]/g,"");
  if (local.startsWith(dial)) local = local.slice(dial.length);
  if (dial === "+84") {
    local = local.replace(/^84(?=[35789]\d{8}$)/,"").replace(/^0/,"");
    if (!/^(?:[35789]\d{8}|2\d{9})$/.test(local)) fail(400,"Ví dụ số Việt Nam hợp lệ là 0912 345 678.");
  }
  if (!/^\+[1-9]\d{7,14}$/.test(dial+local)) fail(400,"Hãy kiểm tra mã quốc gia và số điện thoại.");
  return {name,email,phone:dial+local,dial};
}

// Production delivery requires explicit opt-in. The provider must support a JSON
// POST and idempotency keys. HTTP success means accepted, never proof of delivery.
function configuredMailer(env) {
  if (env.LF_MAIL_ENABLED !== "1" || !env.LF_MAIL_FROM || !env.LF_MAIL_KEY ||
      !/^https:\/\//.test(env.LF_MAIL_API_URL) || !/^https:\/\//.test(env.LF_PUBLIC_URL)) return null;
  return async mail => {
    const res = await fetch(env.LF_MAIL_API_URL, {
      method:"POST",redirect:"error",signal:AbortSignal.timeout(12000),
      headers:{"Authorization":"Bearer "+env.LF_MAIL_KEY,"Content-Type":"application/json","Idempotency-Key":mail.id},
      body:JSON.stringify({from:env.LF_MAIL_FROM,to:[mail.to],subject:mail.subject,text:mail.text}),
    });
    if (res.ok) return "accepted";
    if (res.status===422) return "bounced";
    return res.status===429 || res.status>=500 ? "temporary" : "attention";
  };
}

export function admissions(db, options={}) {
  const {createPending,activateAccount,placement} = options;
  const env = options.env || process.env;
  const now = options.now || Date.now;
  const testMail = options.testMail === true;
  const transport = testMail ? null : options.transport || (env.LF_TEST_MAIL==="1"?null:configuredMailer(env));
  const retentionDays = Math.max(1,Math.min(3650,Math.floor(Number(env.LF_ADMISSION_RETENTION_DAYS)||180)));
  const all = (sql,...params) => db.prepare(sql).all(...params);
  const one = (sql,...params) => db.prepare(sql).get(...params);
  const run = (sql,...params) => db.prepare(sql).run(...params);
  const tx = fn => {
    db.exec("BEGIN IMMEDIATE");
    try {
      const answer=fn();
      db.exec("COMMIT");
      return answer;
    } catch(e) { db.exec("ROLLBACK"); throw e; }
  };
  db.exec(`
    CREATE TABLE IF NOT EXISTS applications(
      id TEXT PRIMARY KEY, guest TEXT NOT NULL, attempt TEXT UNIQUE NOT NULL, result TEXT NOT NULL,
      name TEXT NOT NULL, phone TEXT NOT NULL, dial TEXT NOT NULL, email TEXT NOT NULL, verified_at TEXT,
      created TEXT NOT NULL, updated TEXT NOT NULL, state TEXT NOT NULL, revision INTEGER NOT NULL,
      reviewer INTEGER, class_id TEXT NOT NULL DEFAULT '', message TEXT NOT NULL DEFAULT '',
      corrections TEXT NOT NULL DEFAULT '[]', purged INTEGER NOT NULL DEFAULT 0);
    CREATE INDEX IF NOT EXISTS application_address ON applications(email, updated);
    CREATE INDEX IF NOT EXISTS application_queue ON applications(state,created);
    CREATE TABLE IF NOT EXISTS application_access(
      guest TEXT NOT NULL, application TEXT NOT NULL, expires INTEGER NOT NULL, PRIMARY KEY(guest,application));
    CREATE TABLE IF NOT EXISTS admission_grants(
      teacher INTEGER NOT NULL,class_id TEXT NOT NULL,PRIMARY KEY(teacher,class_id));
    CREATE TABLE IF NOT EXISTS review_events(
      request TEXT PRIMARY KEY,application TEXT NOT NULL,revision INTEGER NOT NULL,at TEXT NOT NULL,
      actor INTEGER,action TEXT NOT NULL,note TEXT NOT NULL,message TEXT NOT NULL,
      UNIQUE(application,revision));
    CREATE TABLE IF NOT EXISTS enrollment(
      application TEXT PRIMARY KEY, account INTEGER UNIQUE NOT NULL,level TEXT NOT NULL,class_id TEXT NOT NULL,
      start_at TEXT NOT NULL,existing INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS activation_tokens(
      hash TEXT PRIMARY KEY,application TEXT NOT NULL,purpose TEXT NOT NULL,expires INTEGER NOT NULL,used TEXT);
    CREATE INDEX IF NOT EXISTS admission_token_scope ON activation_tokens(application,purpose);
    CREATE TABLE IF NOT EXISTS mail_outbox(
      id TEXT PRIMARY KEY,application TEXT NOT NULL,request TEXT UNIQUE NOT NULL,purpose TEXT NOT NULL,
      state TEXT NOT NULL,tries INTEGER NOT NULL DEFAULT 0,created INTEGER NOT NULL,next_try INTEGER NOT NULL,
      recipient_hash TEXT NOT NULL,token_hash TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS mail_to_date ON mail_outbox(recipient_hash,created);
    CREATE INDEX IF NOT EXISTS mail_queue ON mail_outbox(state,next_try);
    CREATE TABLE IF NOT EXISTS admission_limits(
      key TEXT PRIMARY KEY, count INTEGER NOT NULL,expires INTEGER NOT NULL);
  `);
  const find = id => one("SELECT * FROM applications WHERE id=? AND purged=0",id);
  const enrolled = id => one("SELECT account,level,class_id classId,start_at startAt,existing FROM enrollment WHERE application=?",id);
  const enrollment = userId => one(`SELECT a.id applicationId,a.guest,a.attempt,e.level,e.class_id classId,e.start_at startAt
    FROM enrollment e JOIN applications a ON a.id=e.application WHERE e.account=? AND a.state='activated'`,userId) || null;
  const event = (app,user,action,note="",message="",request=randomUUID()) => {
    const at=iso(now());
    run(`INSERT INTO review_events(request,application,revision,at,actor,action,note,message) VALUES(?,?,?,?,?,?,?,?)`,
      request,app.id,app.revision,at,user?.id??null,action,note,message);
    run("INSERT INTO audit_log(at,actor_id,action,target_id,detail) VALUES(?,?,?,?,?)",
      at,user?.id??null,"admission."+action,null,JSON.stringify({request,application:app.id,revision:app.revision}));
    return request;
  };
  function updated(app, patch) {
    const keys=Object.keys(patch);
    const result=run(`UPDATE applications SET ${keys.map(k=>k+"=?").join(",")},updated=?,revision=revision+1 WHERE id=? AND revision=?`,
      ...Object.values(patch),iso(now()),app.id,app.revision);
    if(!result.changes) conflict();
    return find(app.id);
  }
  function allow(guest,app) {
    run("INSERT OR REPLACE INTO application_access(guest,application,expires) VALUES(?,?,?)",guest,app.id,now()+DAY*7);
  }
  function mine(guest,id="",attempt="") {
    return one(`SELECT a.* FROM applications a JOIN application_access x ON x.application=a.id
      WHERE x.guest=? AND x.expires>? AND a.purged=0 AND (?='' OR a.id=?) AND (?='' OR a.attempt=?)
      ORDER BY a.updated DESC LIMIT 1`,guest,now(),id,id,attempt,attempt);
  }
  function limited(key, max, window) {
    const stamp=now(), hash=digest(key);
    run("DELETE FROM admission_limits WHERE expires<=?",stamp);
    run(`INSERT INTO admission_limits(key,count,expires) VALUES(?,1,?)
      ON CONFLICT(key) DO UPDATE SET count=count+1`,hash,stamp+window);
    return one("SELECT count FROM admission_limits WHERE key=?",hash).count>max;
  }
  function purge() {
    const cutoff=iso(now()-retentionDays*DAY);
    const stale=all("SELECT id FROM applications WHERE purged=0 AND updated<? AND state IN ('activated','rejected','pending_verification')",cutoff);
    if (!stale.length) return;
    tx(()=>{
      for (const {id} of stale) {
        run("UPDATE applications SET name='',email='',phone='',guest='',message='',result='{}',purged=1 WHERE id=?",id);
        run("UPDATE review_events SET note='',message='' WHERE application=?",id);
        for(const table of ["application_access","activation_tokens","mail_outbox"]) run("DELETE FROM "+table+" WHERE application=?",id);
      }
    });
  }
  let nextPurge=0;

  const key=options.mailKey||randomBytes(32);
  const token=id=>createHmac("sha256",key).update("admission:v1:"+id).digest("base64url");
  const title={verify:"Xác minh hồ sơ LinguaFlow",activate:"LinguaFlow đã duyệt tài khoản học của bạn",
    changes:"Cần bổ sung hồ sơ",reject:"Kết quả xét hồ sơ",access:"Tra cứu hồ sơ LinguaFlow"};
  const mailState=id=>one("SELECT state,purpose,tries FROM mail_outbox WHERE application=? ORDER BY rowid DESC LIMIT 1",id);
  const owns=(user,app)=>user?.role==="admin" || (user?.role==="teacher" &&
    (app.reviewer===user.id || (!!app.class_id && !!one("SELECT 1 FROM admission_grants WHERE teacher=? AND class_id=?",user.id,app.class_id))));
  function queue(app,purpose,request=randomUUID()){
    const id=randomUUID(), secret=token(id), stamp=now();
    run("UPDATE activation_tokens SET used=? WHERE application=? AND used IS NULL",iso(stamp),app.id);
    run("UPDATE mail_outbox SET state='replaced' WHERE application=? AND state IN ('waiting','temporary','test','sending','unconfigured')",app.id);
    run("INSERT INTO activation_tokens VALUES(?,?,?,?,NULL)",digest(secret),app.id,purpose,stamp+DAY);
    run("INSERT INTO mail_outbox VALUES(?,?,?,?,?,0,?,?,?,?)",id,app.id,request,purpose,
      testMail?"test":transport?"waiting":"unconfigured",stamp,stamp,digest(app.email),digest(secret));
    return id;
  }
  function letter(m,app){
    const code=token(m.id), activated=m.purpose==="activate";
    if(!code||digest(code)!==m.token_hash)return null;
    const path="pages/placement.html#"+m.purpose+"="+code;
    const link=(env.LF_PUBLIC_URL||"").replace(/\/$/,"")+"/"+path;
    const intro=activated?`Giảng viên đã duyệt hồ sơ của bạn. Tài khoản đăng nhập là ${app.email}. Bạn sẽ bắt đầu ở ${enrolled(app.id).level} với bài Lumi ở thư viện.\nKích hoạt và đặt mật khẩu`:
      m.purpose==="verify"?"Xác minh địa chỉ email để chuyển hồ sơ tới người duyệt.":app.message;
    return {id:m.id,to:app.email,subject:title[m.purpose],path,
      text:`Chào ${app.name},\n${intro}\n${link}\nLiên kết dùng một lần trước ${vn(m.created+DAY)} (giờ Việt Nam). Nếu hết hạn, chọn Gửi lại liên kết. Nếu không gửi yêu cầu, hãy bỏ qua thư này.`};
  }
  let draining=false;
  async function flush(){
    if(draining||!transport)return;
    draining=true;
    try{
      for(const m of all("SELECT * FROM mail_outbox WHERE state IN ('waiting','temporary','sending','unconfigured') AND next_try<=? ORDER BY next_try LIMIT 10",now())){
        const app=find(m.application);
        if(!app||m.recipient_hash!==digest(app.email)||m.tries>=4||m.created+DAY<=now()||
           digest(token(m.id))!==m.token_hash||!one("SELECT 1 FROM activation_tokens WHERE hash=? AND used IS NULL AND expires>?",m.token_hash,now())){
          run("UPDATE mail_outbox SET state='attention' WHERE id=?",m.id);continue;
        }
        if(!run("UPDATE mail_outbox SET state='sending',tries=tries+1,next_try=? WHERE id=? AND next_try<=? AND state=? AND tries=?",now()+30000,m.id,now(),m.state,m.tries).changes)continue;
        let state;
        try{state=await transport(letter(m,app));}catch{state="temporary"}
        if(!["accepted","temporary","bounced","attention"].includes(state)||state==="temporary"&&m.tries>=3)state="attention";
        run("UPDATE mail_outbox SET state=?,next_try=? WHERE id=? AND state='sending'",state,now()+60000*2**m.tries,m.id);
      }
    }finally{draining=false}
  }
  function view(app,guest){
    if(!app)return null;
    const mail=mailState(app.id);
    let mailbox;
    if(testMail && guest===app.guest && mail?.state==="test"){
      const m=one("SELECT * FROM mail_outbox WHERE application=? AND state='test' ORDER BY rowid DESC LIMIT 1",app.id);
      if(m&&m.created+DAY>now())mailbox=letter(m,app);
    }
    return {id:app.id,attempt:app.attempt,state:app.state,revision:app.revision,verified:!!app.verified_at,
      message:app.message,corrections:JSON.parse(app.corrections),mail,mailbox,
      result:JSON.parse(app.result),level:enrolled(app.id)?.level,
      contact:["changes","pending_verification"].includes(app.state)?{name:app.name,phone:app.phone,dial:app.dial,email:app.email}:undefined};
  }
  function apply(guest,data){
    return tx(()=>{
      const result=placement.result(guest,data.attempt);
      if(!result)fail(409,"Hãy hoàn tất bài đánh giá trước.");
      const old=mine(guest,"",data.attempt);
      if(old&&!data.revision)return view(old,guest);
      const contact=normalizeContact(data);
      if(testMail&&!contact.email.endsWith("@example.test"))fail(400,"Hộp thư thử chỉ nhận địa chỉ @example.test.");
      if(old && (old.revision!==data.revision||!["changes","pending_verification"].includes(old.state)))conflict();
      if(limited("apply:"+guest,8,3600000)||limited("mail:"+contact.email,5,3600000))fail(429,"Hãy chờ trước khi gửi lại.");
      let app;
      if(old){
        const verified=old.email===contact.email&&old.verified_at;
        app=updated(old,{...contact,state:verified?"pending":"pending_verification",verified_at:verified||null,corrections:"[]",message:""});
        run("DELETE FROM application_access WHERE application=?",app.id);
        run("UPDATE mail_outbox SET state='replaced' WHERE application=? AND state IN ('waiting','temporary','test','sending','unconfigured')",app.id);
        run("UPDATE activation_tokens SET used=? WHERE application=? AND used IS NULL",iso(now()),app.id);
      }else{
        const id="LF-"+randomBytes(6).toString("hex").toUpperCase();
        run(`INSERT INTO applications(id,guest,attempt,result,name,phone,dial,email,created,updated,state,revision)
             VALUES(?,?,?,?,?,?,?,?,?,?,'pending_verification',1)`,id,guest,data.attempt,JSON.stringify(result),contact.name,contact.phone,contact.dial,contact.email,iso(now()),iso(now()));
        app=find(id);
      }
      allow(guest,app);
      const request=event(app,null,old?"correct":"apply");
      if(!app.verified_at)queue(app,"verify",request);
      return view(app,guest);
    });
  }
  function checkLink(code){
    if(typeof code!=="string"||code.length!==43)badLink();
    const row=one("SELECT * FROM activation_tokens WHERE hash=? AND used IS NULL AND expires>?",digest(code),now());
    if(!row)badLink();
    return row;
  }
  async function consume(guest,data,activate){
    const row=checkLink(data.code);
    if(activate!==(row.purpose==="activate"))badLink();
    const credentials=activate?await options.derive(data.password):null;
    return tx(()=>{
      const m=checkLink(data.code);
      let app=find(m.application);
      if(!app)badLink();
      run("UPDATE activation_tokens SET used=? WHERE hash=?",iso(now()),m.hash);
      run("UPDATE mail_outbox SET state='opened' WHERE token_hash=? AND state='test'",m.hash);
      if(activate){
        if(app.state!=="approved")badLink();
        const e=enrolled(app.id);
        activateAccount(e.account,app.email,credentials);
        app=updated(app,{state:"activated"});
        event(app,null,"activate");
      }else if(m.purpose==="verify"){
        if(app.state!=="pending_verification")badLink();
        app=updated(app,{verified_at:iso(now()),state:"pending"});
        event(app,null,"verified");
      }
      allow(guest,app);
      return view(app,guest);
    });
  }
  function resend(guest,data){
    const ok={ok:true};
    if(limited("send:"+guest,6,3600000))return ok;
    const app=data.id?mine(guest,text(data.id,40)):one("SELECT * FROM applications WHERE purged=0 AND email=? AND state='approved' ORDER BY updated DESC LIMIT 1",emailOf(data.email));
    if(!app||!["approved","pending_verification"].includes(app.state))return ok;
    if(testMail && !data.id && !mine(guest,app.id))return ok;
    const last=one("SELECT MAX(created) stamp FROM mail_outbox WHERE application=?",app.id);
    if(now()-last.stamp<60000 || limited("mail:"+app.email,5,3600000))return ok;
    tx(()=>queue(app,app.state==="approved"?"activate":"verify"));
    return ok;
  }
  function reviews(user,id){
    if(!["admin","teacher"].includes(user?.role))fail(403,"Chỉ dành cho người duyệt.");
    const admin=user.role==="admin";
    if(id){
      const app=find(id);
      if(!app||!owns(user,app))unavailable();
      return {...view(app),name:app.name,email:app.email,phone:app.phone,classId:app.class_id,reviewer:app.reviewer,
        created:app.created,enrollment:enrolled(id),history:all(`SELECT e.at,e.actor,a.name actorName,e.action,e.note,e.message FROM review_events e
          LEFT JOIN accounts a ON a.id=e.actor WHERE e.application=? ORDER BY e.revision`,id)};
    }
    const rows=all("SELECT * FROM applications WHERE purged=0 ORDER BY created").filter(a=>owns(user,a)).map(a=>({
      id:a.id,name:a.name,state:a.state,created:a.created,level:JSON.parse(a.result).level,reviewer:a.reviewer,classId:a.class_id,
      email:a.email.slice(0,1)+"•••@"+a.email.split("@")[1],phone:"•••"+a.phone.slice(-3)}));
    return {admin,rows,teachers:admin?all("SELECT id,name FROM accounts WHERE role='teacher' AND status='active'"):[],
      grants:admin?all("SELECT teacher,class_id classId FROM admission_grants"):[]};
  }
  function assignClass(user,data){
    if(user?.role!=="admin")fail(403,"Chỉ quản trị được cấp quyền.");
    if(!one("SELECT id FROM accounts WHERE id=? AND role='teacher' AND status='active'",data.teacher))unavailable();
    const code=classCode(data.classId);
    tx(()=>{
      run(data.remove?"DELETE FROM admission_grants WHERE teacher=? AND class_id=?":"INSERT OR IGNORE INTO admission_grants VALUES(?,?)",data.teacher,code);
      run("INSERT INTO audit_log(at,actor_id,action,target_id,detail) VALUES(?,?,?,?,?)",iso(now()),user.id,data.remove?"admission.revoke":"admission.grant",data.teacher,JSON.stringify({classId:code}));
    });
    return {ok:true};
  }
  function decide(user,id,data){
    return tx(()=>{
      let app=find(id);
      if(!app||!owns(user,app))unavailable();
      const {action,requestId,expectedRevision}=data;
      if(!/^[a-z0-9-]{16,70}$/i.test(text(requestId,70)))fail(400,"Thiếu mã thao tác.");
      const previous=one("SELECT * FROM review_events WHERE request=?",requestId);
      if(previous){
        if(previous.actor!==user.id||previous.application!==id||previous.action!==action)conflict();
        return {id,state:app.state,revision:app.revision};
      }
      if(app.revision!==expectedRevision)conflict();
      let note=text(data.note||""),message=text(data.message||""),purpose;
      if(action==="assign" && user.role==="admin" && !["approved","activated"].includes(app.state)){
        const reviewer=data.teacher||null;
        if(reviewer&&!one("SELECT id FROM accounts WHERE role='teacher' AND status='active' AND id=?",reviewer))unavailable();
        app=updated(app,{reviewer,class_id:classCode(data.classId,true)});
      }else if(action==="reopen" && user.role==="admin" && app.state==="rejected"){
        app=updated(app,{state:"pending",message:""});
      }else{
        if(app.state!=="pending"||!app.verified_at)conflict();
        if(action==="approve"){
          const level=data.level, classId=classCode(data.classId);
          if(!levels.includes(level))fail(400,"Chọn trình độ.");
          if(user.role!=="admin"&&app.class_id!==classId)fail(403,"Lớp do quản trị phân công.");
          if(level!==JSON.parse(app.result).level)required(note,"Ghi lý do điều chỉnh trình độ.");
          if(one("SELECT id FROM accounts WHERE email=?",app.email))fail(409,"Email đã liên kết. Cần kiểm tra tài khoản hiện có, không cấp trùng.");
          const account=createPending(app,level);
          run("INSERT INTO enrollment VALUES(?,?,?,?,?,0)",id,account,level,classId,iso(now()));
          app=updated(app,{state:"approved",class_id:classId,message:""});
          purpose="activate";
        }else if(action==="changes"){
          if(!Array.isArray(data.fields)||!data.fields.length||data.fields.some(f=>!fields.includes(f)))fail(400,"Chọn trường cần sửa.");
          app=updated(app,{state:"changes",message:required(message,"Viết hướng dẫn cho học viên."),corrections:JSON.stringify(data.fields)});
          purpose="changes";
        }else if(action==="reject"){
          required(note,"Ghi lý do nội bộ.");
          app=updated(app,{state:"rejected",message:required(message,"Viết phản hồi cho học viên.")});
          purpose="reject";
        }else fail(403,"Không có quyền thực hiện.");
      }
      event(app,user,action,note,message,requestId);
      if(purpose)queue(app,purpose,requestId);
      return {id,state:app.state,revision:app.revision,mail:mailState(id),enrollment:enrolled(id)};
    });
  }
  function current(guest,id){
    if(now()>=nextPurge){purge();nextPurge=now()+DAY}
    return {application:view(mine(guest,id||""),guest),testMail,retentionDays};
  }
  return {current,apply,consume,resend,reviews,decide,assignClass,flush,enrollment};
}
