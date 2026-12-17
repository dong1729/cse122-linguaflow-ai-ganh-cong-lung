const assert=require("node:assert/strict");
module.exports=async({q,p,click,visit,size,role,sleep,snap,errors})=>{
 await visit();await snap("intro");
 await click("button.lf-hello"); await click('[data-slide="2"]');
 assert.equal(await q("button.lf-hello").getAttribute("aria-label"),"Nghe Lumi chào bằng tiếng Anh");
 await snap("movie");await click('.lf-copy:visible [data-start-label]'); await q("#video-search").waitFor();await sleep(550);
 await snap("videos");assert.match(p.url(),/student-video/);
 const card=q("[data-lesson-card]");assert((await card.boundingBox()).y < 660);
 await click("#video-filter-toggle");await q("#video-scope").selectOption("saved");
 assert.equal(await p.locator("[data-lesson-card]").count(),0);await click("#video-clear");
 await click("#video-filter-toggle");await q("#video-search").fill("zyyyTEST");assert.equal(await p.locator("[data-lesson-card]").count(),0);await q("#video-search").fill("");
 const track=q("#video-library .video-shelf-track");await track.focus();await p.keyboard.press("ArrowRight");await sleep(250);assert(await track.evaluate(e=>e.scrollLeft>0));
 await click('#video-library .lf-row-controls [aria-expanded]');assert(await track.evaluate(e=>e.classList.contains("lf-expanded")));await snap("expanded");
 await click('#video-library .lf-row-controls [aria-expanded]');await click("[data-lesson-card] h2");await q("[data-mode=dictation]").waitFor();
 await visit();await snap('return');await size(1280);await snap('home');await visit("student-video");await snap("desktop");await visit("student-dashboard");await size(320);await snap("small");assert.deepEqual(errors,[]);console.log("PASS landing, video library, filter, scroll, enter")
}
