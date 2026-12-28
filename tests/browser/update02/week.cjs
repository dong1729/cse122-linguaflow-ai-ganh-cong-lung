const assert=require("node:assert/strict");
module.exports=async({p,base,visit,q,click,role,size,sleep,errors,snap})=>{
  await p.clock.setFixedTime(new Date("2026-12-30T11:42:00Z"));
  await visit();await role(7);
  await visit("student-personal-learning#/planner");
  await q(".lf-plan-grid button").waitFor();
  assert.equal(await p.locator(".lf-plan-grid button").count(),7);
  await snap("mobile");
  await click("[data-week='1']");
  assert.equal(await q("[data-day]").getAttribute("data-day"),"2027-01-04");
  await click("[data-week='0']");await click("[data-shift]");
  assert.match(await q(".lf-block").innerText(),/21:00/);
  await click("[data-unshift]");
  await click(".lf-block summary");await click(".lf-block details[open] [data-move]");
  await q(".lf-plan-day [role=alert]").waitFor();
  await size(1280);await snap("wide");
  await click("[data-undo]");assert.equal(await p.locator(".lf-plan-day [role=alert]").count(),0);
  await click(".lf-plan-reminder summary");await click("#remind-week [name=enabled]");
  await q("[name=time]").fill("23:20");await click("#remind-week button");
  assert.match(await q("#remind-week [role=alert]").innerText(),/yên lặng/);
  await q("[name=time]").fill("20:10");await click("#remind-week button");
  await p.reload();await q(".lf-plan-reminder summary").waitFor();
  assert.match(await q(".lf-plan-reminder summary").innerText(),/20:10/);
  await click(".lf-plan-reminder summary");await click("#remind-week [name=enabled]");await click("#remind-week button");
  assert.match(await q(".lf-plan-reminder summary").innerText(),/Đang tắt/);
  assert.deepEqual(errors,[]);console.log("OK week boundary, move/undo, hours, reminders persisted");
}
