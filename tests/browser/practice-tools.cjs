// Chạy với Playwright. LF_BROWSER trỏ tới Chrome hoặc Chromium trên máy nếu cần.
// Kiểm tra khu tự học: luyện nói, phát âm, nghe, viết, thẻ từ, lộ trình và các mốc giờ Việt Nam.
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
  // Máy ở New York, lúc 02:00 ngày 30/12 giờ Việt Nam: ngày của máy vẫn là 29/12.
  const NOW='2026-12-30T02:00:00+07:00';
  for(const width of [390,1440]){
    const errors=[];
    const open=async(route,seed)=>{
      const context=await browser.newContext({viewport:{width,height:900},timezoneId:'America/New_York'});
      const p=await context.newPage();
      p.setDefaultTimeout(6000);
      p.on('pageerror',e=>errors.push(e.message));
      await p.clock.setFixedTime(new Date(NOW));
      await p.addInitScript(()=>{
        sessionStorage.setItem('linguaflow.session',JSON.stringify({id:1}));
        // Micro giả: kịch bản tự phát kết quả nhận giọng.
        window.SpeechRecognition=window.webkitSpeechRecognition=class{
          start(){window.mic=this;this.stopped=0}
          stop(){this.stopped++}
          abort(){}
          say(text,isFinal){this.onresult?.({resultIndex:0,results:[Object.assign([{transcript:text}],{isFinal})]})}
        };
      });
      await p.goto(base+'student-dashboard.html');
      await p.waitForFunction(()=>localStorage.getItem('linguaflow.db.v1'));
      await p.goto(base+'student-personal-learning.html#/onboard');
      await p.waitForFunction(()=>window.LF?.store&&document.querySelector('#app').children.length);
      await p.evaluate(()=>{
        if(!LF.store.getProfile())LF.store.createProfile({name:'Sinh viên thử',goal:'travel',level:'B1',interests:['travel'],minutes:20,style:'visual'});
        LF.store.finishPlacement('B1');
        window.played=[];window.stops=0;
        LF.speech.speak=text=>{window.played.push(text)};
        const stop=LF.speech.stop;LF.speech.stop=()=>{window.stops++;stop()};
        const toast=LF.ui.toast;window.toasts=[];LF.ui.toast=(m,o)=>{window.toasts.push(m);toast(m,o)};
      });
      if(seed)await p.evaluate(seed);
      await p.evaluate(r=>LF.router.nav(r),route);
      return p;
    };
    const check=async(name,route,run,seed)=>{
      let p;
      try{p=await open(route,seed);await run(p);console.log(`PASS ${width} ${name}`)}
      catch(e){failed.push(name);console.log(`FAIL ${width} ${name} · ${e.message.split('\n')[0]}`)}
      finally{await p?.context().close()}
    };

    await check('sang ngày mới biểu đồ tuần dời đúng chiều','dashboard',async p=>{
      const week=await p.evaluate(()=>{
        const key='linguaflow.member.v1:1',s=JSON.parse(localStorage.getItem(key));
        s.progress.today='2026-12-28';s.progress.week=[1,2,3,4,5,6,7];
        localStorage.setItem(key,JSON.stringify(s));LF.store.load();
        return LF.store.getProgress().week;
      });
      assert.deepEqual(week,[3,4,5,6,7,0,0]);
    });
    await check('thưởng tuần không mở lại ngày hôm sau','rewards',async p=>{
      const claimed=await p.evaluate(()=>{
        LF.store.claimMission('weekly',100);LF.store.claimMission('daily-x',5);
        const key='linguaflow.member.v1:1',s=JSON.parse(localStorage.getItem(key));
        s.progress.today='2026-12-29';if(s.progress.weeklyClaimedOn)s.progress.weeklyClaimedOn='2026-12-29';
        localStorage.setItem(key,JSON.stringify(s));LF.store.load();
        return LF.store.getProgress().claimed;
      });
      assert.deepEqual(claimed,['weekly']);
    });
    await check('thử thách tuần kết thúc ở thứ hôm nay','rewards',async p=>{
      assert.equal(await p.locator('.challenge-days .today small').innerText(),'T4');
    });
    await check('hạn ôn, thứ và lời chào theo giờ Việt Nam','dashboard',async p=>{
      const r=await p.evaluate(()=>{
        LF.store.saveMistake({id:'m1',prompt:'a',fix:'b'});LF.store.deferMistake('m1',1);
        return [LF.store.getProgress().mistakes.find(m=>m.id==='m1').due,LF.util.last7().at(-1).iso,LF.util.greeting()];
      });
      assert.deepEqual(r,['2026-12-31','2026-12-30','Chào buổi sáng']);
    });
    await check('lỗi chọn ôn lại sau không còn đến hạn','grammar',async p=>{
      await p.locator('[data-tab=mistakes]').click();
      await p.locator('[data-review-start]').click();
      await p.locator('[data-review-next]').click();
      assert.equal(await p.evaluate(()=>LF.store.getProgress().mistakes[0].due),'2026-12-31');
      assert.match(await p.locator('.mistake-due').textContent(),/Đã hẹn/);
    },()=>LF.store.saveMistake({id:'m1',kind:'grammar',prompt:'She go',fix:'She goes',route:'grammar'}));
    await check('bấm đúp trong hộp thoại chỉ chạy một lần','dashboard',async p=>{
      const count=await p.evaluate(()=>{
        let n=0;LF.ui.modal({title:'Thử',actions:[{label:'Chạy',onClick:()=>{n++}}]});
        const b=document.querySelector('.overlay [data-action]');b.click();b.click();return n;
      });
      assert.equal(count,1);
    });
    await check('luyện nói giữ phần đã nhận giọng','speak',async p=>{
      await p.locator('[data-mic]').click();
      const text=await p.locator('.speak-sentence').innerText();
      await p.evaluate(t=>{mic.say(t,true)},text);
      assert.equal(await p.locator('.speak-interim').innerText(),text);
      await p.locator('[data-stop]').last().click();
      await p.locator('.score-hero').waitFor();
      assert.match(await p.locator('.score-hero').innerText(),/100%/);
    });
    await check('câu tự đọc không hiện null%','speak',async p=>{
      await p.locator('[data-self]').click();
      assert.doesNotMatch(await p.locator('#view').textContent(),/null%/);
      assert.match(await p.locator('.seen-word').first().textContent(),/Tự đọc/);
    });
    await check('phát âm: đổi âm hủy lượt thu cũ','pron',async p=>{
      await p.locator('[data-sound]').first().click();
      await p.locator('[data-rec]').first().click();
      await p.locator('[data-pron-next]').click();
      await p.evaluate(()=>{mic.say('ship',true);mic.onend?.()});
      assert.equal((await p.locator('#recResult').textContent()).trim(),'');
    });
    await check('phát âm: nút tạm dừng dừng thu','pron',async p=>{
      await p.locator('[data-sound]').first().click();
      await p.locator('[data-rec]').first().click();
      await p.evaluate(()=>{window.first=mic});
      await p.locator('[data-rec-start]').click();
      assert.deepEqual(await p.evaluate(()=>[mic===first,first.stopped]),[true,1]);
    });
    await check('chép chính tả đếm từ khi gõ','listen',async p=>{
      for(let i=0;i<5&&!await p.locator('#dictInput').count();i++){
        await p.locator('[data-opt]').first().click();
        await p.locator('[data-check]').click();
        await p.locator('[data-next]').click();
      }
      await p.locator('#dictInput').fill('one two three');
      assert.match(await p.locator('.dictation-meta').innerText(),/3 từ/);
    });
    await check('tên không hợp lệ bị chặn từ bước tạo hồ sơ','onboard',async p=>{
      const next=p.locator('[data-act=next]');
      await p.locator('#obName').fill('Minh <3');
      assert.equal(await next.isDisabled(),true);
      await p.locator('#obName').fill('Minh Anh');
      assert.equal(await next.isDisabled(),false);
    });
    await check('lộ trình không bật lại chuyển động đã tắt','path',async p=>{
      await p.locator('.sky-map').waitFor();
      assert.equal(await p.evaluate(()=>document.documentElement.dataset.motion),'off');
    },()=>LF.store.toggleSetting('motion'));
    await check('kiểm tra cấp độ không hứa xu ngoài ví máy chủ','path',async p=>{
      await p.locator('[data-lesson=l13]').click();
      const answers=await p.evaluate(()=>LF.data.placement.questions.filter(q=>['B1','B2'].includes(q.level)).slice(0,3).map(q=>q.answer));
      for(const [i,a] of answers.entries())await p.locator(`.ck-q[data-q="${i}"] [data-o="${a}"]`).click();
      await p.locator('.overlay .btn-primary').click();
      await p.locator('.ck-result').waitFor();
      assert.doesNotMatch(await p.locator('.overlay').last().innerText(),/30 xu/);
    },()=>{
      const p=LF.store.getProgress();p.stats.pathDone=12;
      document.head.insertAdjacentHTML('beforeend','<meta name="lf-member" content="1">');
    });
    await check('bài đầu vào dừng âm thanh khi chuyển câu','placement',async p=>{
      await p.locator('[data-act=start]').click();
      const before=await p.evaluate(()=>stops);
      await p.locator('[data-act=go][data-i="1"]').click();
      assert.ok(await p.evaluate(()=>stops)>before);
      const same=await p.evaluate(()=>stops);
      await p.locator('[data-act=option]').first().click();
      assert.equal(await p.evaluate(()=>stops),same);
    });
    const study=async(p,mode)=>{
      await p.locator('[data-deck]:enabled').last().click();
      await p.locator('#fcMode').selectOption(mode);
      await p.locator('.overlay .btn-primary').click();
    };
    await check('ghép thẻ giữ vị trí các nghĩa','flashcards',async p=>{
      await study(p,'match');
      const order=()=>p.locator('[data-md]').evaluateAll(l=>l.map(b=>b.dataset.md).join());
      const before=await order();
      for(let i=0;i<8;i++){
        await p.locator('[data-mw]').nth(i%4).click();
        assert.equal(await order(),before);
      }
    });
    await check('lật thẻ bằng phím giữ tiêu điểm','flashcards',async p=>{
      await study(p,'flip');
      await p.locator('.fc-card').focus();
      await p.keyboard.press('Space');
      assert.equal(await p.evaluate(()=>document.activeElement.classList.contains('fc-card')),true);
    });
    await check('xong lộ trình thì đủ 13/13 bài','dashboard',async p=>{
      assert.match(await p.locator('.continue-progress').innerText(),/13 \/ 13/);
    },()=>{LF.store.getProgress().stats.pathDone=13});
    await check('từ chưa lưu không báo đã có trong sổ tay','dashboard',async p=>{
      await p.locator('[data-vocab]').first().click();
      await p.locator('.vocab-modal').waitFor();
      assert.doesNotMatch(await p.locator('.vocab-modal').innerText(),/Đã có trong sổ tay/);
    });
    await check('thông báo không nêu số liệu mẫu','dashboard',async p=>{
      assert.doesNotMatch(await p.locator('#notifPanel').textContent(),/12 ngày|9 thẻ|3 bạn|21:00/);
    });
    await check('hộp thoại và thông báo không dựng HTML từ tên bộ thẻ','flashcards',async p=>{
      await p.evaluate(()=>{LF.ui.modal({title:'<i id="bad">Bộ</i>',subtitle:'<i id="bad">x</i>'});LF.ui.toast('<i id="bad">x</i>')});
      assert.equal(await p.locator('#bad').count(),0);
      assert.equal(await p.locator('.overlay h3').innerText(),'<i id="bad">Bộ</i>');
    });
    await check('ngày hiển thị chung theo giờ Việt Nam','dashboard',async p=>{
      assert.equal(await p.evaluate(async()=>(await import('../js/ui.js')).date('2026-12-30T01:00:00+07:00')),'30/12/2026');
    });
    const seedWriting=()=>{
      const [a,b]=Object.values(LF.data.writingPrompts);
      LF.store.saveWritingAttempt(a,{text:'Old saved text.',wordCount:3});
      LF.store.saveWritingAttempt(b,{text:'Other prompt text.',wordCount:3});
      LF.store.saveWritingDraft(a,'My new unsaved draft.');
      window.ids=[a.id,b.id];
      window.synced=[];window.addEventListener('linguaflow:writing-sync',e=>synced.push(e.detail.promptId));
    };
    const openWriting=async p=>{
      await p.locator('.writing-prompt-bar').waitFor();
      await p.locator(`[data-select-prompt="${await p.evaluate(()=>ids[0])}"]`).click();
    };
    await check('nạp bản cũ hỏi trước khi ghi đè nháp','write',async p=>{
      await openWriting(p);
      await p.locator('[data-load-attempt]').first().click();
      await p.locator('.overlay .btn-ghost').click();
      assert.equal(await p.locator('#writeArea').inputValue(),'My new unsaved draft.');
      await p.locator('.overlay').waitFor({state:'detached'});
      await p.locator('[data-load-attempt]').first().click();
      await p.locator('.overlay .btn-primary').click();
      assert.equal(await p.locator('#writeArea').inputValue(),'Old saved text.');
    },seedWriting);
    await check('xóa lượt của đề khác đồng bộ đúng đề','write',async p=>{
      await openWriting(p);
      await p.locator('[data-toggle-history]').click();
      await p.locator('.writing-history-item').filter({hasText:'Other prompt text.'}).locator('[data-del-attempt]').click();
      await p.evaluate(()=>{synced.length=0});
      await p.locator('.overlay .btn-danger').click();
      assert.deepEqual(await p.evaluate(()=>synced),[await p.evaluate(()=>ids[1])]);
    },seedWriting);
    await check('sửa bài sau phân tích hiện lời nhắc','write',async p=>{
      await openWriting(p);
      await p.locator('#writeArea').fill('I usually wake up early and drink coffee before my class starts at eight.');
      await p.locator('[data-review]').click();
      await p.locator('[data-ai-accept]').waitFor();
      const note=p.getByText('Nội dung bài viết vừa thay đổi.');
      assert.equal(await note.isVisible(),false);
      await p.locator('#writeArea').press('End');
      await p.locator('#writeArea').pressSequentially(' Really');
      assert.equal(await note.isVisible(),true);
    },seedWriting);
    if(errors.length){failed.push('lỗi JavaScript');console.log(`FAIL ${width} lỗi JavaScript · ${errors[0]}`)}
  }
  await browser.close();server.close();
  if(failed.length){console.log(failed.length+' lỗi');process.exitCode=1}
})();
