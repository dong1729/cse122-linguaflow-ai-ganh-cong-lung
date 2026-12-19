const assert=require('node:assert/strict');
module.exports=async({p,visit,role,q,click,sleep,errors,snap})=>{
 await visit();await role(7);
 await visit("student-quiz");await click('[data-quiz]');await click('#start-exam');
 await click('[data-flag]');await click('[data-qi]');await p.reload();
 await q('#draft-state').waitFor();assert(await q('[data-qi]').isDisabled());assert.equal(await q('[data-flag]').getAttribute("aria-pressed"),"true");await click('#next-blank');await snap("quiz");
 while(await p.locator('[data-qi]:enabled').count())await click('[data-qi]:enabled');
 await click('#quiz-form button[type=submit]');await q('#retry-quiz').waitFor();console.log("PASS quiz");
 await visit("student-dashboard");await click("details:has-text('Ôn lại lỗi từ quiz') summary");await q("#today-plan .lf-bridge input").fill("an incorrect response");await click("[data-lab=check]");assert.match(await q("#today-plan .lf-bridge [role=status]").innerText(),/Đáp án gốc/);await snap("review");console.log("PASS review");
 await visit("student-flashcard");assert(await q('[data-rating]').isDisabled());await p.keyboard.press('1');
 for(let i=0;i<5;i++){await click('#flip');await sleep(350);console.log('Card',i,await q('[data-rating]').isEnabled(),(await q('#flip').innerText()).slice(0,30));await snap('turn'+i);await click('[data-rating=good]');await sleep(150);}
 await q('#round-next').waitFor();console.log("PASS 5",await q('#round-recap').innerText());await snap("recap");await click("#round-next");
 await visit('student-dictionary?word=explaining');await q('[data-recent]').waitFor();await q('#dict-input').fill("on time");await p.keyboard.press('Enter');await p.reload();await q('[data-recent="1"]').waitFor();await click('[data-erase]');assert.equal(await p.locator('[data-recent]').count(),0);console.log("PASS dictionary");
 await visit("student-video");console.log("sample",await p.locator('.video-tile button').first().evaluate(e=>e.outerHTML.slice(0,135)));await click('.video-tile button');await click('[data-mode=dictation]');await q('[data-dictation]').fill('Sample sentence');await sleep(850);await visit("student-dashboard");console.log((await q('.learning-today').innerText()).slice(0,130));await click('.learning-today a.primary');await q('[data-dictation]').waitFor();assert.equal(await q('[data-dictation]').inputValue(),'Sample sentence');await snap("video");assert.deepEqual(errors,[]);console.log("PASS VIDEO");
 await visit();await click("[data-start-label]");await q('[data-dictation]').waitFor();assert.equal(await q('[data-dictation]').inputValue(),'Sample sentence');console.log("PASS home resume");
 await visit("student-personal-learning#/profile");await click('[data-pref="lab"] summary');await click('[data-milestone] button');await q("[data-milestone] svg").waitFor();await snap("card");
 const download=p.waitForEvent("download");await click("[data-milestone] button:enabled");const item=await download;assert.match(item.suggestedFilename(),/Lumi-.*\.svg/);assert.equal(await item.failure(),null);assert.deepEqual(errors,[]);console.log("PASS download")
}