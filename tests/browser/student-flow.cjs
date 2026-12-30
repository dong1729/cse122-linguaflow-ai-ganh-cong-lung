// Chạy với Playwright. LF_BROWSER trỏ tới Chrome hoặc Chromium trên máy nếu cần.
// Kiểm tra các lỗi đã sửa ngày 30/12 ở màn sinh viên và quản trị, bản tĩnh với dữ liệu mẫu.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {createServer}=require('node:http');
const {readFile}=require('node:fs/promises');
const {join,extname,resolve}=require('node:path');
const root=resolve(process.env.LF_ROOT||join(__dirname,'../..'));
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.mjs':'text/javascript'};

(async()=>{
  const server=createServer(async(req,res)=>{
    try{
      const file=resolve(join(root,decodeURIComponent(new URL(req.url,'http://x').pathname)));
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
    const open=async(id,seed)=>{
      const context=await browser.newContext({viewport:{width,height:900},timezoneId:'Asia/Ho_Chi_Minh'});
      const p=await context.newPage();
      p.setDefaultTimeout(8000);
      p.on('pageerror',e=>errors.push(e.message));
      await p.addInitScript(id=>sessionStorage.setItem('linguaflow.session',JSON.stringify({id})),id);
      await p.goto(base+(id===1?'student-dashboard.html':'admin-dashboard.html'));
      await p.waitForFunction(()=>localStorage.getItem('linguaflow.db.v1'));
      await p.locator('.sidebar').waitFor({state:'attached'});
      if(seed)await p.evaluate(seed);
      return p;
    };
    const check=async(name,run)=>{
      try{await run();console.log(`PASS ${width} ${name}`)}
      catch(e){failed.push(name);console.log(`FAIL ${width} ${name} · ${e.message.split('\n')[0]}`)}
    };
    const overflow=async p=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'trang tràn ngang');

    await check('bài đã khóa không được mở sẵn hay nhắc làm',async()=>{
      const p=await open(1,()=>{
        const db=JSON.parse(localStorage.getItem('linguaflow.db.v1')),day=n=>new Date(Date.now()+n*864e5).toISOString();
        db.submissions=db.submissions.filter(s=>s.studentId!==1);
        db.assignments.forEach(a=>a.status='archived');
        const base={status:'active',type:'writing',level:'B1',description:'Viết',targetWords:80,keywords:[],studentIds:[1],teacherId:5,resourceId:null,resourceType:'vocabSets',allowLate:false};
        db.assignments.push({...base,id:9001,title:'Bài đã khóa',dueAt:day(-3)},{...base,id:9002,title:'Bài hạn xa',dueAt:day(9)},{...base,id:9003,title:'Bài hạn gần',dueAt:day(2)});
        localStorage.setItem('linguaflow.db.v1',JSON.stringify(db));
      });
      await p.goto(base+'student-dashboard.html');
      await p.getByText('Bài hạn gần').first().waitFor({state:'attached'});
      const text=await p.locator('#content').textContent();
      assert.ok(!text.includes('Bài đã khóa'));
      assert.ok(text.lastIndexOf('Bài hạn gần')<text.lastIndexOf('Bài hạn xa'));
      await overflow(p);
      await p.goto(base+'student-submission.html');
      await p.getByText('Bài đã khóa').first().waitFor();
      const page=await p.locator('#content').textContent();
      assert.ok(page.indexOf('Bài hạn gần')<page.indexOf('Bài đã khóa'));
      await p.locator('#sub-search').fill('bai han gan');
      assert.ok(await p.getByText('Bài hạn gần').first().isVisible());
      await overflow(p);
      await p.context().close();
    });
    await check('gói ôn mở đủ thẻ chưa đến hạn',async()=>{
      const p=await open(1,()=>{
        const db=JSON.parse(localStorage.getItem('linguaflow.db.v1')),next=new Date(Date.now()+864e5).toISOString();
        const id=db.flashcards[0].id;
        db.cardReviews=db.cardReviews.filter(r=>r.studentId!==1);
        db.cardReviews.push({id:9001,studentId:1,cardId:id,status:'review',rating:'hard',reviewedAt:new Date().toISOString(),nextReviewAt:next,intervalDays:1});
        localStorage.setItem('linguaflow.db.v1',JSON.stringify(db));
        window.testCard=id;
      });
      const id=await p.evaluate(()=>window.testCard);
      await p.goto(base+'student-flashcard.html?cards='+id);
      await p.locator('#fc-mode').waitFor({state:'attached'});
      const word=await p.evaluate(id=>JSON.parse(localStorage.getItem('linguaflow.db.v1')).flashcards.find(c=>c.id===id).word,id);
      await p.locator('#content').getByText(word,{exact:true}).first().waitFor();
      await p.context().close();
    });
    await check('tìm bài nghe theo tên chủ đề không dấu',async()=>{
      const p=await open(1);
      await p.goto(base+'student-listening.html');
      await p.locator('#listen-search').waitFor();
      const topic=await p.evaluate(()=>{const db=JSON.parse(localStorage.getItem('linguaflow.db.v1')),l=db.listeningLessons.find(l=>l.status==='active');return {title:l.title,name:db.topics.find(t=>t.id===l.topicId).name}});
      await p.locator('#listen-search').fill(topic.name.normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/gi,'d').toUpperCase());
      await p.getByText(topic.title).first().waitFor();
      await p.locator('#listen-search').fill('khong co bai nay');
      await p.waitForFunction(t=>!document.querySelector('#content').innerText.includes(t),topic.title);
      await overflow(p);
      await p.context().close();
    });
    await check('các bài đọc có tên khác nhau',async()=>{
      const p=await open(1);
      await p.goto(base+'student-reading.html');
      await p.locator('#reading-list .study-item').first().waitFor();
      const names=await p.locator('#reading-list .study-item strong').allTextContents();
      assert.equal(new Set(names).size,names.length);
      await overflow(p);
      await p.context().close();
    });
    await check('đề mở sau gói ôn không dùng chung bản nháp',async()=>{
      const p=await open(1,()=>{
        const db=JSON.parse(localStorage.getItem('linguaflow.db.v1'));
        db.reviewPlans.push({id:9001,studentId:1,cardIds:[],questions:[db.quizzes[0].questions[0]],steps:[],status:'active',createdAt:new Date().toISOString()});
        localStorage.setItem('linguaflow.db.v1',JSON.stringify(db));
      });
      await p.goto(base+'student-quiz.html?plan=9001');
      const pick=()=>p.locator('#quiz-form input[type=radio]').first().check({force:true});
      await pick();
      const drafts=()=>p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('lf.quiz.2.')));
      assert.equal((await drafts()).length,1);
      await p.locator('#close-quiz').first().click();
      await p.locator('[data-quiz]').first().click();
      await pick();
      assert.equal((await drafts()).length,2,'bản nháp gói ôn bị ghi đè');
      assert.match(p.url(),/quiz=\d+/);
      assert.doesNotMatch(p.url(),/plan=/);
      await p.context().close();
    });
    await check('xem lại đáp án giữ dấu hoàn thành của câu nghe',async()=>{
      const p=await open(1);
      const l=await p.evaluate(()=>{const l=JSON.parse(localStorage.getItem('linguaflow.db.v1')).listeningLessons.find(l=>l.status==='active');return {id:l.id,text:l.transcript_segments[0].text}});
      await p.goto(base+'student-listening.html?lesson='+l.id);
      const tab=p.locator('[data-listen-tab=step]');
      await tab.waitFor();
      await tab.click();
      await p.locator('[name=stepDictation]').fill(l.text);
      await p.locator('#listen-actions [type=submit]').click();
      await p.locator('.step-pill.is-done').waitFor();
      await p.locator('#reveal-step').click();
      await p.getByText('Đáp án câu 1:').waitFor();
      assert.equal(await p.locator('.step-pill.is-done').count(),1);
      await p.context().close();
    });
    await check('báo cáo quản trị không in thời gian dạng ISO',async()=>{
      const p=await open(6);
      await p.locator('[data-count="0"]').waitFor({state:'attached'});
      await p.evaluate(()=>{const s=document.querySelector('#metric-period');s.value='0';s.onchange();document.querySelector('[data-count="0"]').click()});
      const text=await p.locator('#metric-details').textContent();
      assert.ok(text.includes('#'));
      assert.doesNotMatch(text,/\dT\d\d:/);
      await p.context().close();
    });
    await check('trang không báo lỗi JavaScript',async()=>assert.deepEqual(errors,[]));
  }
  await browser.close();server.close();
  if(failed.length)process.exitCode=1;
})();
