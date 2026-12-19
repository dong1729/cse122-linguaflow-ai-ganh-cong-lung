const assert=require("node:assert/strict");
module.exports=async({p,base,ctx,visit,q,click,sleep,fs,outfile,errors})=>{
 const client=await ctx.newCDPSession(p);
 const heap=async()=>{await client.send("HeapProfiler.collectGarbage");return Math.round((await client.send("Runtime.getHeapUsage")).usedSize/1024)};
 const results={environment:"Chromium · 390×844 · local Node · network outside loopback blocked",visits:[]};
 let requests=0;
 p.on('request',r=>{if(r.url().startsWith(base+"/"))requests++});
 for(let n=0;n<3;n++){
  requests=0;
  await p.goto(base+"/",{waitUntil:"commit"});
  await q('a[data-start=student-dashboard]').waitFor({state:'visible'});
  const ready=await p.evaluate(()=>Math.round(performance.now()));
  await p.waitForLoadState("load");await sleep(220);
  const timings=await p.evaluate(()=>{
   const nav=performance.getEntriesByType('navigation')[0];
   return {dcl:Math.round(nav.domContentLoadedEventEnd),load:Math.round(nav.loadEventEnd),paint:Math.round(performance.getEntriesByName("first-contentful-paint")[0]?.startTime||0)};
  });
  results.visits.push({...timings,ready,requests});
 }
 const auth=await ctx.request.post(base+'/api/auth/register',{data:{name:'Bài thử tốc độ',email:'speed@example.test',level:'B1',password:require('node:crypto').randomBytes(18).toString("hex")}});
 assert.equal(auth.status(),200);
 const u=(await auth.json()).user;
 await p.evaluate(id=>localStorage.setItem("lf.speech.2.server."+id,JSON.stringify({voice:"mac",accent:"US",rate:1})),u.id);
 await visit('student-listening?lesson=plans');
 await q('.lf-voice option[value=mac]').waitFor({state:"attached"});
 await q('[data-act=play]').waitFor();
 await p.evaluate(()=>{
  const original=HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play=function(...args){
   this.addEventListener('playing',()=>{window.firstPlay??=performance.now()-window.started},{once:true});
   return original.apply(this,args);
  };
  document.addEventListener("click",e=>{if(e.target.closest("[data-act=play]"))window.started=performance.now()},{capture:true});
 });
 await click('[data-act=play]');
 await p.waitForFunction(()=>window.firstPlay>0,null,{timeout:15000}).catch(()=>{});
 results.playingMs=await p.evaluate(()=>Math.round(window.firstPlay)||null);
 await click('[data-act=stop]');
 await visit('student-personal-learning#/profile');
 results.heapBeforeKiB=await heap();requests=0;
 for(const route of ['planner','path','rewards','grammar','profile','planner','path','rewards','grammar','profile']){
  await p.evaluate(route=>location.hash='/'+route,route);await sleep(250);
 }
 results.heapAfterKiB=await heap();results.extraRequests=requests;results.errors=errors;
 console.log(JSON.stringify(results));fs.writeFileSync(outfile+'/results.json',JSON.stringify(results,null,2));
 assert.deepEqual(errors,[]);
}
