const assert=require("node:assert/strict");
module.exports=async({p,visit,size,q,click,snap,args,ctx,base,errors,role,sleep})=>{
 if(args.includes("node")){
  const data={name:"Bảo An",email:"menus@example.test",level:"A2",password:require("node:crypto").randomUUID()};
  assert.ok((await ctx.request.post(base+"/api/auth/register",{data})).ok());
 }else{await visit();await role(3)}
 const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await size(1440);await visit("student-dashboard");
 await q("#app-sidebar .nav-link").waitFor();await q(".learning-today").waitFor();await sleep(400);await snap("overview");
 for(const [i,path] of ["student-dashboard","student-personal-learning#/path","student-grammar","student-personal-learning#/profile","student-personal-learning#/listen"].entries()){
   await visit(path);await q(".sidebar nav a").waitFor();
   assert.equal(await p.locator(".sidebar nav a").count(),19);
   assert.equal(await p.locator(".sidebar nav [aria-current=page]").count(),1);
   await fits();await snap("sidebar"+i);
 }
 await size(390);await click(".lf-open-nav");await q(".lf-nav-dialog[open]").waitFor();await p.keyboard.press("Escape");await size(1440);
 await click('.sidebar a[href$="#/planner"]');await p.waitForURL(/#\/planner/);
 await click('.sidebar a[href$="#/grammar"]');await p.waitForURL(/#\/grammar/);
 await click('.sidebar a[href$="#/flashcards"]');await p.waitForURL(/#\/flashcards/);
 for(const width of [320,390,768,920,921,1105,1440]){
   await size(width);await sleep(100);await fits();await snap('size'+width);
   if(width<=920){
     await click(".lf-open-nav");
     await q(".lf-nav-dialog[open] .side-nav").waitFor();await snap("drawer"+width);
     await p.keyboard.press("Escape");await q(".lf-nav-dialog").waitFor({state:"detached"});
   }
 }
 await size(390);await click(".lf-open-nav");await click('.lf-nav-dialog a[href$="#/path"]');await p.waitForURL(/#\/path/);
 await click(".lf-open-nav");await click('.lf-nav-dialog a[href$="student-video.html"]');await p.waitForURL(/student-video.html/);await q(".mobile-menu").waitFor();
 await click(".mobile-menu");await sleep(350);await snap("drawerNative");await p.keyboard.press("Escape");
 assert.deepEqual(errors,[]);console.log("sidebar OK");
};
