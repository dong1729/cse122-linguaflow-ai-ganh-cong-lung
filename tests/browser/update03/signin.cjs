const assert=require("node:assert/strict");
module.exports=async({p,base,ctx,q,size,snap,click})=>{
 for(const width of [1440,390,320]){
  await size(width);await p.goto(base+"/index.html?login=1");await q(".lf-signin[open]").waitFor();
  await p.locator(".lf-welcome-load").waitFor({state:"hidden"});
  await p.waitForTimeout(250);await snap("signin"+width);
  assert.ok(await q("#modal").evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await click(".lf-show-password");assert.equal(await q("[name=password]").getAttribute("type"),"text");
  await p.keyboard.press("Escape");
 }
 for(const file of ["grammar-course","grammar-scenes"]){
  const src=await (await ctx.request.get(base+"/js/domain/"+file+".js")).text();
  assert.ok(src.includes("library")&&src.includes("routine")&&!src.includes("notebooks"));
 }
};
