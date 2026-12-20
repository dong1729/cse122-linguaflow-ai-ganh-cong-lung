// Run with h.cjs and LF_VIDEO_TOOLS pointing to the local Whisper and translator tools.
const assert=require('node:assert/strict');
module.exports=async({ctx,base,p,q,click,visit,errors,snap})=>{
  const data={name:"Media Demo",email:"subtitle-retry@example.test",password:require("node:crypto").randomUUID(),level:"B1"};
  assert.equal((await ctx.request.post(base+'/api/auth/register',{data})).ok(),true);
  const flags=await (await ctx.request.get(base+'/api/studio/status')).json();
  assert.ok(flags.whisper&&flags.vietnamese);
  await visit('student-video');
  const rows=p.locator('.vs-cue [lang=vi]');
  // Delay delivery of a genuine local translation until after student editing.
  await p.route('**/api/studio/vietnamese',async route=>{
    const response=await route.fetch();
    assert.equal(response.status(),200);
    await rows.first().fill('Sinh viên tự sửa');
    await p.locator('.vs-cue [lang=en]').nth(1).fill('We study English on campus.');
    await route.fulfill({response});
  },{times:1});
  await click('#vs-sample');
  await q('[data-vi-retry]').waitFor({timeout:90000});
  assert.match(await q('#vs-review').innerText(),/Whisper/);
  assert.equal(await rows.first().inputValue(),'Sinh viên tự sửa');
  assert.equal(await rows.nth(1).inputValue(),'');
  await click('[data-vi-retry]');
  await p.waitForFunction(()=>document.querySelectorAll('.vs-cue [lang=vi]')[1]?.value.trim(),null,{timeout:55000});
  const download=p.waitForEvent('download');
  await click('#vs-export');
  const srt=require('node:fs').readFileSync(await (await download).path(),'utf8');
  assert.match(srt,/We study English on campus/);
  await p.route('**/api/studio',async route=>{
    const response=await route.fetch();
    assert.equal(response.status(),200);
    await route.abort();
  },{times:1});
  await click('#vs-save');
  await p.waitForFunction(()=>document.querySelector('#vs-status')?.textContent.includes('kiểm tra mạng'));
  assert.equal(await rows.first().inputValue(),'Sinh viên tự sửa');
  await snap('retained-after-failure');
  await click('#vs-save');
  await q('#video-study .lesson-video').waitFor();
  const {lessons}=await (await ctx.request.get(base+'/api/studio')).json();
  assert.equal(lessons.length,1);
  assert.equal(lessons[0].segments[0].translation,'Sinh viên tự sửa');
  assert.equal(lessons[0].segments[1].text,'We study English on campus.');
  assert.deepEqual(errors,[]);
  console.log('Whisper, stale translation, manual correction, SRT and lost receipt replay OK');
};
