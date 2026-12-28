const assert=require("node:assert/strict");
module.exports=async({p,snap,q,click,visit,sleep})=>{
 await p.setViewportSize({width:1440,height:880});
 const go=async s=>{await q(s).evaluate(e=>e.scrollIntoView());await sleep(250)};
 await go('#levels');await click('[data-cefr="3"]');assert.match(await q('#level-sample').innerText(),/B2/);
 await snap('levels');
 await go('#pronunciation');await click('#pair-next');assert.match(await q('#voice-pair').innerText(),/sheep/);await snap('ipa');
 await go('#talk');await click('[data-topic="2"]');await click('#your-turn');await q('#talk-reply').fill("For example, I helped a new teammate.");await snap("reply");
 await click('#your-turn');await click('[data-topic="1"]');await snap("talk");
 await click('#home-menu a[href="#plans"]');await sleep(350);await snap("plans");await p.keyboard.press("Escape");
 await go('#journal');await click("#daily-example button");await q("#daily-example .correct").waitFor();await snap("journal");await click('[data-read="1"]');await q('#read-tip[open]').waitFor();await snap("article");
 await p.keyboard.press("Escape");await go('footer');await snap("footer");
 for(const width of [320,390,768,1105,1280,1440]){
   await p.setViewportSize({width,height:840});
   await sleep(100);await snap('footer'+width);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
 }
 await p.setViewportSize({width:390,height:844});
 await click(".lf-credits a");await click('#lf-toggle');await click('#sections summary');await snap("menu");await p.keyboard.press("Escape");
 await click('#home-menu a[href="#journal"]');await sleep(420);
 assert.equal(await q('#lf-toggle').getAttribute("aria-expanded"),"false");
 await snap("tips390");await click("[data-read='0']");await click('#read-tip a');
 await q('[data-try="video"][aria-pressed=true]').waitFor();await snap("video390");await p.keyboard.press("Escape");
 await p.emulateMedia({reducedMotion:"no-preference"});
 await visit();await q('.lf-waiting').first().waitFor({state:"attached"});await go('#levels');await sleep(940);
 assert.equal(await q('#levels').evaluate(e=>getComputedStyle(e).opacity),'1');
 await go('#intro');await click('[data-motion]');await click('[data-slide="1"]');await p.keyboard.press('ArrowRight');
 assert.equal(await q('#intro').getAttribute('data-scene'),'2');
 await p.reload();await q('.lf-still').waitFor();await snap("paused");
 console.log("home checks OK");
};
