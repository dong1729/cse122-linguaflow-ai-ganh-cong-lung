const assert=require("node:assert/strict");
const {randomUUID}=require("node:crypto");
module.exports=async({p,ctx,base,visit,size,snap,click,q,sleep,errors,args})=>{
 const server=args.includes("node"),live=args.includes("media");
 if(live){
   await ctx.route(/^https:\/\/(?:i\.ytimg\.com|www\.youtube(?:-nocookie)?\.com|s\.ytimg\.com|(?:[a-z0-9.-]+\.)?googlevideo\.com|fonts\.gstatic\.com|i[0-9]?\.ytimg\.com|yt3\.ggpht\.com|yt3\.googleusercontent\.com)\//,r=>r.continue());
 }
 const data={name:"Học viên thử",email:"film@example.test",level:"B1",password:randomUUID()};
 if(server)assert.ok((await ctx.request.post(base+"/api/auth/register",{data})).ok());
 else{await visit();await p.evaluate(()=>sessionStorage.setItem("linguaflow.session",JSON.stringify({id:1})))}
 const fit=async label=>{
   await sleep(260);
   const diff=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
   assert.ok(diff<=1,label+" overflow "+diff);
 };
 await size(1440);await visit("student-video");
 await q("[data-poster]").waitFor();await fit("library");
 if(live){
   await p.waitForFunction(()=>document.querySelector("#vs-bbc img")?.naturalWidth>=320,null,{timeout:18000});
   await sleep(600);
 }
 await snap("library");
 const first=q('[data-youtube-cover="f2FlKi3GNvQ"]');
 assert.ok(await first.count());console.log("linked covers",await p.locator("[data-youtube-cover]").count());
 if(live){
   const report=await p.evaluate(async()=>{
     const covers=[...document.querySelectorAll(".video-recommendation-art img[data-youtube-cover]")];
     const bad=[];
     for(let n=0;n<covers.length;n+=6){
       await Promise.all(covers.slice(n,n+6).map(async img=>{
         img.loading="eager";
         await img.decode().catch(()=>{});
         if(img.dataset.retry)await img.decode().catch(()=>{});
         const id=img.dataset.youtubeCover;
         if(!img.src.startsWith("https://i.ytimg.com/vi/"+id+"/")||img.naturalWidth<320)bad.push(id);
       }));
     }
     return {total:covers.length,bad};
   });
   console.log("YouTube thumbnails",report);
   assert.equal(report.bad.length,0);
   await q("[data-poster]").scrollIntoViewIfNeeded();
   await p.waitForFunction(()=>[...document.querySelectorAll("[data-poster] .local-frame")].filter(img=>img.naturalWidth>0).length===3);
   await snap("frames");
 }
 if(server){
   const cap=await (await ctx.request.get(base+"/api/studio/status")).json();console.log(cap);
   if(live)assert.ok(cap.whisper&&cap.youtube&&cap.vietnamese);
   await q("#vs-tools").waitFor();
 }
 await click('[data-poster="1"]');await q("#video-study [data-mode]").waitFor();
 await click('[data-seek="1"]');await sleep(460);await p.evaluate(()=>document.querySelector("#video-player video").pause());
 await click("#focus-video");await click("#focus-video");await q("#video-study").scrollIntoViewIfNeeded();
 await click("#toggle-video-translation");assert.equal(await q("[data-translation]").isVisible(),false);await click("#toggle-video-translation");
 await click('[data-mode="dictation"]');await q("[data-dictation]").fill("A daily routine helps me prepare for lessons.");await click("[data-check]");
 assert.match(await q("[data-practice-result]").innerText(),/100%/);
 await click('[data-mode="transcript"]');
 for(const width of [1440,1105,768,390,320]){
   await size(width);await fit("lesson "+width);
   if(width===1440||width===390){await q("#video-title").evaluate(el=>el.scrollIntoView({block:"start"}));await sleep(300);await snap("study"+width)}
 }
 await click("#video-back");await size(1440);await q("[data-poster]").waitFor();
 if(!server||!live){assert.deepEqual(errors,[]);console.log("Video layout OK");return}
 await click("#vs-sample");
 await q("#vs-insights .vs-metrics").waitFor({timeout:95000});
 assert.match(await q("#vs-review").innerText(),/Whisper/);
 console.log("Whisper",await p.locator(".vs-cue").count(),"cues");
 await p.waitForFunction(()=>Array.from(document.querySelectorAll(".vs-cue [lang=vi]")).every(i=>i.value.trim()),null,{timeout:30000});
 console.log("MP4 translated",await p.locator(".vs-cue [lang=vi]").count());
 await q(".vs-translate summary").click();
 await q("#vs-vi").setInputFiles({name:"vi.srt",mimeType:"text/plain",buffer:Buffer.from("1\n00:00:00,000 --> 00:00:03,200\nTôi học ở thư viện sau giờ học.\n")});
 await click("#vs-align");await p.getByText(/Đã ghép 1\/1/).waitFor();
 await click("#vs-undo-vi");await click("#vs-align");await p.getByText(/Đã ghép 1\/1/).waitFor();
 await click("#vs-save");await q("#video-study .lesson-video").waitFor();
 await q("[data-translation]").waitFor();assert.match(await q("[data-translation]").innerText(),/thư viện/);
 await click("#video-back");await q("#vs-bbc").waitFor();await sleep(500);
 assert.ok(await first.evaluate(img=>img.naturalWidth>=320),"original YouTube cover");
 await p.route("**/api/studio/captions",r=>r.fulfill({status:504,json:{error:"YouTube phản hồi chậm."}}),{times:1});
 await click("#vs-bbc");
 await q("#vs-retry").waitFor();
 assert.equal(await q("#vs-method").inputValue(),"manual");
 assert.ok(await q("#vs-text").isVisible());
 assert.equal(await q("#vs-url").inputValue(),"https://www.youtube.com/watch?v=f2FlKi3GNvQ");
 const response=p.waitForResponse(r=>r.url().endsWith("studio/captions"),{timeout:41000});
 await click("#vs-retry");const res=await response;
 assert.equal(res.status(),200,(await res.json()).error);
 const result=await res.json();console.log("YouTube",result.rawCount,"raw",result.segments.length,"sentences",result.analysis.count,"words",result.questions.length,"questions");
 assert.equal(result.segments.filter(s=>!!s.translation?.trim()).length,result.segments.length);
 await q("#vs-insights .vs-metrics").waitFor();await fit("editor");await snap("analysis");
 for(const width of [390,320]){await size(width);await fit("editor"+width)}
 await size(1440);await click("#vs-save");await q("#video-study .video-cue").waitFor();await sleep(2200);
 assert.equal(await p.locator("#video-study .video-cue").count(),result.segments.length);
 const dual=p.locator("#video-transcript [data-translation]");
 assert.equal(await dual.count(),result.segments.length);
 assert.ok((await dual.allTextContents()).every(row=>row.trim()&&!row.includes("▁")));
 assert.match(await dual.nth(9).textContent(),/ghosting/);
 await click("#toggle-video-translation");assert.equal(await dual.first().isVisible(),false);
 await click("#toggle-video-translation");assert.ok(await dual.first().isVisible());
 console.log("Bilingual",await dual.count());
 console.log("Embed",await q(".video-media-state").innerText());

 await q("#video-player [data-controls]:not([disabled])").waitFor({timeout:14000});
 await click('[data-seek="4"]');
 await p.waitForFunction(()=>Number(document.querySelector("[data-cue].current")?.dataset.cue)>4,null,{timeout:20000});
 assert.doesNotMatch(await q(".video-media-state").innerText(),/khác thời lượng/);
 await click('[data-seek="9"]');
 await p.waitForFunction(()=>document.querySelector("[data-cue].current")?.dataset.cue==="9",null,{timeout:13000});
 await q("#video-title").evaluate(el=>el.scrollIntoView({block:"start"}));
 await snap("youtube");
 await size(390);await fit("Bilingual 390");
 await q("#video-transcript").evaluate(el=>el.scrollIntoView({block:"center"}));
 await snap("vi390");await size(1440);
 console.log("playback",await q(".video-media-state").textContent(),await p.locator("[data-cue].current").first().getAttribute("data-cue",{timeout:1200}).catch(()=>null));
 await click("#video-back");await q("[data-study]").waitFor();
 assert.equal(await p.locator("#vs-library [data-youtube-cover]").count(),1);
 assert.deepEqual(errors,[]);console.log("Studio OK");
};
