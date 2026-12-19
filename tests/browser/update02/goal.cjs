const assert=require('node:assert/strict');
module.exports=async({p,base,ctx,q,visit,snap,click,sleep,errors,args})=>{
if(args.includes('node')){
 const account={name:"Người kiểm thử",email:"sample@example.test",password:require("node:crypto").randomBytes(18).toString("hex"),level:"B1",terms:"on"};
 const res=await ctx.request.post(base+'/api/auth/register',{data:account});if(!res.ok())throw Error(await res.text());await ctx.clearCookies();
 await visit("student-personal-learning#/profile");
 console.log(p.url());await q('dialog [name=email]').fill(account.email);await q('dialog [name=password]').fill(account.password);
 await click("dialog button[type=submit],dialog button.primary");
}else await visit("student-personal-learning#/profile");
await q('[data-adjust]').waitFor();console.log("link",p.url());await snap('profile');await click('[data-adjust]');await click('[data-min="30"]');await sleep(300);
await click('[data-pref="appearance"]>summary');await click('[data-appearance=dark]');await sleep(200);await snap('dark');
if(args.includes("node")){
 await click('[data-pref=voice]>summary');
 await p.locator('.lf-voice .voices').nth(1).selectOption("mac");
 await q('#lf-rate').selectOption("0.9");
 await p.locator('.lf-voice [data-play]').nth(1).click();
 await p.locator('.lf-voice p').filter({hasText:"Đã phát xong"}).first().waitFor({timeout:35000});
 await p.locator('.lf-voice [data-use]').nth(1).click();
 await sleep(750);
 const r=await ctx.request.get(base+"/api/preferences");const a=await r.json();assert.equal(a.minutes,30);assert.equal(a.theme,"dark");assert.equal(a.accent,"GB");assert.equal(a.rate,.9);console.log("PASS SQLite",a.rev);await p.evaluate(()=>localStorage.clear());
}
await click('.lf-dock a:first-child');await q(".lf-goal-link").waitFor();await p.reload();await q(".lf-goal-link").waitFor();
assert.match(await q(".lf-goal-link").innerText(),/60 XP/);assert(await p.locator('body.dark').count());await snap("goal");if(args.includes("node")){
 await visit("student-personal-learning#/profile");
 await click('[data-pref=voice]>summary');
 assert.match(await q(".lf-voice summary").innerText(),/Anh–Anh.*0\.9/);
}
assert.deepEqual(errors,[]);await click(".lf-dock a:nth-child(2)");await sleep(220);await snap("practice");console.log("PASS",await q(".lf-goal-link").innerText(),await q("#practice").boundingBox(),errors);
}
