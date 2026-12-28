const assert=require("node:assert/strict");
const {execFileSync}=require("node:child_process");

module.exports=async({visit,role,p,ctx,base,click,snap,q,errors,size,sleep,args})=>{
 const server=args.includes('node');
 const draft=guest=>p.evaluate(isGuest=>{
   const key=Object.keys(localStorage).find(x=>x.startsWith("lf.ipa.1.")&&x.includes("trial-")===isGuest);
   return key?JSON.parse(localStorage.getItem(key)):null;
 },guest);
 async function frame(name,widths=[1280,390,320]){
   for(const w of widths){
     await size(w);await sleep(80);
     const spill=await p.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth);
     if(spill||w!==320)await snap(name+"-"+w);
     assert.ok(spill<=1,name+" width "+w+" overflow "+spill);
   }
   await size(1280);
 }
 async function listen(guest,retry=false){
   assert.equal((await draft(guest)).part,"listen");
   if(retry){
     for(let i=0;i<4;i++)await click("[data-skip]");
     assert.equal((await draft(guest)).choices.length,0);
   }
   const {targets}=await draft(guest);
   for(const [i,n] of targets.entries()){
     assert.equal(await q("[data-pick]").isDisabled(),true);
     await click("[data-quiz-play]");
     await q("[data-pick]:enabled").waitFor({timeout:15000});
     await click('[data-pick="'+(retry&&i===1?1-n:n)+'"]');
     assert.ok(await q("[data-pick]").isDisabled());
     await click("[data-forward]");
   }
   await q("[data-mic]").waitFor();
 }
 async function speak(){
   await click("[data-mic]");await q("[data-mic].is-live").waitFor();
   await sleep(1200);await click("[data-mic]");
   await q(".ipa-signal i").waitFor();
   assert.equal(await p.locator(".ipa-signal i").count(),84);
   assert.match(await q(".ipa-preview audio").getAttribute("src"),/^blob:/);
   await click("[data-remove]");
   assert.equal(await q(".ipa-preview audio").getAttribute("src"),null);
 }
 const route=base+"/api/pronunciation/recognize";
 const send=(data,consent=true)=>ctx.request.post(route,{data,headers:{"content-type":"application/octet-stream",...(consent?{"x-lf-consent":"once"}:{})},timeout:60000});
 async function recognition(){
   assert.equal((await send(Buffer.alloc(18000),false)).status(),400);
   assert.equal((await send(Buffer.alloc(1200))).status(),413);
   if(!args.includes("whisper"))return;
   const pcm=execFileSync("ffmpeg",["-v","error","-ss","10.8702","-t","1.5378","-i","assets/video/trial-ipa/3.mp4","-ac","1","-ar","16000","-f","s16le","pipe:1"]);
   const res=await send(pcm);
   const reply=await res.json();
   console.log("Whisper",res.status(),reply);
   assert.equal(res.status(),200);
   assert.match(reply.text,/fish|big/i);
   assert.equal((await send(pcm)).status(),429);
 }
 try{
   await size(1280);await visit("trial?skill=pronunciation");
   if(server)assert.equal((await send(Buffer.alloc(18000))).status(),401);
   await q("[data-start]").waitFor();
   assert.match(await q(".ipa-movie img").getAttribute("src"),/i.ytimg.com\/vi\/TNFKG0yvDx4/);
   assert.equal(await p.locator(".ipa-chips [data-sample]").count(),8);
   await frame("trial");
   await click("[data-video]");
   assert.match(await q(".ipa-movie iframe").getAttribute("src"),/youtube-nocookie.com\/embed\/TNFKG0yvDx4/);
   await click("[data-slow]");assert.equal(await q(".ipa-movie iframe").count(),0);
   await click("[data-start]");
   await frame("listen");await listen(true,true);
   await frame("read");
   if(args.includes("voice"))await speak();
   assert.equal(await p.locator("[data-recognize]").count(),0);
   await click(".ipa-record summary");await q(".ipa-record input").fill('seat');
   await click(".ipa-record form button");await click("[data-reject]");
   assert.equal((await draft(true)).marks[0],null);
   await q(".ipa-record input").fill('sit');
   await click(".ipa-record form button");await click("[data-accept]");
   assert.deepEqual((await draft(true)).marks[0],{score:100,method:"typed"});
   await click("[data-forward]");await p.reload();
   await q("[data-mic]").waitFor();
   assert.equal((await draft(true)).index,1);
   for(let i=1;i<=10;i++)await click("[data-skip]");
   await q(".ipa-ring").waitFor();assert.equal(await q(".ipa-ring.passed").count(),0);
   await frame("result");
   await click("[data-revisit]");assert.equal((await draft(true)).index,1);
   await click("[data-self='100']");await click("[data-forward]");await click("#done");
   await p.waitForFunction(()=>!document.querySelector(".ipa-result"));
   assert.equal(await draft(true),null);
   console.log("Guest quiz, practice, typed, consent, recovery and result OK");
   if(server){
     const data={email:"ipa@example.test",name:"Bảo An",level:"B1",password:require("node:crypto").randomUUID()};
     const res=await ctx.request.post(base+"/api/auth/register",{data});
     assert.ok(res.ok(),String(res.status()));await recognition();
   }else{await visit();await role(7)}
   await visit("student-pronunciation");await q("[data-continue]").waitFor();
   assert.equal(await p.locator(".ipa-tile").count(),7);
   assert.equal(await p.locator(".ipa-tile [data-unit]").count(),44);
   await frame("overview",[1440,1024,768,390,320]);
   await q("[data-filter]").fill("sit");
   await click('[data-filter-list] [data-unit="3"]');
   await frame("member");await click("[data-start]");
   await listen(false);await frame("read-member");
   assert.equal(await p.locator("[data-recognize]").count(),Number(server));
   for(let i=0;i<11;i++){
     await click('[data-self="100"]');
     await click("[data-forward]");
   }
   await q(".ipa-ring.passed").waitFor();await q("[data-next-lesson]:enabled").waitFor();
   assert.equal(await q(".ipa-ring b").textContent(),"100");
   assert.equal(await draft(false),null);
   await frame("passed");
   await click("[data-next-lesson]");assert.equal((await draft(false)).id,4);
   await p.reload();await q("[data-continue]").waitFor();
   assert.match(await q("#ipa-course").innerText(),/1\s*\/\s*44/);
   await click("[data-continue]");assert.equal((await draft(false)).id,4);
   await click("[data-home]");await click("[data-pairs]");await q(".ipa-lab [data-mic]").waitFor();
   assert.deepEqual(errors,[]);
   console.log("Member 7 groups, 44 sounds, passed, persisted, resume and sentence lab OK");
 }catch(e){
   console.log("Screen",p.url(),(await q("body").innerText()).slice(-500));
   await snap("failure");throw e;
 }
};
