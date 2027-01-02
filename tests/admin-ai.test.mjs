import test from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync,statSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {configureAI,aiStatus,loadAI,complete,hearSpeech} from "../backend/ai-provider.js";
import {checkResponse} from "../backend/coach.js";

const signal=new AbortController().signal;
const ask=send=>complete({body:{messages:[{content:"Exercise"}]},signal},v=>v,undefined,send);
function success(vendor,data={ok:true}){
  const text=JSON.stringify(data);
  return Response.json(vendor==="gemini"?{candidates:[{finishReason:"STOP",content:{parts:[{text}]}}]}:
    vendor==="claude"?{content:[{type:"text",text}]}:{choices:[{message:{content:text}}]});
}
test("Admin AI · khóa riêng từng hãng, hủy, mất kết nối và thu âm",async t=>{
  const dir=mkdtempSync(join(tmpdir(),"lf-ai-"));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  loadAI(dir);
  for(const [vendor,host] of Object.entries({gemini:"generativelanguage.googleapis.com",openai:"api.openai.com",claude:"api.anthropic.com"})){
    const key="test-only-placeholder-"+vendor;
    const enable={action:"enable",key,vendor};
    const send=async (url,init)=>{
      assert.equal(new URL(url).hostname,host);
      assert.equal(init.redirect,"error");
      assert.ok(!url.includes(key));
      assert.ok(JSON.stringify(init.headers).includes(key));
      return success(vendor);
    };
    const info=await configureAI(enable,send);
    assert.equal(info.enabled,true);
    assert.equal(JSON.stringify(info).includes(key),false);
    // Windows không có quyền kiểu POSIX, statSync luôn trả 0o666.
    if(process.platform!=="win32")assert.equal(statSync(join(dir,".env-campus-ai")).mode&0o777,0o600);
    loadAI(dir);
    assert.equal((await ask(send)).value.ok,true);
    if(vendor==="claude")await assert.rejects(hearSpeech(Buffer.alloc(44),signal,send));
    else{
      const speech=await hearSpeech(Buffer.alloc(44),signal,async(url,init)=>{
        if(vendor==="openai"){
          assert.equal(init.body.get("file").size,44);
          return Response.json({text:"Hello"});
        }
        assert.equal(JSON.parse(init.body).contents[0].parts[1].inlineData.mimeType,"audio/wav");
        return success(vendor,{text:"Hello"});
      });
      assert.equal(speech.text,"Hello");
    }
    await assert.rejects(configureAI({action:"enable",vendor:vendor==="gemini"?"claude":"gemini"},send));
    await assert.rejects(ask(async()=>new Response(null,{status:429})));
    assert.equal(aiStatus().reason,"busy");
    await configureAI(enable,send);
    await assert.rejects(ask(async()=>new Response(null,{status:401})));
    assert.equal(aiStatus().enabled,false);
    await configureAI(enable,send);
    await assert.rejects(ask(async()=>{
      await configureAI({action:"disable"});
      return success(vendor);
    }));
    let sent=false;
    await assert.rejects(ask(()=>{sent=true}));
    assert.equal(sent,false);
    // Mất mạng khi kiểm tra lại không làm mất khóa đã lưu, khóa bị từ chối thì bỏ.
    await assert.rejects(configureAI({action:"enable",vendor},async()=>{throw Error("offline")}));
    assert.equal(aiStatus().managed,true);
    await configureAI({action:"enable",vendor},send);
    await assert.rejects(configureAI({action:"enable",vendor},async()=>new Response(null,{status:401})));
    assert.equal(aiStatus().managed,false);
    await configureAI(enable,send);
    await configureAI({action:"remove"});
    assert.equal(aiStatus().managed,false);
  }
});
test("Nhận xét không thể tự ghi điểm",()=>{
  const result=checkResponse("review",{}, {feedback:"Clear argument.",reason:"Có ví dụ.",score:10});
  assert.equal(Object.hasOwn(result,"score"),false);
  assert.throws(()=>checkResponse("draft",{}, {feedback:""}));
});
