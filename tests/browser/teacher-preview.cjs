// Chạy với Playwright. LF_BROWSER trỏ tới Chrome hoặc Chromium trên máy nếu cần.
// Kiểm tra bản xem trước khi giảng viên soạn video, soạn quiz và danh sách chấm bài, trên bản tĩnh.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {createServer}=require('node:http');
const {readFile}=require('node:fs/promises');
const {join,extname,resolve}=require('node:path');
const root=resolve(process.env.LF_ROOT||join(__dirname,'../..'));
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.mp4':'video/mp4'};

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
  const teacher=JSON.parse(await readFile(join(root,'assets/data/db.json'),'utf8')).users.find(u=>u.role==='teacher').id;
  const failed=[];
  for(const width of [390,1440]){
    const errors=[];
    const check=async(name,route,run)=>{
      const context=await browser.newContext({viewport:{width,height:900}});
      const p=await context.newPage();
      p.setDefaultTimeout(6000);
      p.on('pageerror',e=>errors.push(e.message));
      await p.addInitScript(id=>sessionStorage.setItem('linguaflow.session',JSON.stringify({id})),teacher);
      try{await p.goto(base+route);await run(p);console.log(`PASS ${width} ${name}`)}
      catch(e){failed.push(name);console.log(`FAIL ${width} ${name} · ${process.env.LF_DEBUG?e.message:e.message.split('\n')[0]}`)}
      finally{await context.close()}
    };
    const videos=p=>p.evaluate(()=>JSON.parse(localStorage.getItem('linguaflow.db.v1')).videoLessons.length);
    const editor=async p=>{
      await p.locator('#create-video').click();
      const f=name=>p.locator(`#editor [name=${name}]`);
      await f('title').fill('Video xem thử');
      await f('sourceCredit').fill('Video của trường');
      await f('topicId').selectOption({index:1}).catch(()=>f('topicId').selectOption({index:0}));
      await p.locator('#editor [data-en]').first().fill('I study English every morning.');
      await p.locator('#editor [data-vi]').first().fill('Tôi học tiếng Anh mỗi sáng.');
      await p.locator('#editor [data-question]').first().fill('When do I study?');
      const choices=p.locator('#editor [data-choice]');
      for(const [i,text] of ['Morning','Noon','Evening','Night'].entries())await choices.nth(i).fill(text);
      await p.locator('#editor [data-explanation]').first().fill('Câu nói every morning.');
    };
    const time=p=>p.locator('#teacher-video-preview video').evaluate(v=>v.currentTime);

    await check('soạn video: bấm từ và mốc giờ trong bản xem trước không lưu bài','teacher-content-build.html?tab=videoLessons',async p=>{
      await editor(p);
      const before=await videos(p);
      await p.locator('#video-live-transcript [data-video-word]').first().click();
      await p.locator('#video-live-transcript [data-seek]').first().click();
      await p.waitForTimeout(400);
      assert.equal(await p.locator('#editor [name=title]').isVisible(),true);
      assert.equal(await videos(p),before);
    });
    await check('soạn video: sửa câu xong vẫn tua được theo mốc','teacher-content-build.html?tab=videoLessons',async p=>{
      await editor(p);
      await p.locator('#editor [data-start]').first().fill('2');
      await p.locator('#preview-video').click();
      await p.locator('#teacher-video-preview video').waitFor();
      await p.waitForFunction(()=>document.querySelector('#teacher-video-preview video').readyState>0);
      await p.locator('#editor [data-vi]').first().fill('Sáng nào tôi cũng học tiếng Anh.');
      await p.locator('#video-live-transcript [data-seek]').first().evaluate(b=>{b.type='button';b.click()});
      await p.waitForFunction(()=>document.querySelector('#teacher-video-preview video').currentTime>=2,null,{timeout:2000});
      assert.ok(await time(p)>=2);
    });
    await check('soạn video: nhập phụ đề hỏi trước khi thay câu đã soạn','teacher-content-build.html?tab=videoLessons',async p=>{
      await editor(p);
      const file={name:'cau.srt',mimeType:'text/plain',buffer:Buffer.from('1\n00:00:00,000 --> 00:00:02,000\nThe library opens at eight.\n')};
      let asked=0;
      p.once('dialog',d=>{asked++;return d.dismiss()});
      await p.locator('#subtitle-file').setInputFiles(file);
      await p.waitForTimeout(300);
      assert.equal(asked,1);
      assert.equal(await p.locator('#editor [data-vi]').first().inputValue(),'Tôi học tiếng Anh mỗi sáng.');
      p.once('dialog',d=>d.accept());
      await p.locator('#subtitle-file').setInputFiles(file);
      await p.getByText('Đã nhập 1 câu.').waitFor();
      assert.equal(await p.locator('#editor [data-en]').first().inputValue(),'The library opens at eight.');
    });
    await check('soạn quiz: xóa câu hỏi thì bản xem trước bỏ theo','teacher-content-build.html?tab=quizzes',async p=>{
      await p.locator('#create').click();
      await p.locator('#add-question').click();
      const preview=p.locator('[data-live-preview] fieldset');
      assert.equal(await preview.count(),2);
      await p.locator('#editor [data-remove-question]').last().click();
      assert.equal(await preview.count(),1);
    });
    await check('chấm bài: danh sách đánh dấu đúng bài đang mở','teacher-grading.html',async p=>{
      await p.locator('#grade-state').selectOption('');
      const rows=p.locator('[data-submission]');
      await rows.first().waitFor();
      assert.ok(await rows.count()>1,'cần ít nhất hai bài nộp mẫu');
      for(const i of [0,1]){
        const id=await rows.nth(i).getAttribute('data-submission');
        await rows.nth(i).click();
        assert.deepEqual(await p.locator('[data-submission].selected').evaluateAll(all=>all.map(b=>b.dataset.submission)),[id]);
      }
    });
    const clean=!errors.length;
    console.log(`${clean?'PASS':'FAIL'} ${width} không có lỗi JavaScript trên trang${clean?'':' · '+errors[0]}`);
    if(!clean)failed.push('lỗi JavaScript');
  }
  await browser.close();
  server.close();
  if(failed.length){console.log(failed.length+' lỗi');process.exitCode=1}
})();
