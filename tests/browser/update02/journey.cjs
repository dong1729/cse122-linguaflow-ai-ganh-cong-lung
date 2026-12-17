const assert=require('node:assert/strict'),{randomBytes}=require('node:crypto');
module.exports=async({p,b,ctx,visit,base,errors,role,snap,args,q,click,sleep,outfile})=>{
 const node=args.includes("node"),password=randomBytes(18).toString("hex");
 const get=async path=>(await ctx.request.get(base+path)).json();
 await visit();
 if(node&&args.includes("listen")){
   const state=()=>get('/api/rewards'),act=a=>click('[data-act="'+a+'"]');
   await click('[data-try="dictation"]');await click('.lf-preview-copy a.lf-more');
   await q('#register-form [name=name]').fill("Thử nghiệm");
   await q('#register-form [name=email]').fill('demo@example.test');
   await q('#register-form [name=password]').fill(password);
   await q('#register-form [name=terms]').check();await click('#register-form button.primary');
   await p.waitForURL('**/student-listening.html?lesson=plans');assert.equal((await state()).balance,0);
   console.log("T01 registered");
   await act('play');await p.locator('[data-info]').filter({hasText:"Đã nghe hết"}).waitFor({timeout:60000});
   await act("next"); await click('[data-choice="2"]');await act("clue");await sleep(500);console.log("listening to",await q("[data-audio]").innerText());await p.locator('[data-audio]').filter({hasText:"Đã phát xong"}).waitFor({timeout:15000});
   await snap("heard-hint");console.log("heard hint");await click('[data-choice="4"]');await act("next");await q('[data-field=gap]').fill("four");await act("next"); await act("save");await sleep(350);if(await q('[data-act=save]').isEnabled())await act("save");
   await q('[data-field=reply]').fill("Could we meet at five instead?");await act("next");await q('[data-act=claim]').waitFor();
   await act("claim");await sleep(700);await p.reload();await sleep(700);
   const wallet=await state(),cw=await get("/api/coursework");
   console.log("T01",wallet.balance,wallet.history?.length,Object.keys(cw),JSON.stringify(cw.progressLogs)?.slice(0,150));
   assert.equal(cw.progressLogs.filter(v=>v.kind==="listening"&&v.resourceId===-7001).length,1);assert.equal(wallet.balance,40);assert.equal(wallet.history.length,2);assert.equal(cw.personalWords.filter(w=>w.word==="instead").length,1);await snap("claimed");
 }else if(node){const reg=await ctx.request.post(base+'/api/auth/register',{data:{name:'Thử nghiệm',email:'demo@example.test',password,terms:'on',level:'B1'}});assert.ok(reg.ok(),String(reg.status()))}else await role(7);
 await visit('student-video');await p.evaluate(()=>{
   const db=JSON.parse(localStorage.getItem('linguaflow.db.v1')),l=structuredClone(db.videoLessons.find(l=>l.id===1));l.id=920;l.title='Test lesson with six cues';l.duration_sec=60;
   l.segments=[...l.segments,...l.segments.slice(1,3)].map((item,i)=>({...item,id:i+1,start:i*10,end:(i+1)*10}));db.videoLessons.push(l);localStorage.setItem('linguaflow.db.v1',JSON.stringify(db))
 }); await p.route('**/assets/video/lesson-1.mp4',r=>r.abort()); await p.reload(); await q('[data-open-video]').waitFor();console.log(await p.locator('[data-open-video]').evaluateAll(els=>els.slice(0,10).map(el=>el.dataset.openVideo)));
 await click('[data-open-video="920"]');await q('[data-cue]').waitFor();console.log("n",await p.locator('[data-cue]').count(),await p.locator('[data-cue]').nth(5).innerText());
 const draft="My friend is available",n=5;
 const saved=()=>p.locator('[data-practice-save]').filter({hasText:"Đã lưu bài luyện"}).waitFor();
 const check=async page=>{
   const f=css=>page.locator(css).first();
   await f("[data-dictation]").waitFor();
   assert.equal(await f("[data-practice-panel] h3").innerText(),"Câu 6/6");
   assert.equal(await f("[data-dictation]").inputValue(),draft);
   assert.equal(await f("[data-mode=dictation]").getAttribute("aria-pressed"),"true");
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
 }
 const box=q(".cue-window");
 if(await box.evaluate(el=>el.scrollHeight>el.clientHeight)){
   await box.focus();await p.keyboard.press("End");await click("[data-follow-playing]");assert.equal(await q("#video-autoscroll").isChecked(),true);
 }
 await click('[data-cue="5"] [data-video-word="available"]');await q("#video-word-card a[href*=dictionary]").waitFor();
 await click('[data-mode=dictation]');await q("[data-dictation]").pressSequentially(draft,{delay:12});await click("[data-mode=cloze]");
 await q("#video-practice [data-answer]").fill("available");await click("[data-mode=dictation]");await check(p);
 await click("#video-practice [data-hint]");await click("[data-practice-word=available]");await snap("word");await click("#video-word-card a[href*=dictionary]");
 await q("#dict-input").waitFor();await q('[data-save]').waitFor();
 console.log("dict",await q("#dict-input").inputValue(),(await q('.lex-primary').innerText()).slice(0,115));
 assert.equal(await q("#dict-input").inputValue(),"available");
 assert.match(await q('.lex-primary').innerText(),/My friend is available/);
 await click("[data-save]");await p.locator("[data-save]").filter({hasText:"Đã lưu"}).waitFor();await snap("saved");
 await q('#saved-words a[href*="lesson=920"][href*="at=50"]').waitFor();
 await p.getByText('Về câu trong video',{exact:true}).click();await check(p);
 console.log("PASS T03 word → dictionary save → cue 6"); await snap("returned"); await p.reload();await check(p);
 await click('[data-mode=cloze]');assert.equal(await q("#video-practice [data-answer]").inputValue(),"available");await click('[data-mode=dictation]');await saved();await sleep(1300);
 const prog=await p.evaluate(()=>JSON.parse(localStorage.getItem("linguaflow.db.v1")).videoProgress.find(v=>v.lessonId===920));
 assert.equal(prog.watchedSeconds.length,0);
 if(node){
   const {progress}=await (await ctx.request.post(base+'/api/video/sync',{data:{userId:prog.studentId,library:[],progress:[]}})).json();
   const row=progress.find(r=>r.lessonId===920);assert.equal(row.practiceCue,"6");assert.equal(row.practiceMode,"dictation");assert.ok(Object.values(row.practice).some(v=>v.draft===draft));
   console.log("PASS actual server video sync");
 }
 const state=await ctx.storageState();await ctx.close();
 const next=await b.newContext({storageState:state,viewport:{width:390,height:844},reducedMotion:'reduce',locale:"vi-VN",timezoneId:"Asia/Ho_Chi_Minh"});
 await next.route('**/*',r=>r.request().url().startsWith('http')&&!r.request().url().startsWith(new URL(base).origin)?r.abort():r.continue());
 if(node)await next.route('**/api/coursework',async r=>{await new Promise(resolve=>setTimeout(resolve,550));await r.fallback()});
 const tab=await next.newPage();tab.on("pageerror",e=>errors.push(e.message));tab.setDefaultTimeout(7000);await tab.goto(base+"/");
 if(!node){await tab.evaluate(()=>sessionStorage.setItem('linguaflow.session',JSON.stringify({id:7})));await tab.reload()}
 await tab.locator('[data-start-label]').first().click();await tab.waitForTimeout(450); console.log("home",tab.url());await check(tab);
 await tab.screenshot({path:outfile+"/resume.jpg",quality:70,type:"jpeg"});
 assert.deepEqual(errors,[]);console.log("PASS T03 close/reopen → Học tiếp → exact cue, mode & draft, no overflow or JS error");
};
