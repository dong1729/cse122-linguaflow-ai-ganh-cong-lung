const assert=require("node:assert/strict");
module.exports=async({p,visit,size,q,click,snap,ctx,base,errors,admin,invite,sleep})=>{
 const stats=base+"/api/admin/admission-stats";
 assert.equal((await ctx.request.get(stats)).status(),401);
 const trial=await ctx.request.post(base+"/api/placement/attempts",{data:{}});
 assert.ok(trial.ok(),String(trial.status()));
 assert.ok((await ctx.request.post(base+"/api/auth/login",{data:admin})).ok());
 const result=await (await ctx.request.get(stats)).json();
 assert.deepEqual(result.counts,[1,0,0,0,0,0]);
 assert.equal(Object.hasOwn(result.rows[0],"guest"),false);
 assert.equal((await ctx.request.get(stats+"?from=2027-02-29")).status(),400);
 const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await size(1440);await visit("admin-dashboard");await q("#ops-search").waitFor();await snap("admin");
 await q("#ops-search").fill("cambridge");assert.equal(await p.locator("#ops-links a").count(),1);
 await click("#ops-links a");await click("#cambridge summary");await snap("cambridge");
 assert.equal(await p.locator("#cambridge [data-cambridge]").count(),3);
 for(const link of await p.locator("[data-cambridge]").all()){
   assert.equal(await link.getAttribute("target"),"_blank");
   assert.match(await link.getAttribute("rel"),/noreferrer/);
 }
 await size(320);await fits();await snap("sources320");
 await visit("features");await q("[data-stage]").waitFor();
 await q(".report-row").waitFor();await fits();await snap("report320");
 await click('[data-stage="1"]');await q(".report-row").waitFor({state:"detached"});
 await size(1440);await q("#cohort [name=until]").fill("2020-01-01");await click("#cohort button");
 await q('[data-stage="0"][aria-pressed=true]').waitFor();
 assert.equal(await q('[data-stage="0"] strong').innerText(),"0");await click('#cohort [type=reset]');
 await q(".report-row").waitFor();await snap("report");
 assert.equal((await ctx.request.post(base+"/api/auth/logout",{data:{}})).status(),200);
 const data={invite,name:"Học viên",email:"ref@example.test",level:"B1",password:require("node:crypto").randomUUID()};
 assert.ok((await ctx.request.post(base+"/api/auth/register",{data})).ok());
 await visit("student-dashboard");await click("#cambridge summary");await q("[data-cambridge]").waitFor();
 await visit("student-dictionary");await click(".lex-options summary");await q("[data-cambridge]").waitFor();
 assert.equal((await ctx.request.get(stats)).status(),403);
 assert.deepEqual(errors,[]);console.log("operations OK");
};
