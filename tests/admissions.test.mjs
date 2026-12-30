import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {randomUUID} from "node:crypto";
import {DatabaseSync} from "node:sqlite";
import {sharedStore} from "../backend/shared.js";
import {admissions} from "../backend/admissions.js";
import {begin,choose,finish,display} from "../js/domain/placement-demo.js";
import {placementBank as bank} from "../js/domain/placement-bank.js";

function route(entry,low,high,noAudio=false){
  const a=begin(bank);
  for(let i=0;i<a.paper.length;i++){
    const q=a.paper[i];
    const right=i<6?i<entry:i<12?i-6<low:i<18?i-12<high:true;
    choose(a,{question:q.id,choice:noAudio&&q.track?null:right?q.answer:(q.answer+1)%3},bank);
  }
  return {paper:a.paper.length,...finish(a)};
}
test("Định hướng, hai bậc, điểm biên, thăm dò, lỗi âm thanh và mã câu duy nhất",()=>{
  assert.equal(new Set(bank.map(q=>q.id)).size,42);
  for(const q of bank){
    assert.equal(new Set(q.options).size,3);
    assert.ok(q.rationale.every(Boolean)&&q.source&&q.goal);
  }
  for(let i=0;i<=6;i++){
    const k=i<=2?"A":i<=4?"B":"C";
    assert.equal(route(i,4,5).level,k+"2");
    assert.equal(route(i,5,4).level,k+"1");
    assert.equal(route(i,3,3).paper,i<=2?18:22);
    assert.equal(route(i,4,5).verify,true);
  }
  assert.equal(route(5,2,5).level,"B2");
  assert.equal(route(4,3,4).level,"A2");
  const missing=route(5,6,6,true);
  assert.equal(missing.skills.listening.total,0);
  assert.ok(missing.verify);
  const a=begin(bank);
  assert.throws(()=>finish(a));
  assert.throws(()=>choose(a,{question:a.paper[0].id,choice:null},bank));
  assert.ok(!JSON.stringify(display(a)).includes("answer"));
});
function setup(t){
  process.env.LF_TEST_MAIL="1";
  const dir=mkdtempSync(join(tmpdir(),"lf-entry-"));
  const shared=sharedStore(dir),db=new DatabaseSync(join(dir,"shared.sqlite"));
  t.after(()=>{db.close();shared.close();rmSync(dir,{recursive:true,force:true})});
  const admin={id:100,role:"admin"};
  const {admit,exam}=shared;
  const data={name:"Nguyễn Hà My",phone:"0912 345 678",email:"student@example.test",level:"C2"};
  const apply=(guest="a")=>{
    let a=exam.handle(guest,"start");
    assert.deepEqual(exam.handle(guest,"load"),a);
    assert.throws(()=>admit.apply(guest,{...data,attempt:a.id}));
    assert.throws(()=>exam.handle(guest,"submit",{id:a.id}));
    while(a.question){
      const q=a.question;
      const answer=bank.find(b=>b.id===q.id).options[0];
      a=exam.handle(guest,"choose",{id:a.id,question:q.id,choice:(q.options.indexOf(answer)+1)%3});
    }
    a=exam.handle(guest,"submit",{id:a.id});
    assert.deepEqual(exam.handle(guest,"submit",{id:a.id}),a);
    assert.throws(()=>admit.apply("wrong",{...data,attempt:a.id}));
    const app=admit.apply(guest,{...data,attempt:a.id});
    assert.equal(admit.apply(guest,{...data,attempt:a.id}).id,app.id);
    assert.equal(app.result.level,"A1");
    assert.equal(app.contact.phone,"+84912345678");
    assert.equal(admit.current("wrong",app.id).application,null);
    return {...app,attempt:a.id};
  };
  const decision=(app,action,more={})=>({requestId:randomUUID(),expectedRevision:app.revision,action,level:"A1",classId:"A1-02",...more});
  const code=app=>app.mailbox.path.split("=")[1];
  return {admin,admit,apply,decision,db,code,shared,data,dir};
}
test("Xác minh, phân giáo viên, cạnh tranh duyệt, email trùng, kích hoạt một lần ở máy khác",async t=>{
  const {admin,admit,apply,decision,db,code,shared,data}=setup(t);
  const teacher=await shared.create({...data,email:"teacher@example.test",password:randomUUID()},"teacher");
  const a=apply();
  assert.throws(()=>admit.decide(admin,a.id,decision(a,"approve")));
  const b=await admit.consume("b",{code:code(a)},false);
  await assert.rejects(admit.consume("c",{code:code(a)},false));
  assert.throws(()=>admit.reviews(teacher,b.id));
  const assigned=admit.decide(admin,b.id,decision(b,"assign",{teacher:teacher.id}));
  assert.equal(admit.reviews(teacher).rows.length,1);
  assert.deepEqual(admit.reviews(teacher,b.id).history.map(h=>[h.action,h.actorName]),
    [["apply",null],["verified",null],["assign",null]]);
  assert.throws(()=>admit.decide(teacher,b.id,decision(assigned,"approve",{level:"C1"})));
  const approval=decision(assigned,"approve",{note:"Ghi chú riêng"});
  admit.decide(teacher,b.id,approval);
  admit.decide(teacher,b.id,approval);
  assert.throws(()=>admit.decide(admin,b.id,decision(assigned,"approve")));
  const other=apply("d");
  const duplicate=await admit.consume("d",{code:code(other)},false);
  assert.throws(()=>admit.decide(admin,other.id,decision(duplicate,"approve")));
  assert.equal(db.prepare("SELECT COUNT(*) n FROM enrollment").get().n,1);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM mail_outbox WHERE purpose='activate'").get().n,1);
  const pending=admit.current("a").application;
  assert.ok(!pending.mailbox.text.includes("Ghi chú riêng"));
  const password=randomUUID();
  const input={code:code(pending),password};
  await assert.rejects(shared.authenticate({...data,password}));
  await assert.rejects(admit.consume("c",{...input,password:"x"},true));
  await admit.consume("c",input,true);
  await assert.rejects(admit.consume("c",input,true));
  const user=await shared.authenticate({...data,password});
  assert.equal(admit.enrollment(user.id).classId,"A1-02");
  assert.equal(admit.current("c").application.state,"activated");
  assert.equal(db.prepare("SELECT * FROM activation_tokens WHERE hash=?").get(input.code),undefined);
});
test("Bổ sung, sửa email, từ chối, mở lại, cấp lại, hết hạn, thư lỗi",async t=>{
  const {admin,admit,apply,decision,db,code,shared,data}=setup(t);
  const a=apply(),b=await admit.consume("a",{code:code(a)},false);
  const changed=admit.decide(admin,b.id,decision(b,"changes",{fields:["email"],message:"Kiểm tra email"}));
  const fixed=admit.apply("a",{...data,attempt:a.attempt,revision:changed.revision,email:"new@example.test"});
  assert.equal(fixed.state,"pending_verification");
  let clock=Date.now()+62000;
  const mail=admissions(db,{placement:shared.exam,now:()=>clock,testMail:true});
  mail.resend("a",{id:a.id});
  await assert.rejects(admit.consume("a",{code:code(fixed)},false));
  const verified=await mail.consume("a",{code:code(mail.current("a").application)},false);
  const rejected=mail.decide(admin,b.id,decision(verified,"reject",{note:"Lý do",message:"Hẹn dịp khác"}));
  assert.equal(shared.accounts().length,0);
  const open=mail.decide(admin,b.id,decision(rejected,"reopen"));
  assert.equal(open.state,"pending");
  const waiting=admissions(db,{placement:shared.exam,now:()=>clock,transport:async()=>{throw Error("offline")}});
  waiting.decide(admin,b.id,decision(open,"changes",{fields:["name"],message:"Sửa tên"}));
  await waiting.flush();
  assert.equal(waiting.current("a").application.mail.state,"temporary");
  const c=apply("c");
  clock+=86400001;
  await assert.rejects(mail.consume("c",{code:code(c)},false));
});

