const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({executablePath:process.env.LF_BROWSER||undefined});try{
const p=await b.newPage(); const url='http://127.0.0.1:5179/pages/student-video.html';
await p.goto(url);await p.locator('[data-login="1"]').click();await p.goto(url);await p.locator('[data-open-video]').first().click();
await p.locator('[data-mode=dictation]').click();await p.locator('[data-dictation]').fill('I study in the library after class.');
await p.locator('[data-check]').click();await p.waitForFunction(()=>document.querySelector('[data-practice-save]').textContent==='Đã lưu bài luyện');
await p.locator('#video-practice [data-retry]').click();await p.waitForFunction(()=>document.querySelector('[data-practice-save]').textContent==='Đã lưu bài luyện');
const states=await p.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('linguaflow.db.v1')).videoProgress[0].practice).filter(s=>s.best===100));
assert.notEqual(states[0].status,'completed','Retry must reset current status');

await p.locator('[data-dictation]').fill('I study in the library after class.');
await p.waitForFunction(()=>document.querySelector('[data-practice-save]').textContent==='Đã lưu bài luyện');
await p.evaluate(async()=>{const {api}=await import('/js/api.js');api.simulateError()});
await p.locator('[data-check]').click();
await p.waitForFunction(()=>document.querySelector('[data-practice-save]').textContent.includes('Chưa lưu'));
assert.equal(await p.locator('[data-check]').isDisabled(),true);
await p.locator('[data-flush]').click();
await p.waitForFunction(()=>document.querySelector('[data-practice-save]').textContent==='Đã lưu bài luyện');
const result=await p.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('linguaflow.db.v1')).videoProgress[0].practice).find(s=>s.best===100));
assert.equal(result.attempts,2);
await p.locator('[data-flush]').click();await p.waitForFunction(()=>document.querySelector('[data-practice-save]').textContent==='Đã lưu bài luyện');
assert.equal(await p.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('linguaflow.db.v1')).videoProgress[0].practice).find(s=>s.best===100).attempts),2);
console.log('PASS retry resets status, failed submit retry preserves attempts, duplicate save idempotent');

}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
