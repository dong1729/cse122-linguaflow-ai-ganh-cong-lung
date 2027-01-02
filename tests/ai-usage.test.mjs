import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {mkdtemp,rm,readFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {aiUsage} from "../backend/ai-usage.js";
import {aiStatus,chain,configureAI,configureBackup,loadAI,runAI} from "../backend/ai-provider.js";

const main="test-main-key-000000000",backup="test-backup-key-0000000";
const ask={messages:[{role:"system",content:"JSON"},{role:"user",content:"hi"}],schema:{type:"object"}};
const gemini=text=>Response.json({candidates:[{finishReason:"STOP",content:{parts:[{text}]}}],usageMetadata:{promptTokenCount:12,candidatesTokenCount:5}});
const chat=text=>Response.json({choices:[{finish_reason:"stop",message:{content:text}}],usage:{prompt_tokens:7,completion_tokens:3}});
const isGroq=url=>new URL(url).hostname==="api.groq.com";
async function setup(t){
  const dir=await mkdtemp(join(tmpdir(),"lf-ai-"));
  t.after(async()=>{loadAI(join(dir,"none"));await rm(dir,{recursive:true,force:true})});
  loadAI(dir);
  const good=async url=>isGroq(url)?chat('{"ok":true}'):gemini('{"ok":true}');
  await configureAI({action:"enable",vendor:"gemini",key:main},good);
  await configureBackup({action:"backup-enable",key:backup},good);
  return dir;
}
const signal=()=>AbortSignal.timeout(5000);

test("Hết hạn mức ở dịch vụ chính thì chuyển sang dự phòng và ghi cả hai lượt",async t=>{
  await setup(t);
  const db=new DatabaseSync(":memory:"),usage=aiUsage(db);
  const seen=[];
  const send=async(url,options)=>{
    seen.push(url);
    assert.ok(!url.includes(main)&&!url.includes(backup));
    if(!isGroq(url))return new Response("",{status:429});
    const body=JSON.parse(options.body);
    assert.equal(body.response_format.json_schema.strict,true);
    assert.equal(body.max_tokens,undefined);
    return chat('{"answer":"yes"}');
  };
  const reply=await usage.run({id:4},"tutor",()=>runAI(ask,{signal:signal(),send}));
  assert.equal(reply.label,"Groq");
  assert.equal(seen.length,2);
  assert.deepEqual(db.prepare("SELECT vendor,attempt,outcome,input_tokens FROM ai_usage ORDER BY id").all().map(r=>({...r})),
    [{vendor:"gemini",attempt:1,outcome:"limited",input_tokens:null},{vendor:"groq",attempt:2,outcome:"ok",input_tokens:7}]);
  assert.equal(aiStatus().provider,"Groq");
  assert.equal(aiStatus().providers[0].paused,true);
  assert.ok(!JSON.stringify(aiStatus()).includes("test-"));
});
test("Chỉ gửi tới dịch vụ người dùng đã đồng ý",async t=>{
  await setup(t);
  const hosts=[];
  await assert.rejects(runAI(ask,{signal:signal(),allow:["Google Gemini"],send:async url=>{hosts.push(new URL(url).hostname);return new Response("",{status:503})}}),{status:503});
  assert.deepEqual(hosts,["generativelanguage.googleapis.com"]);
});
test("Một câu trả lời hỏng không làm cả lớp mất AI",async t=>{
  await setup(t);
  await configureBackup({action:"backup-remove"});
  let n=0;
  const reply=await runAI(ask,{signal:signal(),validate:v=>{if(!v.good)throw Error();return v},send:async()=>gemini(++n===1?"not json":'{"good":1}')});
  assert.equal(n,2);
  assert.equal(reply.value.good,1);
  assert.equal(aiStatus().enabled,true);
});
test("Yêu cầu bị từ chối vì nội dung không xóa khóa, khóa sai thì chuyển dự phòng",async t=>{
  await setup(t);
  await runAI(ask,{signal:signal(),send:async url=>isGroq(url)?chat("{}"):new Response('{"error":"bad schema"}',{status:400})});
  assert.equal(aiStatus().managed,true);
  await runAI(ask,{signal:signal(),send:async url=>isGroq(url)?chat("{}"):new Response('{"error":"API key not valid"}',{status:400})});
  assert.equal(aiStatus().managed,false);
  assert.equal(aiStatus().provider,"Groq");
});
test("Đổi khóa chính vẫn giữ khóa dự phòng, tắt AI thì dừng tất cả, bật lại được",async t=>{
  const dir=await setup(t);
  await configureAI({action:"disable"});
  assert.deepEqual(chain(),[]);
  await configureAI({action:"resume"});
  assert.equal(aiStatus().providers.length,2);
  loadAI(dir);
  assert.equal(aiStatus().providers.length,2);
  assert.ok((await readFile(join(dir,".env-campus-ai"),"utf8")).includes(backup));
  await configureAI({action:"remove"});await configureBackup({action:"backup-remove"});
  await assert.rejects(configureAI({action:"resume"}),/Chưa có khóa/);
});
test("Khóa đặt trên máy chủ được dùng, OpenAI không bao giờ tự bật",async t=>{
  await setup(t);
  await configureAI({action:"remove"});await configureBackup({action:"backup-remove"});
  loadAI(join(tmpdir(),"lf-ai-missing"));
  const rows=chain({LF_GEMINI_KEY:"host-gemini-key",LF_GROQ_KEY:"host-groq-key",OPENAI_API_KEY:"x",LF_OPENAI_KEY:"y"});
  assert.deepEqual(rows.map(r=>r.vendor),["gemini","groq"]);
});
test("Giới hạn theo người, theo lớp và công tắc từng tính năng",async()=>{
  const db=new DatabaseSync(":memory:");
  let now=Date.parse("2026-12-31T10:00:00+07:00");
  const usage=aiUsage(db,()=>now),audits=[];
  const audit=(...a)=>audits.push(a);
  const row=()=>db.prepare("INSERT INTO ai_usage(at,day,user_id,feature,attempt,vendor,model,outcome,ms) VALUES(?,?,?,?,?,?,?,?,?)").run(now,"2026-12-31",7,"draft",1,"gemini","m","ok",900);
  usage.save({id:1},{rules:[{feature:"draft",enabled:true,daily:2}]},audit);
  row();
  assert.equal(usage.allowance({id:7},"draft").left,1);
  let release;
  const held=usage.run({id:7},"draft",()=>new Promise(r=>release=r));
  await assert.rejects(usage.run({id:7},"draft",async()=>1),{status:429});
  release(1);await held;
  row();
  await assert.rejects(usage.run({id:7},"draft",async()=>1),{status:429});
  assert.equal(await usage.run({id:8},"draft",async()=>1),1);
  usage.save({id:1},{rules:[{feature:"all",enabled:true,daily:2}]},audit);
  await assert.rejects(usage.run({id:8},"draft",async()=>1),/Lớp đã dùng hết/);
  now+=86400000;
  assert.equal(await usage.run({id:7},"draft",async()=>1),1);
  usage.save({id:1},{rules:[{feature:"tutor",enabled:false,daily:5}]},audit);
  await assert.rejects(usage.run({id:7},"tutor",async()=>1),{status:403});
  assert.equal(audits.length,3);
  for(const bad of [null,{},{rules:[{feature:"x",enabled:true,daily:1}]},{rules:[{feature:"draft",enabled:1,daily:1}]},{rules:[{feature:"draft",enabled:true,daily:1.5}]}])
    assert.throws(()=>usage.save({id:1},bad),{status:400});
  const report=usage.report(7);
  assert.equal(report.daily.length,7);
  assert.equal(report.total.calls,2);
  assert.equal(report.total.people,1);
  assert.throws(()=>usage.report(999),{status:400});
});
