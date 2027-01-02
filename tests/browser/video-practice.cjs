const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({executablePath:process.env.LF_BROWSER||undefined});try{
const page=await b.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
const base='http://127.0.0.1:5179/pages/';
await page.goto(base+'student-video.html');await page.locator('[data-login="1"]').click();await page.goto(base+'student-video.html');
await page.locator('[data-open-video]').first().click();
await page.locator('[data-mode=dictation]').click();assert.equal(await page.locator('#video-transcript').isVisible(),false);
await page.locator('[data-dictation]').fill('I study in the library after class.');
await page.locator('[data-check]').click();await page.waitForFunction(()=>document.querySelector('[data-practice-save]').textContent.includes('Đã lưu'));
assert.match(await page.locator('[data-practice-result]').textContent(),/100%/);
await page.locator('[data-mode=cloze]').click();assert.equal(await page.locator('[data-check]').isDisabled(),true);
await page.locator('[data-hint]').click();
assert.ok((await page.locator('[data-answer]').first().getAttribute('placeholder')).length>0);
await page.locator('[data-answer]').first().fill('library');
await page.locator('[data-mode=dictation]').click();assert.equal(await page.locator('[data-dictation]').inputValue(),'I study in the library after class.');
await page.waitForFunction(()=>document.querySelector('[data-practice-save]').textContent.includes('Đã lưu'));
await page.reload();await page.locator('[data-open-video]').first().click();
assert.equal(await page.locator('[data-dictation]').inputValue(),'I study in the library after class.');
await page.locator('[data-mode=cloze]').click();assert.equal(await page.locator('[data-answer]').first().inputValue(),'library');
await page.locator('[data-answer]').nth(1).fill('class');

await page.locator('[data-check]').click();assert.match(await page.locator('[data-practice-result]').textContent(),/100%/);
await page.locator('[data-skip]').click();assert.match(await page.locator('#video-practice h3').textContent(),/2\/4/);
for(const width of [1440,768,390]){await page.setViewportSize({width,height:900});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)}
assert.deepEqual(errors,[]);console.log('PASS dictation/cloze, hint, incomplete, mode draft, reload, skip, responsive, console');
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
