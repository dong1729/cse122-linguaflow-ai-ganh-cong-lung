const assert = require("node:assert/strict");
module.exports=async({p,base,ctx,q,visit,snap,click,sleep,errors,args,size})=>{
 await visit("visitor-preview");
 assert.match(await q("#preview-card").innerText(),/routine/i);
 await q("#preview-card").press('Space');
 await click('#preview-quiz input[value="0"]');
 await click("#preview-quiz button");
 await click("[data-again]");
 await click('#preview-quiz input[value="1"]');await click("#preview-quiz button");
 const target=await q("#preview-result a").getAttribute("href");
 assert.equal(await p.evaluate(()=>sessionStorage.getItem('linguaflow.session')),null);
 await snap("preview");await click("#preview-result a");
 await p.waitForURL(/student-flashcard\.html\?set=/);console.log("trial",target,p.url());
 await p.evaluate(()=>sessionStorage.clear());
 await visit("guest-lessons");
 await q("[data-catalog-key]").waitFor();
 const cards=await p.locator("[data-catalog-key]").count();assert.ok(cards>=20);console.log("cards",cards);
 await click("[data-open-filters]");await click(".lf-filter-sheet [data-level=B1]");await snap("sheet");
 assert.equal(await p.locator("[data-catalog-key]").count(),cards);
 await click("[data-apply-filter]");
 const search=q("#lesson-search");
 await search.fill("bai tap");await search.press("Enter");await sleep(350);
 console.log(p.url(),await q('[data-note]').innerText());await snap("filtered");
 const key=await q("[data-catalog-key]").getAttribute("data-catalog-key");
 await click("[data-catalog-key]");await p.waitForURL(/visitor-preview/);await p.goBack();
 await p.waitForFunction(key=>document.activeElement.dataset.catalogKey===key,key);
 assert.equal(await search.inputValue(),"bai tap");
 await search.fill("Không có bài này");await search.press("Enter");await sleep(240);
 assert.equal(await p.locator("[data-catalog-key]").count(),0);await click('[data-remove=query]');
 assert.equal(await search.inputValue(),"");await size(1280);
 await click('.ds-rail [data-skill=writing]');await q("[data-results] [data-reset]").waitFor();
 await snap("locked");await click('[data-reset]');
 await size(390);
 for(const [type,expected] of Object.entries({dictation:"student-listening.html?lesson=plans",video:"student-video.html",flashcards:"student-flashcard.html",rewards:"student-personal-learning.html#/rewards"})){
  await p.evaluate(()=>sessionStorage.clear());
  await visit("register?from=home&try="+type);console.log(type,p.url());assert.equal(p.url(),base+"/pages/"+expected)
 }
 assert.deepEqual(errors,[]);console.log("PASS guest");
}
