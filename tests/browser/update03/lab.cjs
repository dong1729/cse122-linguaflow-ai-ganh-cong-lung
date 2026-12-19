const assert=require("node:assert/strict");
module.exports=async({p,visit,size,q,click,snap,args,ctx,base,errors,role,sleep})=>{
 const server=args.includes("node");
 await visit("grammar-lab?story=1");
 await click("#story-next");assert.match(await q(".question").innerText(),/finished/);
 await click("#story-next");assert.match(await q(".question").innerText(),/Tomorrow/);
 await q("#story-topic").selectOption("1");await click("#answer1");assert.match(await q("#reason").innerText(),/Đúng/);
 await size(320);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await snap("story");
 await size(1280);await snap("comparison");await size(390);
 await visit("trial?skill=grammar");await click("[data-lesson='2']");await click("#books");
 assert.match(await q(".parts").innerText(),/three books/);
 await click("#dial");await q("#who").selectOption("I");await click("#since");
 assert.match(await q(".parts").innerText(),/since two/);
 await q("#style").selectOption("question");
 await q("#time").focus();await p.keyboard.press("ArrowLeft");assert.match(await q(".parts").innerText(),/yesterday/);
 await p.keyboard.press("ArrowRight");
 await click("#motion");await click("#mode");
 if(args.includes("gl")){
   await q(".webgl canvas").waitFor();
   await size(1280);await sleep(1200);await snap("scene3d");
   await click("#books");await sleep(480);await snap("stack3d");
   await click("#motion");assert.equal(await p.locator(".webgl canvas").count(),0);
   await click("#motion");await q(".webgl canvas").waitFor();
 }
 for(const width of [320,390,768,1105,1440]){
   await size(width);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),String(width));
   await snap("lab"+width);
 }
 await click("#mode");await q("#style").selectOption("positive");await click("#books");await snap("library");
 await click("#practice");await click('[data-answer="2"]');
 for(let i=0;i<6;i++){await click('[data-answer="1"]');await click("#next")}
 const t=p.locator("textarea");
 await t.nth(0).fill("I have done my homework.");await t.nth(1).fill("I have been studying for two hours.");
 await click("[name=self]");await click("#apply button");await q("#return").waitFor();
 await p.reload();await q("#resume").waitFor();assert.match(await q("#flow").innerText(),/Đạt ngay/);
 await click("summary");await q("[data-flag]").click();await sleep(180);
 await snap("notebook");
 if(server){
   const data={name:"Học Viên",email:"lab@example.test",level:"B1",password:require("node:crypto").randomUUID()};
   assert.ok((await ctx.request.post(base+"/api/auth/register",{data})).ok());
 }else await role(3);
 for(const [path,link] of [["student-grammar","#lab-link"],["student-personal-learning#/grammar","a[href='grammar-lab.html']"]]){
   await visit(path);await click(link);await q("#resume").waitFor();
   assert.equal(await p.locator("[data-lesson]").count(),15);
   await click('[data-lesson="1"]');await click("#practice");
   if(path==="student-grammar"){await click('[data-answer="1"]');await click("#next")}
   await q("[data-answer]").waitFor();
   assert.match(await q("#flow").innerText(),/2\/6/);
 }
 assert.deepEqual(errors,[]);console.log("Grammar UI OK");
};
