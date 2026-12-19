const assert=require("node:assert/strict");
module.exports=async({p,snap,q,click,visit,sleep,errors})=>{
 await visit("!index.html#path");
 const go=async()=>q("#path").evaluate(el=>el.scrollIntoView({behavior:"instant"}));
 assert.equal(await p.locator(".stage-card .rmx-svg").count(),4);
 const moving=()=>p.locator('.rmx-svg g').evaluateAll(gs=>gs.filter(g=>g.getAnimations().some(a=>a.playState==="running")).length);
 assert.equal(await moving(),0);
 for(const width of [1440,320,390,630,768,992,1121,1280,1860]){
   await p.setViewportSize({width,height:width<=630?850:950});
   await go();await sleep(125);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),String(width));
   for(let i=0;i<4;i++){
     const sel='[data-step="'+i+'"]';await click(sel);
     assert.equal(await q(sel).getAttribute("aria-pressed"),"true");
     const fits=await q(sel).evaluate(b=>{
       const a=b.querySelector('svg').getBoundingClientRect(),t=b.querySelector("span").getBoundingClientRect();
       return a.width>60&&t.bottom<=a.top+1&&a.bottom<=b.getBoundingClientRect().bottom+1;
     });
     assert.ok(fits,width+" stage "+i);
   }
   await go();await snap("route"+width);
 }
 await click(".stage-final");
 for(let i=0;i<5;i++){await click(".lf-answers button");await click("[data-continue]")}
 await click("[data-show]");await q(".showcase[open] #lessons").waitFor();
 await p.keyboard.press("Escape");
 await p.emulateMedia({reducedMotion:"no-preference"});
 await visit("!index.html#path");await go();await q(".stage-deck.in-view").waitFor();
 await sleep(1140);
 assert.equal(await moving(),12);
 await snap("moving");await click("[data-motion]");
 assert.equal(await moving(),0);
 assert.deepEqual(errors,[]);
 console.log("stages OK");
};
