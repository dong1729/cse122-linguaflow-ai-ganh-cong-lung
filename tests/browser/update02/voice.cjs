const assert=require("node:assert/strict");
module.exports=async({p,visit,role,q,click,sleep,errors,snap})=>{
 await p.addInitScript(()=>{for(const k of ["SpeechRecognition","webkitSpeechRecognition"])Object.defineProperty(window,k,{value:undefined,configurable:true})});
 await visit();await role(7);
 const go=s=>visit("student-personal-learning#/"+s);
 await go("speak");
 assert.deepEqual(await p.evaluate(()=>[69,70,84,85].map(v=>LF.views.speaking.summarize([v,v,v],[]).xp)),[20,25,25,30]);
 await click("[data-mic]");await q("#speakManual").waitFor();assert.equal(await p.locator(".score-hero").count(),0);await snap("manual");
 await q("#speakManual").fill("Could I get a flat white to go please");await click("[data-score-manual]");await click("[data-speak-next]");
 await click("[data-self]");await click("[data-self]");
 assert.match(await q(".result-stats").innerText(),/\+20/);await snap("spoken");console.log("PASS manual +20");
 await click("[data-retry]");await p.evaluate(()=>{window.SpeechRecognition=class{start(){setTimeout(()=>{this.onerror({error:"not-allowed"});this.onend?.()},100)}}});
 await click("[data-mic]");await q("#speakManual").waitFor();console.log("PASS denied");
 await go("pron");await q("[data-find-sound]").fill("nomatch");await click("[data-clear-sound]");await q("[data-find-sound]").fill("ship");await click("[data-sound]:visible");await click('[data-rec=ship]');await q(".rec-note").waitFor();
 assert.equal(await p.locator(".rec-score").count(),0);await snap("pron");console.log("PASS pron");
 await go("listen");await click('[data-read]');await click('[data-opt="1"]');await click('[data-check]');await click('[data-next]');
 await q('#dictInput').fill("I'd like a large flat white and a blueberry muffin to go please");await click('[data-check]');await snap("listen");await click('[data-next]');
 await click('[data-opt]');await click('[data-check]');await click('[data-next]');assert.match(await q('.result-stats').innerText(),/\+0/);assert.deepEqual(errors,[]);console.log('PASS text only');
}
