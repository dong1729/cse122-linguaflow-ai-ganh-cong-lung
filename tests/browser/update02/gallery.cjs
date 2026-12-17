const assert=require('node:assert/strict');
module.exports=async({p,visit,q,click,sleep,role,snap,errors})=>{
 await visit("!missing/404-test");
 const home=await q('.not-found-actions a').getAttribute('href');await click(".not-found-actions a");await p.waitForLoadState('domcontentloaded');await sleep(200);
 console.log("404 →",home,p.url());assert.doesNotMatch(p.url(),/missing/);
 await visit("state-gallery");assert.ok(await p.locator(".state-card").count()>=9);
 for(const button of await p.locator("[data-demo-action]:enabled").all())await button.click();
 await click("#theme");await snap("states");await role(7);
 await visit("lumi-gallery");
 const snapshot=()=>p.evaluate(()=>Object.entries(localStorage).filter(([k])=>!k.includes('theme')));
 const before=await snapshot();
 for (const option of await p.locator("#outfit option").all()){
   const value=await option.getAttribute("value");
   await q("#outfit").selectOption(value);
   assert.equal(await p.locator(".lf-scene").count(),39);
   if(value?.startsWith("scene:"))assert.equal(await q(".lf-scene").getAttribute("data-scene"),value.slice(6));
 }
 await q("#outfit").selectOption("pilot");await snap("pilot");
 await click("#motion");await click("#night");
 await q("body.dark.moving").waitFor();await q("#outfit").selectOption("orbit");await snap("orbit");
 assert.deepEqual(await snapshot(),before);assert.deepEqual(errors,[]);
 console.log("PASS 404, states, Lumi",await p.locator("#outfit option").count());
}
