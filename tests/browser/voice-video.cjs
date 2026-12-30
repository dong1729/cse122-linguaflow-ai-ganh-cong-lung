// Chạy với Playwright. LF_BROWSER trỏ tới Chrome hoặc Chromium trên máy nếu cần.
// Kiểm tra nút nghe không khóa trang (học thử, kiểm tra trình độ, ngữ pháp), luyện nói và soạn bài từ video.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {createServer}=require('node:http');
const {readFile}=require('node:fs/promises');
const {join,extname,resolve}=require('node:path');
const root=resolve(process.env.LF_ROOT||join(__dirname,'../..'));
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.mp4':'video/mp4'};

(async()=>{
  // Bản tĩnh: runtime.js báo không có máy chủ, tệp video mẫu có thể bị giữ lại để thử mạng chậm.
  let holdMedia=null;
  const server=createServer(async(req,res)=>{
    try{
      const path=decodeURIComponent(new URL(req.url,'http://x').pathname);
      if(path==='/js/runtime.js'){res.setHeader('Content-Type','text/javascript');return res.end('export const server=false;')}
      if(path==='/js/domain/sample.js'){
        res.setHeader('Content-Type','text/javascript');
        return res.end("import {placementBank,placementLines as lines} from './placement-bank.js';export const sample=placementBank.filter(q=>q.pool==='entry');export {lines};");
      }
      const file=resolve(join(root,path));
      if(!file.startsWith(root))throw Error();
      if(extname(file)==='.mp4'&&holdMedia)await holdMedia;
      res.setHeader('Content-Type',mime[extname(file)]||'application/octet-stream');
      res.end(await readFile(file));
    }catch{res.statusCode=404;res.end()}
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const base=`http://127.0.0.1:${server.address().port}/`;
  const browser=await chromium.launch({executablePath:process.env.LF_BROWSER||undefined});
  const failed=[];
  for(const width of [390,1440]){
    const errors=[];
    const open=async(user)=>{
      const context=await browser.newContext({viewport:{width,height:900}});
      const p=await context.newPage();
      p.setDefaultTimeout(6000);
      p.on('pageerror',e=>errors.push(e.message));
      await p.addInitScript(id=>{
        if(id)sessionStorage.setItem('linguaflow.session',JSON.stringify({id}));
        // Giọng đọc giả: câu đọc kéo dài tới khi bị ngắt hoặc kịch bản gọi finish().
        window.spoken=[];
        let now=null;
        const voice={lang:'en-US',name:'Giọng thử',voiceURI:'thu',localService:true};
        window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};
        const synth={getVoices:()=>[voice],get speaking(){return !!now},addEventListener(){},removeEventListener(){},
          speak(u){now=u;window.spoken.push(u.text);setTimeout(()=>u.onstart?.(),0)},
          cancel(){const u=now;now=null;if(u)setTimeout(()=>u.onerror?.({error:'interrupted'}),0)}};
        Object.defineProperty(window,'speechSynthesis',{value:synth,configurable:true});
        window.finish=()=>{const u=now;now=null;u?.onend?.()};
      },user);
      return p;
    };
    const check=async(name,user,run)=>{
      let p;
      try{p=await open(user);await run(p);console.log(`PASS ${width} ${name}`)}
      catch(e){failed.push(name);console.log(`FAIL ${width} ${name} · ${process.env.LF_DEBUG?e.message:e.message.split('\n')[0]}`)}
      finally{await p?.context().close()}
    };
    const speaking=p=>p.waitForFunction(()=>speechSynthesis.speaking);

    await check('học thử nghe: chọn đáp án khi lời thoại đang phát',0,async p=>{
      await p.goto(base+'pages/trial.html?skill=listening');
      await p.locator('#play').click();
      await speaking(p);
      await p.locator('#pick1').click();
      await p.locator('#next').waitFor({timeout:1500});
      await p.locator('#next').click();
      await p.getByText('Đúng 1/1 câu.').waitFor();
      assert.equal(await p.evaluate(()=>speechSynthesis.speaking),false);
    });
    await check('kiểm tra trình độ: bắt đầu khi đang thử âm thanh',0,async p=>{
      await p.goto(base+'pages/placement.html');
      await p.locator('#listen').click();
      await speaking(p);
      await p.locator('#start').click();
      await p.locator('[data-choice]').first().waitFor({timeout:1500});
    });
    await check('kiểm tra trình độ: lưu câu nghe khi đoạn nghe đang phát',0,async p=>{
      await p.goto(base+'pages/placement.html');
      await p.locator('#start').click();
      for(let i=0;i<6;i++){
        await p.locator('[data-choice]').first().waitFor();
        if(await p.locator('#listen').count())break;
        const label=await p.locator('.between b').first().innerText();
        await p.locator('[data-choice]').first().click();
        await p.locator('#next').click();
        await p.waitForFunction(old=>document.querySelector('.between b')?.innerText!==old,label);
      }
      const before=await p.locator('.between b').first().innerText();
      await p.locator('#listen').click();
      await speaking(p);
      await p.locator('[data-choice]').first().click();
      await p.locator('#next').click();
      await p.waitForFunction(old=>document.querySelector('.between b')?.innerText!==old,before,{timeout:1500});
      assert.equal(await p.evaluate(()=>speechSynthesis.speaking),false);
    });
    await check('truyện ngữ pháp: sang mốc khác khi đang đọc',0,async p=>{
      await p.goto(base+'pages/grammar-lab.html?trial=1&story=1');
      await p.locator('#story-audio').click();
      await speaking(p);
      const before=await p.locator('.question').innerText();
      await p.locator('#story-next').click();
      await p.waitForFunction(old=>document.querySelector('.question').innerText!==old,before,{timeout:1500});
      assert.equal(await p.locator('#problem').innerText(),'');
    });
    await check('phòng ngữ pháp: vào luyện khi đang đọc câu mẫu',0,async p=>{
      await p.goto(base+'pages/grammar-lab.html?trial=1');
      await p.locator('[data-lesson]').first().click();
      await p.locator('#audio,#hear,#books').first().waitFor();
      if(!await p.locator('#audio,#hear').count())await p.locator('#books').click();
      await p.locator('#audio,#hear').first().click();
      await speaking(p);
      await p.locator('#practice').click();
      await p.locator('[data-answer]').first().waitFor({timeout:1500});
    });
    await check('học thử sổ từ: lưu từ cập nhật số lượt còn lại',0,async p=>{
      await p.goto(base+'pages/trial.html?skill=words');
      await p.locator('[data-word="0"]').click();
      const before=await p.locator('.pill').first().innerText();
      await p.locator('#save').click();
      await p.getByText('Đã lưu',{exact:true}).last().waitFor();
      const after=await p.locator('.pill').first().innerText();
      assert.equal(parseInt(after),parseInt(before)-1);
    });
    await check('trang chủ: đổi hoạt động khi tệp nghe chưa tải xong',0,async p=>{
      let release;
      holdMedia=new Promise(r=>{release=r});
      try{
        await p.goto(base+'index.html#try-dictation');
        await p.locator('.lf-audio').click();
        await p.locator('[data-try="flashcards"]').click();
        release();
        await p.waitForTimeout(600);
        assert.deepEqual(await p.evaluate(()=>window.spoken),[]);
      }finally{release();holdMedia=null}
    });
    await check('luyện nói: rời kịch bản khi đang nghe mẫu không báo lỗi giọng',1,async p=>{
      await p.goto(base+'pages/student-talk.html');
      await p.locator('[data-open]').first().click();
      await p.locator('[data-say-index]').first().click();
      await speaking(p);
      await p.locator('[data-back]').first().click();
      await p.waitForTimeout(300);
      assert.doesNotMatch(await p.locator('body').innerText(),/Chưa phát được/);
    });
    await check('luyện nói: đánh dấu đã luyện giữ câu trả lời',1,async p=>{
      await p.goto(base+'pages/student-talk.html');
      await p.locator('[data-open]').first().click();
      await p.locator('#talk-answer').fill('Hi, I am An. I just moved in.');
      await p.locator('#talk-mark').click();
      await p.locator('#talk-mark').filter({hasText:'Đã luyện hôm nay'}).waitFor();
      assert.equal(await p.locator('#talk-answer').inputValue(),'Hi, I am An. I just moved in.');
      assert.equal(await p.locator('#talk-mark').isDisabled(),true);
      assert.match(await p.locator('.talk-meta').innerText(),/[1-9]\d* lượt đã lưu/i);
    });

    // Trình soạn bài từ video chỉ có ở bản máy chủ. Gắn riêng thành phần và giả lập /api/studio.
    const studio=async p=>{
      await p.route('**/api/studio**',route=>{
        const path=new URL(route.request().url()).pathname;
        const rows=['I study English every morning.','The library opens at eight.','We finish our homework together.']
          .map((text,i)=>({id:i+1,start:i*4,end:i*4+3,text,translation:''}));
        const reply=path.endsWith('/status')?{youtube:true}:path.endsWith('/studio')?{lessons:[]}:
          path.endsWith('/analyze')?{segments:rows,level:'A2',questions:[],analysis:{count:15,wpm:90,keywords:[]}}:{};
        return route.fulfill({contentType:'application/json',body:JSON.stringify(reply)});
      });
      await p.goto(base+'pages/guest-lessons.html');
      await p.locator('.ds-lesson').first().waitFor();
      await p.evaluate(async()=>{
        const {mountStudio}=await import('/js/learning/video-studio.js');
        const host=document.createElement('div');
        document.querySelector('#main').replaceChildren(host);
        mountStudio(host,{open:async()=>{},progress:()=>null}).show();
      });
    };
    const review=async p=>{
      await studio(p);
      await p.locator('[data-source="url"]').click();
      await p.locator('#vs-url').fill('https://youtu.be/f2FlKi3GNvQ');
      await p.locator('#vs-title').fill('Một ngày ở trường');
      await p.locator('#vs-method').selectOption('manual');
      await p.locator('#vs-text').fill('0:00 I study English every morning.\n0:04 The library opens at eight.\n0:08 We finish our homework together.');
      await p.locator('#vs-analyze').click();
      await p.locator('.vs-cue').nth(2).waitFor();
    };
    await check('soạn video: bỏ một câu thì đánh số lại',1,async p=>{
      await review(p);
      await p.locator('.vs-cue').first().locator('[data-del]').click();
      assert.deepEqual((await p.locator('.vs-cue [data-hear]').allInnerTexts()).map(t=>t.trim()),['▶ 1','▶ 2']);
      assert.equal(await p.locator('.vs-cue').nth(1).locator('[lang=en]').getAttribute('aria-label'),'Câu 2');
    });
    await check('soạn video: hỏi trước khi bỏ phụ đề đã sửa',1,async p=>{
      await review(p);
      await p.locator('.vs-cue [lang=vi]').first().fill('Tôi học tiếng Anh mỗi sáng.');
      let asked='';
      p.once('dialog',d=>{asked=d.message();return d.dismiss()});
      await p.locator('#vs-discard').click();
      assert.match(asked,/chưa lưu/);
      assert.equal(await p.locator('.vs-cue [lang=vi]').first().inputValue(),'Tôi học tiếng Anh mỗi sáng.');
      p.once('dialog',d=>d.accept());
      await p.locator('#vs-change').click();
      await p.locator('#vs-form').waitFor();
    });
    await check('soạn video: chọn tệp giữ tên bài đã nhập',1,async p=>{
      await studio(p);
      await p.locator('#vs-title').fill('Tên tôi đặt');
      const file=name=>({name,mimeType:'video/mp4',buffer:Buffer.from('x')});
      await p.locator('#vs-file').setInputFiles(file('quay-man-hinh.mp4'));
      assert.equal(await p.locator('#vs-title').inputValue(),'Tên tôi đặt');
      await p.locator('#vs-title').fill('');
      await p.locator('#vs-file').setInputFiles(file('tap-mot.mp4'));
      await p.locator('#vs-file').setInputFiles(file('tap-hai.mp4'));
      assert.equal(await p.locator('#vs-title').inputValue(),'tap-hai');
    });
    await check('soạn video: tệp phụ đề luôn có tên',1,async p=>{
      await review(p);
      await p.locator('#vs-title').evaluate(el=>{el.value='🎬🎬'});
      const [file]=await Promise.all([p.waitForEvent('download'),p.locator('#vs-export').click()]);
      assert.equal(file.suggestedFilename(),'phu-de.en.srt');
    });
    const same=JSON.stringify(errors)==='[]';
    console.log(`${same?'PASS':'FAIL'} ${width} không có lỗi JavaScript trên trang${same?'':' · '+errors[0]}`);
    if(!same)failed.push('lỗi JavaScript');
  }
  await browser.close();
  server.close();
  if(failed.length){console.log(failed.length+' lỗi');process.exitCode=1}
})();
