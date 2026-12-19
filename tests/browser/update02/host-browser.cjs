const assert=require("node:assert/strict");
module.exports=async({p,admin,ctx,base,q,click,size,role,visit,snap,sleep,errors})=>{
 await visit();
 if(admin) {
  await visit("register");await q("[name=invite]").waitFor();
  assert.ok((await ctx.request.post(base+"/api/auth/login",{data:admin})).ok());
  await visit("admin-dashboard");
  const button=p.getByText("Kiểm tra máy chủ",{exact:true});
  await button.click();await sleep(440);await snap("system");
  assert.match(await q("body").innerText(),/FFmpeg/i);
 } else await role(6);
 await size(1105);
 await visit("admin-config");await q("[data-edit]").waitFor();
 assert.equal(await p.locator("[data-code='1'] [data-store]").count(),0);
 await click('a[href="?tab=topics"]');
 const edit="[data-edit='101']",save="#editor [type=submit]",name="#editor [name=name]";
 await q(edit).waitFor();await snap("topics");
 const tab=await ctx.newPage();
 tab.setDefaultTimeout(7000);if(!admin)await tab.addInitScript(()=>sessionStorage.setItem("linguaflow.session",JSON.stringify({id:6})));await tab.goto(p.url());await tab.locator(edit).click();
 await click("[data-refs='101']");assert.ok(await p.locator("#editor li").count());await click(save);
 await click(edit);await q(name).fill("Everyday   English");await q("#editor [name=order]").fill("1");
 assert.match(await q("#impact").innerText(),/Everyday/);
 await click(save);await p.locator("#editor").waitFor({state:"hidden"});
 await p.getByText("Everyday English",{exact:false}).first().waitFor();
 await tab.locator(name).fill("Khác tab");await tab.locator(save).click();
 await tab.locator("#editor .form-error").filter({hasText:/lại|phiên bản/i}).waitFor();await tab.close();
 await click("#create");await q(name).fill("eVERYDAY    ENGLISH");await click(save);
 await p.locator("#editor .form-error").filter({hasText:/tồn tại/i}).waitFor();await click("[data-close]");
 async function flip(label){
  await click("[data-store='101']");await click(save);
  await p.locator("[data-store='101']").filter({hasText:label}).waitFor();
 }
 await flip("Khôi phục");await flip("Lưu trữ");await size(390);await snap("topics-phone");
 if(admin) {
   const c=await (await ctx.request.get(base+"/api/catalog")).json();
   assert.equal(c.topics.find(t=>t.id===101).name,"Everyday English");
   assert.ok(!JSON.stringify(c).includes("ownerId"));
 }
 await visit("guest-lessons");await p.getByText("Everyday English",{exact:false}).first().waitFor();await snap("public-catalog");
 if(admin){const r=await p.goto(base+"/pages/missing/path-404.html");assert.equal(r.status(),404);await sleep(600);await snap("missing");assert.ok(await p.locator("main a").count());}
 assert.deepEqual(errors,[]);console.log("OK W25 stable IDs, refs, duplicate, archive, restore, conflict, guest catalog",!!admin);
}
