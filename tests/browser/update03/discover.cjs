const assert=require("node:assert/strict");
module.exports=async({visit,p,q,click,size,snap,errors,sleep})=>{
 await size(1280);await visit("trial");await q("[data-skill]").waitFor();
 const count=()=>p.locator(".trial-tile:visible").count();
 assert.equal(await count(),16);
 await snap("overview");await click('[data-topic="1"]');assert.equal(await count(),6);
 await q("#trial-query").fill("LUYEN NGHE");assert.equal(await count(),1);
 await q("#trial-query").fill("zxx");await q("#trial-none").waitFor();
 await q("#trial-query").fill("");await click('[data-topic="0"]');
 const fit=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 for(const width of [320,390,768,1105,1440]){
  await size(width);await sleep(320);await fit();await snap("trial"+width);
 }
 await click("#mode");await snap("dark");await click("#mode");
 await click('[href="?skill=grammar"]');await q("[data-lesson]").waitFor();
 await snap("grammar");await fit();await size(320);await fit();assert.deepEqual(errors,[]);console.log("Discovery OK");
};
