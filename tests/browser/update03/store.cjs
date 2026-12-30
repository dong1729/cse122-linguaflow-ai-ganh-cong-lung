const assert=require("node:assert/strict");
module.exports=async({ctx,base,admin,p,visit,q,click,snap,size,b,errors,sleep,outfile,invite})=>{
  assert.ok((await ctx.request.post(base+"/api/auth/login",{data:admin})).ok());
  await size(1440);await visit("admin-dashboard");await click('a[href$="features.html"]');await click('a[href="packages.html"]');
  await q("#publish:enabled").waitFor();
  const editor=q("#json"),sample=JSON.parse(await editor.inputValue());
  sample.items[1].slot="x";await editor.fill(JSON.stringify(sample));await sleep(400);
  assert.match(await q("#validation").innerText(),/slot/);assert.ok(await q("#publish").isDisabled());
  sample.items[1].slot="body";sample.items[1].price=20;
  await editor.fill(JSON.stringify(sample));await click("#format");await q("#publish:enabled").waitFor();
  for(const w of [320,390,768,1440]){
    await size(w);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await snap("workshop"+w);
  }
  await click("#publish");await q("#undo0").waitFor();
  const c=await b.newContext({viewport:{width:1150,height:850}});
  const signup=await c.request.post(base+"/api/auth/register",{data:{name:"Học Viên",email:"shop@example.test",invite,password:require("node:crypto").randomUUID()}});
  assert.ok(signup.ok(),String(signup.status()));const {user}=await signup.json();
  const log={studentId:user.id,kind:"grammar",resourceId:601,correct:2,total:2,minutes:2,status:"completed",date:new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Ho_Chi_Minh"})};
  const res=await c.request.post(base+"/api/coursework",{data:{operations:[{entity:"progressLogs",values:log}]}});
  assert.ok(res.ok(),(await res.text()).slice(0,100));
  const wallet=async()=>(await c.request.get(base+"/api/rewards")).json();
  const before=await wallet();
  assert.ok(before.goods.some(g=>g.id==="lumi_cloud_cape"));
  const claim=await c.request.post(base+"/api/rewards",{data:{action:"claim",key:"start",expectedRevision:before.revision,requestId:"fullshop"}});
  assert.ok(claim.ok(),(await claim.text()).slice(0,110));
  const member=await c.newPage();member.on("pageerror",e=>errors.push(e.message));member.setDefaultTimeout(5200);
  const shop=async()=>{
    await member.goto(base+"/pages/student-personal-learning.html#/rewards");
    await member.click('[data-do=tab][data-key=shop]');
  };
  await shop();
  await member.click('[data-do=pick][data-key=lumi_cloud_cape]');await member.click('[data-do=buy]');await member.click("[data-ok]");
  await member.waitForSelector('[data-do=unequip][data-key=lumi_cloud_cape]');
  await member.screenshot({path:outfile+"/wear.jpg"});
  p.once("dialog",d=>d.accept()); // Hoàn tác có bước xác nhận.
  await click("#undo0");await q("#undo0").waitFor({state:"detached"});
  await member.reload();await shop();await member.waitForSelector('[data-do=pick][data-key=scarf_sunrise]');
  assert.equal(await member.locator('[data-do=pick][data-key=lumi_cloud_cape]').count(),0);
  await member.click('[data-do=tab][data-key=closet]');await member.waitForSelector('[data-do=pick][data-key=lumi_cloud_cape]');
  const w=await wallet();assert.equal(w.equipped.body,"lumi_cloud_cape");assert.equal(w.balance,0);
  assert.deepEqual(errors,[]);console.log("Workshop OK");
};
