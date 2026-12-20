// Check first-attempt feedback and persisted learning records on an empty account.
const assert=require("node:assert/strict");
module.exports=async({p,ctx,base,visit,q,click,errors})=>{
  const data={name:"Demo study",email:"study@example.test",password:require("node:crypto").randomUUID(),level:"B1"};
  assert.equal((await ctx.request.post(base+"/api/auth/register",{data})).status(),200);
  const read=async()=> (await ctx.request.get(base+"/api/coursework")).json();
  await visit("student-dictionary");
  await q("#dict-input").fill("library");
  await q("#dict-input").press("Enter");
  await p.locator("#dict-result").filter({hasText:/thư viện/i}).waitFor();
  await visit("student-flashcard");
  assert.ok(await q("[data-rating]").isDisabled());
  const front=await q("#flip").innerText();
  await q("#flip").press("Enter");
  assert.notEqual(await q("#flip").innerText(),front);
  const saved=p.waitForResponse(r=>r.url().endsWith("/api/coursework")&&r.request().method()==="POST");
  await p.locator("[data-rating]").nth(2).click();
  assert.ok((await saved).ok());
  await p.reload();
  assert.equal((await read()).cardReviews.length,1);
  console.log("PASS dictionary and flashcard");
  await visit("student-quiz");
  await click("[data-quiz]");
  await click("#start-exam");
  const items=p.locator("#quiz-form fieldset");
  await items.first().waitFor();
  for(let i=0;i<await items.count();i++){
    await items.nth(i).locator(".option").first().click();
    assert.ok(await items.nth(i).locator("input").first().isDisabled());
    assert.match(await items.nth(i).locator("[data-explanation]").innerText(),/Chính xác|Cùng xem lại/);
  }
  await click("#quiz-form [type=submit]");
  await q("#quiz-result .result-score").waitFor();
  await visit("student-dashboard");
  const db=await read();
  assert.equal(db.quizResults.length,1);
  assert.ok(db.progressLogs.some(r=>r.kind==="quiz"));
  assert.deepEqual(errors,[]);
  console.log("PASS instant explanations, one persisted quiz and activity");
};
