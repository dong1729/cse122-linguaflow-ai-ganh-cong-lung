// Chạy với Playwright. LF_BROWSER trỏ tới Chrome hoặc Chromium trên máy nếu cần.
// Kiểm tra quiz làm dở, bài nghe, thẻ từ, bài đọc và nháp bài tập của sinh viên trên bản tĩnh.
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
        sessionStorage.setItem('linguaflow.session',JSON.stringify({id:1}));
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
    const db=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('linguaflow.db.v1')));
    // Lùi giờ bắt đầu bằng cách đẩy đồng hồ của trang đi tới.
    const later=(p,minutes)=>p.evaluate(ms=>{const now=Date.now;Date.now=()=>now.call(Date)+ms},minutes*60000);

    await check('quiz: nháp từ hai hôm trước không tính thành hai ngày học','student-quiz.html',async p=>{
      await p.locator('[data-quiz]').first().click();
      await p.locator('[data-qi]').first().click();
      await p.evaluate(()=>{
        const key=Object.keys(localStorage).find(k=>k.startsWith('lf.quiz.2.'));
        const draft=JSON.parse(localStorage.getItem(key));draft.started-=2*86400000;
        localStorage.setItem(key,JSON.stringify(draft));
      });
      await p.reload();
      await p.getByText('Đã khôi phục nháp').waitFor();
      const total=await p.locator('[data-qi][value="0"]').count();
      for(let i=1;i<total;i++)await p.locator(`[data-qi="${i}"]`).first().click();
      await p.locator('#quiz-form [type=submit]').click();
      await p.locator('.result-score').waitFor();
      const log=(await db(p)).progressLogs.filter(r=>r.kind==='quiz').at(-1);
      assert.ok(log.minutes<=60,`${log.minutes} phút`);
    });
    await check('bài nghe: để mở qua đêm không cộng cả đêm','student-listening.html',async p=>{
      await p.locator('[data-lesson]').first().click();
      await p.locator('[name=stepDictation]').fill('hello there');
      await later(p,9*60);
      await p.locator('#listen-form [type=submit]').click();
      await p.locator('#listen-feedback .result-summary').waitFor();
      const log=(await db(p)).progressLogs.filter(r=>r.kind==='listening').at(-1);
      assert.ok(log.minutes<=30,`${log.minutes} phút`);
    });
    await check('bài nghe: nút Nghe toàn bài đổi chữ khi sang câu khác','student-listening.html',async p=>{
      await p.locator('[data-lesson]').first().click();
      const toggle=p.locator('#listen-play-full');
      await toggle.click();
      assert.equal(await toggle.innerText(),'Nghe câu hiện tại');
      await p.locator('#step-next').click();
      assert.equal(await toggle.innerText(),'Nghe toàn bài');
    });
    await check('bài nghe: lưu lại từ giữ lịch ôn','student-listening.html',async p=>{
      await p.locator('[data-lesson]').first().click();
      await p.locator('#transcript-toggle').click();
      const button=p.locator('#transcript [data-word]').first(),word=(await button.innerText()).toLowerCase();
      const next=new Date(Date.now()+14*86400000).toISOString();
      await p.evaluate(async({word,next})=>{
        const {api}=await import('/js/api.js');
        await api.save('personalWords',{studentId:1,word,meaning:'nghĩa cũ',status:'remembered',intervalDays:14,nextReviewAt:next});
      },{word,next});
      await button.click();
      await p.locator('#lesson-word-popover [name=meaning]').fill('nghĩa mới');
      await p.locator('#lesson-word-popover [type=submit]').click();
      await p.getByText('Đã lưu vào sổ từ.').waitFor();
      const row=(await db(p)).personalWords.find(r=>r.studentId===1&&r.word===word);
      assert.equal(row.meaning,'nghĩa mới');
      assert.equal(row.nextReviewAt,next);
      assert.equal(row.status,'remembered');
    });
    await check('thẻ từ: tìm từ khi đang ở chế độ gõ nhớ','student-flashcard.html',async p=>{
      await p.locator('#fc-mode').selectOption('all');
      await p.locator('[data-fc-study-mode=type]').click();
      await p.locator('#fc-search').click();
      await p.keyboard.type('rout',{delay:20});
      assert.equal(await p.locator('#fc-search').inputValue(),'rout');
      assert.equal(await p.locator('#fc-type-input').inputValue(),'');
    });
    await check('bài đọc: mở bài khác thì ngừng đọc','student-reading.html',async p=>{
      await p.locator('[data-read-aloud]').click();
      await p.waitForFunction(()=>speechSynthesis.speaking);
      await p.locator('[data-reading]').nth(1).click();
      assert.equal(await p.evaluate(()=>speechSynthesis.speaking),false);
    });
    const answer=async p=>{
      await p.locator('.reading-question').first().waitFor();
      const count=await p.locator('.reading-question').count();
      for(let i=0;i<count;i++)await p.locator(`[data-reading-answer="${i}"]`).first().click();
    };
    await check('bài đọc: lưu xong thì khóa nút chấm','student-reading.html',async p=>{
      await answer(p);
      await p.locator('#reading-form [type=submit]').click();
      await p.locator('#reading-result .result-summary').waitFor();
      await p.waitForTimeout(100);
      assert.equal(await p.locator('#reading-form [type=submit]').isDisabled(),true);
    });
    await check('bài đọc: chuyển bài trong lúc lưu','student-reading.html',async p=>{
      await p.evaluate(async()=>{const {api}=await import('/js/api.js');api.delay=()=>new Promise(r=>setTimeout(r,500))});
      await answer(p);
      await p.locator('#reading-form [type=submit]').click();
      await p.locator('[data-reading]').nth(1).click();
      await p.waitForFunction(()=>JSON.parse(localStorage.getItem('linguaflow.db.v1')).progressLogs.at(-1).kind==='reading');
      await p.waitForTimeout(100);
      assert.equal(await p.locator('#reading-result').innerText(),'');
      assert.equal(await p.locator('[data-reading]').nth(1).locator('.study-done').count(),0);
      assert.equal(await p.locator('[data-reading]').first().locator('.study-done').count(),1);
    });
    await check('bài tập: bấm lại bài đang viết vẫn lưu nháp được','student-submission.html',async p=>{
      const id=await p.evaluate(async()=>{
        const {api}=await import('/js/api.js');
        const row=await api.save('assignments',{title:'Bài viết thử',type:'writing',level:'B1',description:'Viết về trường.',
          teacherId:2,studentIds:[1],status:'active',targetWords:30,keywords:[],dueAt:new Date(Date.now()+86400000).toISOString()});
        return row.id;
      });
      await p.goto(base+'student-submission.html?assignment='+id);
      const text=p.locator('#submission-form [name=text]');
      await text.fill('Câu thứ nhất.');
      await p.locator(`[data-assignment="${id}"]`).click();
      await p.waitForTimeout(500);
      assert.equal(await text.inputValue(),'Câu thứ nhất.');
      await text.fill('Câu thứ nhất. Câu thứ hai.');
      await p.waitForFunction(id=>JSON.parse(localStorage.getItem('linguaflow.db.v1')).drafts
        .find(d=>d.assignmentId===id&&d.studentId===1)?.text==='Câu thứ nhất. Câu thứ hai.',id,{timeout:3000});
    });
    const clean=!errors.length;
    console.log(`${clean?'PASS':'FAIL'} ${width} không có lỗi JavaScript trên trang${clean?'':' · '+errors[0]}`);
    if(!clean)failed.push('lỗi JavaScript');
  }
  await browser.close();
  server.close();
  if(failed.length){console.log(failed.length+' lỗi');process.exitCode=1}
})();
