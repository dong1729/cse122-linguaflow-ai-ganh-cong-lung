const assert=require("node:assert/strict");
module.exports=async({ctx,p,b,admin,base,invite,visit,click,q,size,snap,errors,sleep})=>{
 const client=await b.newContext();
 try{
  const data={email:"time@example.test",name:"Hà Ly",password:require("crypto").randomUUID(),level:"A2",invite};
  assert.ok((await client.request.post(base+"/api/auth/register",{data})).ok());
  assert.ok((await ctx.request.post(base+"/api/auth/login",{data:admin})).ok());
  const mode=async()=>(await (await client.request.get(base+"/api/me/capabilities")).json()).features.video.mode;
  p.on("dialog",d=>d.accept());
  await size(1440);await visit("features");
  await q('#settings [name="scope"]').fill("@students");
  await q('#settings [name="module"]').selectOption("video");
  await q('#settings [name="mode"]').selectOption("view");await click("#settings button");
  await q("[data-row]").waitFor();assert.equal(await mode(),"view");
  await click("[data-row]");await click('[name="timed"]');
  await q('#settings [name="mode"]').selectOption("maintenance");
  await q('[name=message]').fill("Đang bảo trì thư viện");
  await snap("form");
  await click("#settings button");await q('[data-row="1"]').waitFor();
  assert.equal(await mode(),"maintenance");
  await q("#search-rule").fill("hoc qua video");assert.equal(await p.locator("[data-row]:visible").count(),2);
  await click("[data-row]");await size(320);await sleep(300);
  await q("[name=ends]").scrollIntoViewIfNeeded();await snap("time320");
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await q('#settings [name="mode"]').selectOption("inherit");await click("#settings button");
  await q('[data-row="1"]').waitFor({state:"detached"});assert.equal(await mode(),"view");
  assert.deepEqual(errors,[]);console.log("Timed policies, filtering and cancel OK");
 }finally{await client.close()}
};
