const assert=require("node:assert/strict");
module.exports=async({p,visit,size,q,click,snap,args,ctx,base,errors,role,sleep})=>{
  const server=args.includes("node");
  await visit("grammar-lab?trial=1&lesson=basics");
  assert.equal(await p.locator("[data-lesson]").count(),2);
  assert.equal(await p.locator("#bank").count(),0);
  if(server){
    const data={name:"Lumi Test",email:"learn@example.test",level:"A1",password:require("node:crypto").randomUUID()};
    assert.ok((await ctx.request.post(base+"/api/auth/register",{data})).ok());
  }else await role(3);
  await visit("grammar-lab");
  await q('[data-filter="A1"]').waitFor();
  const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await size(1280);await snap("catalog");
  for(const name of ["A1","A2","B1","B2","C1","Tất cả"]){
    await click('[data-filter="'+name+'"]');
    const cards=await p.locator('[data-lesson]:visible').count();
    assert.ok(cards>0);if(name==="Tất cả")assert.equal(cards,15);
  }
  for(let i=3;i<=14;i++){
    await size([320,390,768,1105,1280,1440][(i-3)%6]);await fits();
    await click('[data-lesson="'+i+'"]');await q("#bank").waitFor();
    await fits();
    const complete=async()=>{
      const n=await p.locator("[data-piece]").count();
      for(let j=0;j<n;j++)await click('[data-piece="'+j+'"]');
      assert.match(await q("#result").innerText(),/Khớp câu mẫu/);
    };
    await complete();await click("#undo");assert.equal(await q("#result").innerText(),"");
    await click("#switch");await complete();await fits();
    await snap("lesson"+i);
    await click("#practice");
    if(i===3){
      await click('[data-answer="2"]');await click('[data-answer="1"]');await click("#next");
      await p.reload();await click("#resume");await q("#practice").waitFor();
      assert.match(await q("#practice").innerText(),/2 \/ 6/);
      await click("#practice");
      for(let j=1;j<6;j++){await click('[data-answer="1"]');await click("#next")}
      await q('[name="answer"]').fill("I have a red pen.");await p.locator('[name="answer"]').last().fill("We have three blue pencils.");
      await click('[name="self"]');await click("#apply button");await q("#return").waitFor();
      await fits();await click("#return");
      await q("[data-flag]").waitFor({state:"attached"});
    }else await click("#library");
    await q("#resume").waitFor();
  }
  assert.deepEqual(errors,[]);console.log("course OK");
};