test("Khởi động lại giữ đúng thư, đúng liên kết và chỉ xử lý một lần",async t=>{
  const {apply,db,shared,code,dir}=setup(t);
  const original=apply();
  const key=(await import("node:fs")).readFileSync(join(dir,".admission-key"));
  const reopened=admissions(db,{placement:shared.exam,testMail:true,mailKey:key});
  assert.equal(code(reopened.current("a").application),code(original));
  assert.equal(reopened.current("other").application,null);
  assert.ok(!JSON.stringify(db.prepare("SELECT * FROM mail_outbox").all()).includes(code(original)));
  await reopened.consume("a",{code:code(original)},false);
  await assert.rejects(shared.admit.consume("a",{code:code(original)},false));
});
test("Hàng đợi thử lại sau khi mở lại SQLite giữ id và nội dung",async t=>{
  const {apply,db,shared,admit,code,decision,admin}=setup(t);
  const pending=await admit.consume("a",{code:code(apply())},false);
  let clock=Date.now();
  const sent=[],options={mailKey:Buffer.alloc(32,3),placement:shared.exam,now:()=>clock,
    transport:async mail=>{sent.push(mail);return sent.length===1?"temporary":"accepted"}};
  const worker=admissions(db,options);
  worker.decide(admin,pending.id,decision(pending,"changes",{fields:["name"],message:"Sửa tên"}));
  await worker.flush();
  clock+=61000;
  await admissions(db,options).flush();
  assert.equal(sent.length,2);
  assert.deepEqual(sent[0],sent[1]);
  assert.equal(worker.current("a").application.mail.state,"accepted");
});
test("AI khách giữ chỗ, hoàn lượt nếu lỗi, chống gửi hai thẻ và khóa giữa chừng",async t=>{
  const {shared:{journey:j},admin}=setup(t);
  const d={group:"chat",unit:0,text:"Meet me tomorrow.",accepted:true};
  const done=async()=>({hint:"ask"});
  await assert.rejects(j.suggest("user",{...d,accepted:false},done));
  await assert.rejects(j.suggest("user",d,async()=>{throw Error("timeout")}));
  assert.equal(j.trial("user").features.chat.used,0);
  let finish;
  const wait=j.suggest("user",d,()=>new Promise(r=>finish=r));
  await assert.rejects(j.suggest("user",d,done),{status:409});
  assert.throws(()=>j.trial("user",d),{status:409});
  assert.equal((await j.suggest("user",{...d,group:"writing"},done)).features.writing.remaining,0);
  finish({hint:"ask"});
  assert.equal((await wait).features.chat.remaining,4);
  await assert.rejects(j.suggest("user",d,done),{status:409});
  await assert.rejects(j.suggest("user",{...d,unit:1},async()=>{
    j.config(admin,{scope:"*",module:"chat",mode:"off",message:"",limit:5});return done()
  }),{status:403});
  assert.equal(j.trial("user").features.chat.used,1);
});
test("Chính sách theo lịch trả lại quyền thường trực và giữ nguyên lượt khách",async t=>{
  const {db,admin}=setup(t);
  const {journey}=await import("../backend/journey.js");
  let now=1000;
  const j=journey(db,{enrollment:id=>id===4?{classId:"C1"}:null},null,()=>now);
  const set=(scope,mode,extra={})=>j.config(admin,{module:"video",scope,mode,message:"",limit:2,...extra});
  const period={timed:true,starts:1500,ends:2000};
  const role={role:"student",id:2},cls={role:"student",id:4};
  const r=set("@students","view");
  set("C1","open");
  assert.throws(()=>set("guest","off",{rev:r.rev}),{status:409});
  assert.throws(()=>set("*","off",{...period,ends:1400}),{status:400});
  assert.throws(()=>j.config(cls,{}),{status:403});
  set("*","maintenance",period);
  assert.equal(j.caps(role).video.mode,"view");
  assert.equal(j.caps(cls).video.mode,"open");
  assert.equal(j.trial("a",{group:"video",unit:0}).features.video.used,1);
  now=1500;
  assert.equal(j.caps(cls).video.mode,"maintenance");
  assert.throws(()=>j.trial("a",{group:"video",unit:1}),{status:403});
  now=2000;
  assert.equal(j.caps(cls).video.mode,"open");
  assert.equal(j.caps(role).video.mode,"view");
  assert.equal(j.trial("a").features.video.remaining,1);
  assert.equal(set("*","inherit",{timed:true}).windows.length,0);
});
