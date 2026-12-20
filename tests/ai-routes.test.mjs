import test from "node:test";
import assert from "node:assert/strict";
import {complete,routes} from "../backend/ai-provider.js";
const opts={body:{messages:[]},signal:new AbortController().signal};
const ids=["auto","gpt-oss-20b"];
test("local model fallback never applies to external or hosted providers",()=>{
 const env={LF_AI_FALLBACKS:"auto,gpt-oss-20b"},p={model:"auto"};
 assert.deepEqual(routes(env,p),ids);
 assert.deepEqual(routes({...env,LF_HOSTED:"1"},p),["auto"]);
 assert.deepEqual(routes(env,{...p,remote:true}),["auto"]);
});
test("retry unavailable and malformed results but stop on denied requests",async()=>{
 for(const status of [200,429,502,401,403]){
   const calls=[];
   const result=complete(opts,v=>v,ids,async (url,o)=>{
     calls.push(JSON.parse(o.body).model);
     return calls.length===1?new Response("invalid",{status}):Response.json({choices:[{message:{content:'{"ok":true}'}}]});
   });
   if([401,403].includes(status)){await assert.rejects(result);assert.equal(calls.length,1)}
   else{assert.deepEqual(await result,{value:{ok:true},model:ids[1]});assert.deepEqual(calls,ids)}
 }
});
