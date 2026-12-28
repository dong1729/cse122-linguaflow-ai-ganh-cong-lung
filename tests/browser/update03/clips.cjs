const assert=require("node:assert/strict");
module.exports=async({p,q,snap,size,click,visit,sleep,errors})=>{
 await visit("trial?skill=video");
 for(const id of [1,2]){
   if(id===2)await visit("trial?skill=video");
   await p.waitForFunction(()=>document.getElementById("film")?.duration>=60,null,{timeout:4800});
   const clip=q("#film");
   const duration=await clip.evaluate(v=>v.duration);
   console.log("clip",id,duration);assert(duration<=90);
   await click("#after");await p.waitForFunction(()=>document.querySelector("#film").currentTime>4);
   await p.waitForFunction(()=>document.querySelector("#cue-count").textContent==="Câu 2 / 14");await clip.evaluate(v=>v.pause());
   assert.ok(await q("#cue-vi").isVisible());assert.ok((await q("#cue-vi").innerText()).length>5);
   await click("#translate");assert.equal(await q("#cue-vi").isVisible(),false);
   await click("#translate");assert.ok(await q("#cue-vi").isVisible());await snap("clip"+id);
   await click("#term");assert.match(await q("#meaning").innerText(),/ · /);
   const line=await q("#cue").innerText();
   await click("#hide");assert.equal(await q("#cue-vi").isVisible(),false);await q("#dictate").fill(line);await click("#check");
   assert.match(await q("#reveal").innerText(),/Chính xác/);
   await p.reload();await q("#cue").waitFor();assert.equal(await q("#dictate").inputValue(),line);
   await p.waitForFunction(()=>document.getElementById("film")?.duration>=60);await click("#repeat");await sleep(250);await click("#repeat");
   await q("#film").evaluate(v=>{v.pause();v.currentTime=v.duration-1});
   await p.waitForFunction(()=>document.querySelector("#cue-count").textContent.includes("14 / 14"));
   assert.ok(await q("#cue-vi").isVisible());await size(320);await snap("last"+id);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await size(960);await snap("wide"+id);
   await click("#done");await p.getByText(/Bạn đã luyện theo video/).waitFor();
 }
 await visit("trial?skill=video");assert.equal(await q("#film").count(),0);
 assert.deepEqual(errors,[]);console.log("clips OK");
};
