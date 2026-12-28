const assert=require("node:assert/strict");
const {randomUUID}=require("node:crypto");
module.exports=async({ctx,base,p,visit,click,q,errors})=>{
  const data={name:"Demo learner",email:"learner@example.test",password:randomUUID(),level:"B1"};
  assert.equal((await ctx.request.post(base+"/api/auth/register",{data})).status(),200);
  const read=async()=> (await ctx.request.get(base+"/api/coursework")).json();
  const l=(await read()).listeningLessons.find(l=>l.check&&l.transcript_segments?.length>1&&l.questions?.length);
  assert.ok(l);
  await visit("student-listening?lesson="+l.id);
  const modes=["step","choice","order","gap","dictation"];
  for(const mode of modes){
    await click('[data-listen-tab="'+mode+'"]');
    if(mode==="step")await q("[name=stepDictation]").fill(l.transcript_segments[0].text);
    if(mode==="choice")await q('[name=pick][value="'+l.check.answer+'"]').check();
    if(mode==="order"){
      const picks=p.locator("select[name=pick]");
      for(let i=0;i<await picks.count();i++)await picks.nth(i).selectOption("0");
      await click("#listen-form [type=submit]");
      await p.getByText("Hãy chọn mỗi câu đúng một lần.").first().waitFor();
      for(let i=0;i<await picks.count();i++)await picks.nth(i).selectOption(String(i));
    }
    if(mode==="gap")for(const [i,item] of l.questions.entries())await q("[name=gap"+i+"]").fill(item.answer);
    if(mode==="dictation")await q("[name=dictation]").fill(l.transcript);
    await click("#listen-form [type=submit]");
    await p.locator("#listen-feedback").filter({hasText:"Đã lưu"}).waitFor();
    console.log("PASS",mode);
  }
  await p.reload();
  const logs=(await read()).progressLogs.filter(r=>r.kind==="listening"&&r.resourceId===l.id);
  assert.deepEqual(logs.map(r=>r.mode).sort(),modes.sort());
  assert.ok(logs.every(r=>r.accuracy===100));
  assert.deepEqual(errors,[]);
};
