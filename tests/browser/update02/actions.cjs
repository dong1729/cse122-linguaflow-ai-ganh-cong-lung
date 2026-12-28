const assert=require('node:assert/strict');
module.exports=async({p,visit,role,q,click,sleep,errors,snap,size,ctx,base,args})=>{
 const node=args.includes("node");
 if(node){
  const auth=await ctx.request.post(base+"/api/auth/register",{data:{name:"Linh",email:"w@example.test",password:require('node:crypto').randomBytes(18).toString("hex"),level:"B1",terms:"on"}});
  assert(auth.ok());
 }else{await visit();await role(7)}
 await visit("student-personal-learning#/write");
 const area=q('#writeArea'),text="I am agree with you.";
 await area.fill(text);await click("[data-coach] button");
 await click("[data-coach] button:text('Áp dụng')");
 assert.equal(await area.inputValue(),"I agree with you.");await snap("edit");
 await click("[data-coach] button:text('Hoàn tác')");assert.equal(await area.inputValue(),text);
 if(node){
  p.once("dialog",d=>d.accept());await click("[data-coach] button:text('FreeLLMAPI')");
  await q("[data-coach] button:text('Áp dụng')").waitFor({timeout:30000});
  console.log("coach",await q("[data-coach] [role=status]").innerText());await snap('fallback');
  assert.equal(await area.inputValue(),text);assert.deepEqual(errors,[]);return;
 }
 console.log("PASS edit");
 await role(5);await visit("teacher-dashboard");await q("#report-assignment").selectOption({index:1});assert(p.url().includes("assignment="));await snap("class");
 await role(6);await visit("admin-dashboard");await q("#metric-period").selectOption('7');await snap("period");
 await visit("admin-user-management");await q("#user-sort").selectOption('id');await q("#role-filter").selectOption("student");await snap("admin");console.log("PASS scopes");
 await role(7);await visit("student-listening?lesson=plans");
 await click('[data-act=read]');await click('[data-choice="4"]');await click('[data-act=next]');
 await q('[data-field=gap]').fill("four");await click('[data-act=next]');await click('[data-act=save]');
 await q('[data-field=reply]').fill("Could we meet at six instead?");await click('[data-act=next]');
 await q("[data-act=again]").waitFor();await snap("complete");assert.deepEqual(errors,[]);console.log("PASS read");
 await click('[data-lab=read]');await q('[data-compose] input').fill("Could we meet at four instead?");await click('[data-lab=write]');
 assert.match(await q(".lf-bridge [role=status]").innerText(),/khác/);
 await q('[data-compose] input').fill("Can we meet at five instead?");await click('[data-lab=write]');await click('[data-lab=speak]');
 assert.match(await q('.lf-bridge h3').innerText(),/3\/4/);await snap("spoken");
 await p.clock.setFixedTime(new Date(Date.now()+86400000));await visit('student-dashboard');await click("details:has(.lf-bridge) summary");
 assert.match(await q('.lf-bridge').innerText(),/Đã đến lúc/);await q(".lf-bridge h3").scrollIntoViewIfNeeded();await snap("tomorrow");console.log("PASS tomorrow");
 await visit("student-personal-learning#/profile");await click('[data-pref="lab"] summary');await click('[data-option="sentence"]');
 await visit('student-dashboard');assert.equal(await p.locator('[data-lab=listen]').count(),0);assert.deepEqual(errors,[]);console.log('PASS lab off');
 await role(5);await visit("teacher-dashboard");await click("details.card summary:has-text('Soạn 5 phút')");
 const section="details.card:has(summary:has-text('Soạn 5 phút')) ";
 await click(section+"input");await q(section+"select").selectOption({index:0});
 await q(section+"textarea").fill("Please write about the lesson in your own words. Use two examples.");
 await click(section+"button");await q("#editor [name=title]").waitFor();assert.match(await q("#editor [name=description]").inputValue(),/Please write/);
 await snap("teacherDraft");assert.deepEqual(errors,[]);console.log("PASS private teacher draft");

}
