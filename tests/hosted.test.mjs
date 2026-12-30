import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {fileURLToPath} from "node:url";
import {once} from "node:events";
import {spawn,execFileSync} from "node:child_process";
import {randomBytes} from "node:crypto";
import {provider} from "../backend/ai-provider.js";

const root=fileURLToPath(new URL("../",import.meta.url));
const random=()=>randomBytes(18).toString("hex");
test("separate hosted AI credentials from the local CLI",()=>{
  const localKey=random();
  assert.equal(provider({FREELLMAPI_API_KEY:localKey}).credential(),localKey);
  const hosted={LF_HOSTED:"1",LF_USE_CODEX_KEY:"1",FREELLMAPI_API_KEY:localKey};
  assert.equal(provider(hosted).credential(),"");
  const remote={LF_AI_BASE_URL:"https://ai.example.test/v1/",LF_AI_MODEL:"example/test:free"};
  for(const url of ["http://example.test/v1","https://foo@example.test/v1","https://ai.example.test/v1?key=hidden","http://127.0.0.1:9999/v1"])
    assert.throws(()=>provider({...hosted,...remote,LF_AI_BASE_URL:url}));
  assert.equal(provider({...remote,...hosted}).credential(),"");
  assert.equal(provider({...remote,FREELLMAPI_API_KEY:localKey}).credential(),"");
  assert.equal(provider({...remote,...hosted,LF_AI_KEY:"server"}).credential(),"server");
  assert.equal(provider(remote).endpoint,"https://ai.example.test/v1/chat/completions");
});
test("filtered service, invitation, restart, private media, backup and restore", {timeout:290000},async t=>{
  const temp=fs.mkdtempSync(join(tmpdir(),"lf-release-"));
  const site=join(temp,"service"),data=join(temp,"store"),snapshot=join(temp,"backup"),restored=join(temp,"restored");
  const invite=random(),password=random();
  const alice={name:"Student One",email:"one@example.test",level:"B1",password,invite};
  const bob={...alice,email:"two@example.test"};
  const admin={email:"operations@example.test",password:random()};
  const env={...process.env,VIDEO_DATA_DIR:data,PORT:"0",HOST:"127.0.0.1",LF_HOSTED:"1",
    LF_SIGNUP_CODE:invite,LF_AI_MODEL:"",LF_AI_BASE_URL:"",LF_AI_KEY:"",LF_USE_CODEX_KEY:""};
  const run=(cmd,args=[],extra={})=>execFileSync(process.execPath,[cmd,...args],{cwd:site,env:{...env,...extra},stdio:"pipe"});
  let child,url,output="";
  async function stop(){
    if(child?.exitCode===null){const closed=once(child,"exit");child.kill();await closed;}
    child=null;
  }
  t.after(async()=>{await stop();fs.rmSync(temp,{recursive:true,force:true});});
  execFileSync(process.execPath,["scripts/build-server.mjs",site],{cwd:root,stdio:"pipe"});
  const names=fs.readdirSync(site,{recursive:true});
  assert.ok(names.includes("Dockerfile"));
  assert.deepEqual(names.filter(n=>/\.sqlite|local-data|\.env|\.codex|prompts-log|\.bak|(^|\/)output\//.test(n)),[]);
  const seed=JSON.parse(fs.readFileSync(join(site,"assets/data/db.json")));
  for(const key of ["users","progressLogs","drafts","quizResults","assignments","submissions","cardReviews","videoProgress"])assert.deepEqual(seed[key],[]);
  run("scripts/create-admin.mjs",[],{LF_ADMIN_EMAIL:admin.email,LF_ADMIN_PASSWORD:admin.password});
  async function start(dir){
    child=spawn(process.execPath,["server.js"],{cwd:site,env:{...env,VIDEO_DATA_DIR:dir},stdio:["ignore","pipe","pipe"]});
    child.stdout.on("data",s=>output+=s);
    let err="";child.stderr.on("data",s=>err+=s);
    const [first]=await Promise.race([once(child.stdout,"data"),once(child,"exit").then(()=>{throw Error(err);})]);
    url=first.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0];
  }
  const call=async(path,cookie="",values,expected=200,headers={})=>{
    const binary=Buffer.isBuffer(values);
    const response=await fetch(url+path,{method:values?"POST":"GET",headers:{
      cookie,"content-type":binary?"video/mp4":"application/json",...headers},
      body:values?(binary?values:JSON.stringify(values)):undefined,signal:AbortSignal.timeout(260000)});
    assert.equal(response.status,expected,path+" · got "+response.status);
    return response;
  };
  async function account(route,data){
    const response=await call("/api/auth/"+route,"",data);
    const raw=response.headers.get("set-cookie");
    assert.match(raw,/HttpOnly; SameSite=Lax; Path=\/; Max-Age=\d+; Secure/);
    return raw.split(";")[0];
  }
  await start(data);
  assert.equal((await (await call("/api/health")).json()).ok,true);
  const html=await (await call("/pages/register.html")).text();
  assert.ok(html.includes("lf-invite")&&!html.includes(invite)&&!html.includes("lf-trial"));
  const missing=await call("/old/deep/path","",undefined,404,{accept:"text/html"});
  assert.match(await missing.text(),/data-page="not-found"/);
  await call("/api/auth/register","",{...alice,invite:"bad"},403);
  const a=await account("register",alice),b=await account("register",bob),ops=await account("login",admin);
  await call("/api/admin/ai","",undefined,401);
  await call("/api/admin/ai",a,{action:"enable",vendor:"gemini"},403);
  await call("/api/admin/ai",ops,{action:"enable",vendor:"other"},422);
  const settings=await (await call("/api/admin/ai",ops,{action:"disable"})).json();
  assert.equal(settings.enabled,false);
  assert.equal(Object.hasOwn(settings,"key"),false);
  await call("/api/admin/system",a,undefined,403);
  const status=await (await call("/api/admin/system",ops)).json();
  assert.ok(status.storage&&status.secure&&status.gated&&status.freeMiB>0);
  assert.equal(status.provider,null);
  assert.ok(!JSON.stringify(status).includes(temp));
  await call("/api/preferences",a,{rev:0,patch:{minutes:30,theme:"dark"}});
  await call("/api/preferences",a,{rev:0,patch:{minutes:45}},409);
  assert.equal((await (await call("/api/preferences",b)).json()).rev,0);
  let media;
  if(status.ffmpeg&&status.ffprobe){
    const file=fs.readFileSync(join(site,"assets/video/lesson-1.mp4"));
    const uploaded=await (await call("/api/studio/upload",a,file)).json();
    if(process.env.LF_TEST_WHISPER==="1"){
      assert.ok(status.whisper&&status.model&&status.captions);
      assert.match(uploaded.origin,/Whisper/);
      assert.ok(uploaded.segments.length);
      t.diagnostic(uploaded.origin+" · "+uploaded.segments.length+" segments");
    }
    media="/api/studio/media/"+uploaded.media;
    await call("/api/studio",a,{media:uploaded.media,title:"A private clip",segments:uploaded.segments.length?uploaded.segments:
      [{start:0,end:1,text:"Could we meet at four instead?"}]});
    await call(media,b,undefined,404);
    await call(media,"",undefined,401);
    await call(media,a,undefined,416,{Range:"bytes=-"});
    assert.deepEqual(Buffer.from(await (await call(media,a,undefined,206,{Range:"bytes=0-13"})).arrayBuffer()),file.subarray(0,14));
    await call("/private-media/"+uploaded.media,a,undefined,404);
  }else if(process.env.LF_TEST_WHISPER==="1")assert.fail("FFmpeg required");
  for(const path of ["/.env","/data/shared.sqlite","/server.js","/backend/ai-provider.js","/scripts/backup.mjs","/local-data/video-learning.json","/Dockerfile"])
    await call(path,ops,undefined,404);
  await stop();await start(data);
  assert.equal((await (await call("/api/preferences",a)).json()).minutes,30);
  if(media)await call(media,a);
  await stop();
  run("scripts/backup.mjs",["save",data,snapshot]);
  assert.throws(()=>run("scripts/backup.mjs",["restore",snapshot,data]));
  run("scripts/backup.mjs",["restore",snapshot,restored]);
  await start(restored);
  await call("/api/preferences",a,undefined,401);
  const again=await account("login",alice);
  assert.equal((await (await call("/api/preferences",again)).json()).theme,"dark");
  if(media)await call(media,again);
  await stop();
  fs.appendFileSync(join(snapshot,"video-learning.json"),"\n");
  assert.throws(()=>run("scripts/backup.mjs",["restore",snapshot,join(temp,"broken")]));
  for(const value of [admin.email,alice.email,invite,password,admin.password,a,b])assert.ok(!output.includes(value));
});
