// Chạy với Playwright. LF_BROWSER trỏ tới Chrome hoặc Chromium trên máy nếu cần.
// Kiểm tra câu mẫu, phòng phát âm, ngữ pháp, phòng tự học và khung gợi ý AI trên bản tĩnh.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {createServer}=require('node:http');
const {readFile}=require('node:fs/promises');
const {join,extname,resolve}=require('node:path');
const root=resolve(process.env.LF_ROOT||join(__dirname,'../..'));
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};

(async()=>{
  const server=createServer(async(req,res)=>{
    try{
      const path=decodeURIComponent(new URL(req.url,'http://x').pathname);
      if(path==='/js/runtime.js'){res.setHeader('Content-Type','text/javascript');return res.end('export const server=false;')}
      const file=resolve(join(root,path));
      if(!file.startsWith(root))throw Error();
      res.setHeader('Content-Type',mime[extname(file)]||'application/octet-stream');
      res.end(await readFile(file));
    }catch{res.statusCode=404;res.end()}
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const base=`http://127.0.0.1:${server.address().port}/pages/`;
  const browser=await chromium.launch({executablePath:process.env.LF_BROWSER||undefined});
  const failed=[];
  for(const width of [390,1440]){
    const errors=[];
    const check=async(name,route,run)=>{
      const context=await browser.newContext({viewport:{width,height:900}});
      const p=await context.newPage();
      p.setDefaultTimeout(6000);
      p.on('pageerror',e=>errors.push(e.message));
      p.on('dialog',d=>d.accept());
      await p.addInitScript(()=>{
        sessionStorage.setItem('linguaflow.session',JSON.stringify({id:location.pathname.includes('content-sources')?3:1}));
        // Giọng đọc giả, đọc mãi tới khi bị ngắt.
        let now=null;
        const voice={lang:'en-US',name:'Giọng thử',voiceURI:'thu',localService:true};
        window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};
        Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>[voice],get speaking(){return !!now},
          addEventListener(){},removeEventListener(){},speak(u){now=u;setTimeout(()=>u.onstart?.(),0)},
          cancel(){const u=now;now=null;if(u)setTimeout(()=>u.onerror?.({error:'interrupted'}),0)}}});
      });
      try{await p.goto(base+route);await run(p);console.log(`PASS ${width} ${name}`)}
      catch(e){failed.push(name);console.log(`FAIL ${width} ${name} · ${process.env.LF_DEBUG?e.message:e.message.split('\n')[0]}`)}
      finally{await context.close()}
    };
    const toasts=p=>p.evaluate(()=>[...document.querySelectorAll('.toast,[role=alert]')].map(e=>e.textContent).join(' | '));

    await check('luyện nghe: đủ ảnh người nói trong transcript','student-listening.html',async p=>{
      for(const n of [1,2])assert.ok(await p.evaluate(async n=>(await fetch('/assets/images/brand/speaker-'+n+'.svg')).ok,n),'thiếu speaker-'+n);
    });
    await check('luyện nói: mọi kịch bản đều hiện câu mẫu','student-talk.html',async p=>{
      await p.locator('[data-open]').first().waitFor();
      const ids=await p.locator('[data-open]').evaluateAll(list=>list.map(b=>b.dataset.open));
      const blank=[];
      for(const id of ids){
        await p.locator(`[data-open="${id}"]`).click();
        const rows=await p.locator('.talk-samples li strong').allTextContents();
        if(rows.some(t=>!t.trim()))blank.push(id);
        await p.locator('[data-back]').first().click();
      }
      assert.deepEqual(blank,[]);
    });
    await check('luyện nói: đổi kịch bản lúc đang lưu không báo lỗi','student-talk.html',async p=>{
      await p.locator('[data-open]').first().click();
      await p.evaluate(()=>{document.querySelector('#talk-mark').click();document.querySelector('[data-back]').click()});
      await p.waitForTimeout(500);
      assert.doesNotMatch(await p.evaluate(()=>document.body.innerText),/Cannot read/);
    });
    await check('phát âm: mọi từ đều có nghĩa và câu mẫu','student-pronunciation.html',async p=>{
      await p.locator('#pronounce-list .study-item').first().waitFor();
      const blank=await p.evaluate(()=>{
        const out=[],count=document.querySelectorAll('#pronounce-list .study-item').length;
        for(let i=0;i<count;i++){
          document.querySelectorAll('#pronounce-list .study-item')[i].click();
          const text=s=>document.querySelector(s).textContent.trim();
          if(!text('.studio-meaning')||!text('.studio-sentence p'))out.push(text('.studio-word'));
        }
        return out;
      });
      assert.deepEqual(blank,[]);
    });
    await check('phát âm: đang thu thì khóa nút nghe mẫu','student-pronunciation.html',async p=>{
      await p.evaluate(()=>Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:()=>new Promise(()=>{})}}));
      await p.locator('#pronounce-list .study-item').first().click();
      await p.locator('[data-record]').click();
      assert.ok(await p.locator('[data-say-word]').isDisabled());
      assert.ok(await p.locator('[data-say-sentence]').isDisabled());
    });
    await check('ngữ pháp: lưu xong thì khóa nút chấm','student-grammar.html',async p=>{
      await p.locator('#grammar-form').waitFor();
      const count=await p.locator('.grammar-question').count();
      for(let i=0;i<count;i++)await p.locator(`[name="grammar-q${i}"]`).first().check({force:true});
      await p.locator('#grammar-form [type=submit]').click();
      await p.locator('#grammar-result .result-summary').waitFor();
      await p.waitForTimeout(200);
      assert.ok(await p.locator('#grammar-form [type=submit]').isDisabled());
    });
    await check('thẻ từ: chuyển thẻ khi gợi ý AI đang chạy không báo lỗi','student-flashcard.html',async p=>{
      const before=errors.length;
      await p.locator('[data-ai-run]').first().click();
      await p.locator('#fc-next').click();
      await p.waitForTimeout(1800);
      assert.deepEqual(errors.slice(before),[]);
    });
    await check('phòng tự học: tạo phòng không mất giờ đang tạm dừng','student-dashboard.html',async p=>{
      await p.waitForFunction(()=>localStorage.getItem('linguaflow.db.v1'));
      await p.goto(base+'student-personal-learning.html#/focus');
      await p.locator('[data-timer-start]').click();
      await p.waitForTimeout(2300);
      await p.locator('[data-timer-start]').click();
      const paused=await p.locator('#focusTime').textContent();
      assert.notEqual(paused,'25:00');
      await p.locator('[data-create-room]').click();
      await p.getByRole('button',{name:'Để sau'}).click();
      assert.equal(await p.locator('#focusTime').textContent(),paused);
    });
    const clean=!errors.length;
    console.log(`${clean?'PASS':'FAIL'} ${width} không có lỗi JavaScript trên trang${clean?'':' · '+errors[0]}`);
    if(!clean)failed.push('lỗi JavaScript');
  }
  await browser.close();
  server.close();
  if(failed.length){console.log(failed.length+' lỗi');process.exitCode=1}
})();
