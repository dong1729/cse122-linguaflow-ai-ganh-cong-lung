const assert=require("node:assert/strict");
module.exports=async({outfile,b,ctx,p,admin,invite,base,q,visit,click,snap,size,errors})=>{
 const url=base+"/api/reader";
 assert.equal((await ctx.request.get(url)).status(),401);
 const learner=await b.newContext({viewport:{width:390,height:844},locale:"vi-VN"});
 try{
  const s=await learner.newPage();s.setDefaultTimeout(6500);
  const data={email:"reader@example.test",name:"An Mai",password:require("crypto").randomUUID(),level:"A2",invite};
  assert.ok((await learner.request.post(base+"/api/auth/register",{data})).ok());
  assert.ok((await ctx.request.post(base+"/api/auth/login",{data:admin})).ok());
  p.on("dialog",d=>d.accept());
  await size(1440);await visit("reader");await q("#compose").waitFor();await snap("edit");
  await click("#compose button");await q("#change0").waitFor();
  assert.deepEqual((await (await learner.request.get(url)).json()).rows,[]);
  await click("#change0");await p.getByText("Đã xuất bản.",{exact:true}).waitFor();
  await s.goto(base+"/pages/reader.html");await s.click("#start0");await s.waitForSelector("#pick0");
  assert.equal(await s.locator("#reader-result").count(),0);
  await q("[name=title]").fill("Version two");await q("[name=answer]").selectOption("1");
  await click("#compose button");await q("#change1").waitFor();await click("#change0");await p.getByText("Đã xuất bản.",{exact:true}).waitFor();
  await s.reload();await s.click("#start1");await s.click("#pick0");await s.getByText(/Chính xác!/).waitFor();
  await s.screenshot({path:outfile+"/result.jpg"});
  await click("#change1");await p.getByText("Đã khôi phục.",{exact:true}).waitFor();
  await size(320);await snap("history320");
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.deepEqual(errors,[]);console.log("Reader edition isolation OK");
 }finally{await learner.close()}
};
