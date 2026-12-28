const assert=require("node:assert/strict");
const crypto=require("node:crypto");
module.exports=async({p,b,base,ctx,q,visit,snap,click,sleep,errors,args})=>{
 assert.ok(args.includes("node"),"Requires isolated Node backend");
 const newAccount=(name)=>({name:"Học viên "+name,email:name+"@example.test",password:crypto.randomBytes(20).toString("hex"),level:"B1",terms:"on"});
 const account=newAccount("First"),second=newAccount("Second");
 const auth=async(device,action,data)=>{
   const res=await device.request.post(base+"/api/auth/"+action,{data});
   assert.ok(res.ok(),action+" "+res.status());
 };
 const get=async device=>await (await device.request.get(base+"/api/preferences")).json();
 const prefs="student-personal-learning#/profile";
 const choose=async (page,minutes)=>{
   await page.locator("[data-adjust]").click();
   await page.locator('[data-min="'+minutes+'"]').click();
 };
 const synced=async page=>page.waitForFunction(()=>document.querySelector("[data-pref-sync]")?.textContent.startsWith("Đã lưu"));
 const device=await b.newContext({reducedMotion:"reduce",viewport:{width:1280,height:920}});
 await device.route("**/*",r=>r.request().url().startsWith(new URL(base).origin)?r.continue():r.abort());
 const desktop=await device.newPage();
 desktop.setDefaultTimeout(7000);
 desktop.on("pageerror",e=>errors.push(e.message));
 try{
   await auth(ctx,"register",account);await visit(prefs);
   const alias="Nguyễn Hoàng Anh Thư";
   await click("[data-edit-name]");await q("#pfNameInput").fill("N<bad>");
   await click('.modal [data-action="1"]');await sleep(210);
   assert.equal(await q("#pfNameInput").isVisible(),true);
   assert.equal((await get(ctx)).rev,0);
   await q("#pfNameInput").fill(alias);await click('.modal [data-action="1"]');
   await synced(p);await sleep(300);assert.equal((await get(ctx)).alias,alias);
   await choose(p,30);await synced(p);
   assert.equal((await get(ctx)).minutes,30);
   await auth(device,"login",account);await desktop.goto(base+"/pages/student-personal-learning.html#/profile");
   await synced(desktop);
   assert.equal(await desktop.evaluate(()=>LF.store.getProfile().minutes),30);
   assert.equal(await desktop.evaluate(()=>LF.store.getProfile().name),alias);
   console.log("PASS cross-device initial profile, invalid alias blocked");

   await ctx.setOffline(true);
   await choose(p,45);await q('#pref-warning [data-pref-action="retry"]').waitFor();
   await choose(p,60);await q('#pref-warning [data-pref-action="retry"]').waitFor();
   await snap("offline");assert.equal((await get(device)).minutes,30);
   await ctx.setOffline(false);await synced(p);assert.equal((await get(device)).minutes,60);
   console.log("PASS offline edits coalesced, reconnect");
   await choose(desktop,10);
   await desktop.locator('[data-pref-action="refresh"]').click();
   await desktop.locator('[data-pref-action="server"]').waitFor();
   assert.match(await desktop.locator("#pref-warning").innerText(),/10.+60/);
   await desktop.locator('[data-pref-action="server"]').click();
   await desktop.waitForFunction(()=>window.LF?.store?.getProfile()?.minutes===60);
   await choose(desktop,45);await synced(desktop);
   assert.equal((await get(ctx)).minutes,45);
   await choose(p,20);await click('[data-pref-action="refresh"]');
   await q('[data-pref-action="mine"]').waitFor();await snap("compare");
   await click('[data-pref-action="mine"]');await synced(p);
   assert.equal((await get(device)).minutes,20);
   console.log("PASS 409 and both explicit choices");
   await ctx.setOffline(true);await choose(p,30);await q('[data-pref-action="retry"]').waitFor();
   // Browser is offline, APIRequestContext still models an independent session
   // change via a different tab by restoring only that tab's cookie.
   const other=await b.newContext();await auth(other,"register",second);
   await ctx.clearCookies();await ctx.addCookies(await other.cookies());await other.close();
   await ctx.setOffline(false);
   await q('[data-pref-action="refresh"]').waitFor();
   assert.match(await q("#pref-warning").innerText(),/Phiên đăng nhập/);
   assert.deepEqual(await get(ctx),{rev:0});
   await click('[data-pref-action="refresh"]');await p.waitForFunction(()=>window.LF?.store?.getProfile()?.name.includes("Second"));await q("[data-adjust]").waitFor();assert.equal(await p.evaluate(()=>LF.store.getProfile().minutes),20);
   assert.equal(await p.locator("#pref-warning").count(),0);
   assert.equal(await q("body").innerText().then(t=>t.includes(alias)),false);
   assert.equal((await get(device)).minutes,20);
   console.log("PASS pending profile did not transfer into another signed-in account");
   for(const slug of ["admin-dashboard","admin-config","admin-user-management"]){
     await visit(slug);
     await q("#app h1").waitFor();
     assert.match(await q("#app h1").innerText(),/không có quyền/);
     assert.equal(await p.locator("#app table").count(),0);
     if(slug==="admin-dashboard")await snap("denied");
   }
   for(const path of ["/api/admin/users","/api/admin/audit","/api/admin/system"]){
     const res=await ctx.request.get(base+path);assert.equal(res.status(),403,path);
   }
   console.log("PASS student denied on three admin screens and APIs");
   await ctx.clearCookies();await auth(ctx,"login",account);await visit(prefs);await synced(p);
   assert.equal((await get(device)).minutes,30);
   console.log("PASS resumed pending edit only as original owner");
   const before=(await get(ctx)).rev;
   await p.route("**/api/preferences", r=>r.fulfill({status:503,body:"Unavailable"}),{times:1});
   await choose(p,45);await q('[data-pref-action="retry"]').waitFor();await synced(p);
   assert.equal((await get(device)).minutes,45);
   assert.equal((await get(device)).rev,before+1);
   console.log("PASS transient failure automatically retried");
   await p.route("**/api/preferences", async r=>{await r.fetch();await r.abort("failed")},{times:1});
   await choose(p,60);await q('[data-pref-action="retry"]').waitFor();
   assert.equal((await get(device)).minutes,60);
   await p.reload();await synced(p);
   assert.equal(await p.evaluate(()=>LF.store.getProfile().minutes),60);
   assert.equal((await get(device)).rev,before+2);
   assert.equal(await p.locator("#pref-warning").count(),0);
   console.log("PASS lost acknowledgement reconciled on reload with one revision");
   assert.deepEqual(errors,[]);
 }catch(e){
   console.log("mobile",(await q("body").innerText()).slice(0,450),"desktop",(await desktop.locator("body").innerText()).slice(0,420));
   await snap("error");throw e;
 }finally{await device.close()}
}
