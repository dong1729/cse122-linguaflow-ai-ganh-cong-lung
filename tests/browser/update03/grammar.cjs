// Regression checks for the two existing routes.
const assert=require("node:assert/strict");
module.exports=async({p,ctx,base,visit,role,snap,q,click,sleep,args,errors,invite})=>{
 const node=args.includes("node");
 p.on("console",m=>{if(m.type()==="error")console.log("console",m.text().slice(0,100))});
 p.on("response",r=>{if(r.url().includes("/api/"))console.log(r.status(),new URL(r.url()).pathname)});
 const hub="student-personal-learning#/grammar";
 for(const key of ["student-grammar",hub]){
   await visit(key);
   console.log("guest",key,new URL(p.url()).pathname, (await q("body").innerText()).slice(0,60));await snap("guest"+(key===hub?"hub":"solo"));
 }
 if(node){
   const data={invite,email:"gram@test.example",name:"Học viên A",level:"A2",password:require("node:crypto").randomBytes(20).toString("hex"),terms:"on"};
   const res=await ctx.request.post(base+"/api/auth/register",{data});assert.ok(res.ok(),String(res.status()));
 }else await role(7);
 await visit("student-dashboard");
 await click(".mobile-menu");
 await click('a[href$="student-grammar.html"]');
 if(node){
   await q(".gc").waitFor();
   await visit("student-grammar?classic=1");
 }
 await q("#grammar-level").waitFor();
 console.log("catalog",await q("#grammar-list").innerText());await snap("solo");
 if(await p.locator("[data-grammar-answer]").count()){
   await click('.grammar-question .option');
   assert.equal(await q('[data-grammar-answer="0"]').isChecked(),true);
   await q("#grammar-level").selectOption("B1");await q("#grammar-level").selectOption("A2");
   assert.match(await q("#grammar-answered").innerText(),/^1\/2/);
   await q("#grammar-level").selectOption("C1");await q("#grammar-level").selectOption("A2");
   assert.ok(await q("[data-grammar-answer]").isChecked());await snap("empty");
   await click("[data-grammar]");
   for(let turn=0;turn<2;turn++){
     for(const f of await p.locator(".grammar-question").all())if(!await f.locator("input:checked").count()) await f.locator(".option").first().click();
     await q("#grammar-form [type=submit]").dblclick();await sleep(800);
     console.log("submit",turn,await q("#grammar-result").innerText(),await q("#grammar-error").innerText());
     if(!turn)await click("#grammar-form [type=reset]");
   }
   await p.reload();await q("#grammar-level").waitFor();assert.match(await q("#grammar-result").innerText(),/câu đúng/);
 }
 await visit(hub);await q("[data-gq]").waitFor();await snap("hub");
 const wrong=await p.evaluate(()=>LF.data.grammarPoints.find(g=>g.id==="perfect").quiz.answer===0?1:0);
 await click('[data-gq=perfect][data-gi="'+wrong+'"]');await click("[data-tab=mistakes]");await snap("mistakes");
 await click("[data-tab=lessons]");await click(".quiz-opt.right");console.log("solved before",await p.locator(".gram-head:has-text('Đã luyện')").count());await sleep(400);
 console.log("before reload",await q(".gram-list").innerText().then(t=>t.slice(0,145)));
 await p.reload();await q(".gram-list").waitFor();console.log("solved after",await p.locator(".gram-head:has-text('Đã luyện')").count());assert.ok(await p.locator(".gram-head:has-text('Đã luyện')").count());console.log("after reload",await q(".gram-list").innerText().then(t=>t.slice(0,145)));
 if(!node){
   await p.evaluate(()=>{const k="linguaflow.db.v1",d=JSON.parse(localStorage.getItem(k));d.quizzes=[];localStorage.setItem(k,JSON.stringify(d))});
   await visit("student-grammar");await q("#grammar-detail").waitFor();
   assert.equal(await p.locator("#grammar-form").count(),0);console.log("removed all quizzes",await q("#grammar-detail").innerText());
 }
 assert.deepEqual(errors,[]);
}
