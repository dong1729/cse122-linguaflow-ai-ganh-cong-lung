// Chạy với Playwright. LF_BROWSER trỏ tới Chrome hoặc Chromium trên máy nếu cần.
// Khu tự học vẽ lại cả màn sau mỗi thao tác. Kiểm tra người dùng bàn phím không bị mất chỗ đang đứng.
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
      const file=resolve(join(root,decodeURIComponent(new URL(req.url,'http://x').pathname)));
      if(!file.startsWith(root))throw Error();
      res.setHeader('Content-Type',mime[extname(file)]||'application/octet-stream');
      res.end(await readFile(file));
    }catch{res.statusCode=404;res.end()}
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const base=`http://127.0.0.1:${server.address().port}/pages/`;
  const browser=await chromium.launch({executablePath:process.env.LF_BROWSER||undefined});
  const context=await browser.newContext({viewport:{width:1280,height:900},timezoneId:'Asia/Ho_Chi_Minh'});
  const p=await context.newPage(), errors=[], failed=[];
  p.setDefaultTimeout(8000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>sessionStorage.setItem('linguaflow.session',JSON.stringify({id:1})));
  await p.goto(base+'student-dashboard.html');
  await p.waitForFunction(()=>localStorage.getItem('linguaflow.db.v1'));
  const visit=async(route,ready)=>{
    await p.goto(base+'student-personal-learning.html?v='+route+'#/'+route);
    await p.locator(ready).first().waitFor();
    await p.waitForTimeout(400);
  };
  const press=async(selector,key='Enter')=>{await p.locator(selector).first().focus();await p.keyboard.press(key)};
  const on=(selector,note)=>p.waitForFunction(s=>document.activeElement?.matches(s),selector,{timeout:4000})
    .catch(async()=>assert.fail(note+' · đang ở '+await p.evaluate(()=>document.activeElement.outerHTML.slice(0,90))));
  const check=async(name,run)=>{
    try{await run();console.log('PASS',name)}
    catch(e){failed.push(name);console.log('FAIL',name,'·',e.message.split('\n')[0])}
  };

  await check('kiểm tra đầu vào',async()=>{
    await visit('placement','[data-act="start"]');
    await press('[data-act="start"]');
    await on('.pl-prompt','vào câu đầu');
    await press('[data-act="option"][data-i="1"]');
    await on('[data-act="option"][data-i="1"]','vừa chọn đáp án');
    await press('[data-act="next"]');
    await on('.pl-prompt','sang câu hai');
    // Hộp thoại hỏi thoát đang mở thì hết giờ: phải còn nguyên màn kết quả.
    await p.locator('[data-act="quit"]').click();
    await p.locator('.overlay').waitFor();
    await p.evaluate(()=>{LF.drafts.left=()=>0});
    await p.locator('.pl-result-card').waitFor();
    await p.locator('.overlay').waitFor({state:'detached'});
  });
  await check('thiết lập hồ sơ',async()=>{
    await visit('onboard','#obName');
    await p.locator('#obName').fill('Minh Anh');
    await press('[data-act="next"]');
    await p.locator('[data-act="goal"]').first().waitFor();
    await press('[data-act="goal"][data-id="travel"]');
    await on('[data-act="goal"][data-id="travel"]','vừa chọn mục tiêu');
  });
  await check('luyện đọc',async()=>{
    await visit('read','[data-start-quiz]');
    await press('[data-start-quiz]');
    await on('.pl-prompt','vào câu hỏi');
    await press('[data-opt="1"]');
    await on('[data-opt="1"]','vừa chọn đáp án');
    await press('[data-check]');
    await on('[data-next-q]','vừa kiểm tra');
    await p.keyboard.press('Enter');
    await on('.pl-prompt','sang câu hai');
  });
  await check('luyện nghe',async()=>{
    await visit('listen','[data-check]');
    await press('[data-opt="0"]');
    await on('[data-opt="0"]','vừa chọn đáp án');
    await press('[data-check]');
    await on('[data-next]','vừa kiểm tra');
    await p.keyboard.press('Enter');
    await on('.practice-instruction','sang câu hai');
  });
  await check('luyện nói bằng cách gõ',async()=>{
    await visit('speak','[data-self]');
    await p.locator('.speak-manual summary').click();
    await press('#speakManual');
    assert.equal(await p.locator('.speak-manual').getAttribute('open'),'','khung gõ phải còn mở');
    await on('#speakManual','ô còn trống');
    // Dấu nháy cong của bàn phím điện thoại vẫn khớp.
    const text=await p.locator('.speak-sentence').innerText();
    await p.locator('#speakManual').fill(text.replaceAll("'",'’'));
    await p.keyboard.press('Enter');
    await on('[data-speak-next]','vừa chấm');
    assert.match(await p.locator('.score-hero').innerText(),/100%/);
    assert.equal(await p.locator('.word-diff .miss').count(),0);
  });
  await check('hội thoại AI',async()=>{
    await visit('chat','[data-scenario]');
    await press('[data-scenario]');
    await on('.chat-choice','vào kịch bản');
    await p.locator('#chatInput').fill('Could I get a large flat white to go, please?');
    await p.keyboard.press('Enter');
    await p.waitForFunction(()=>document.querySelectorAll('.msg').length>=3&&!document.querySelector('.chat-typing'));
    await on('#chatInput','tới lượt gõ tiếp');
    await press('.chat-choice');
    await p.waitForFunction(()=>document.querySelectorAll('.msg').length>=5&&!document.querySelector('.chat-typing'));
    await on('.chat-choice,[data-end]','tới lượt chọn tiếp');
  });
  await check('ôn ngữ pháp và sổ lỗi',async()=>{
    await visit('grammar','[data-gp]');
    const head=await p.locator('[data-gp][aria-expanded="false"]').first().getAttribute('data-gp');
    await press(`[data-gp="${head}"]`);
    await on(`[data-gp="${head}"][aria-expanded="true"]`,'vừa mở chủ điểm');
    const right=await p.evaluate(id=>LF.data.grammarPoints.find(g=>g.id===id).quiz.answer,head);
    await press(`[data-gq="${head}"][data-gi="${right?0:1}"]`);
    await on(`[data-gq="${head}"]`,'trả lời sai, còn chọn lại được');
    await press(`[data-gq="${head}"][data-gi="${right}"]`);
    await on('.gram-quiz .fb','trả lời đúng');
    await press('[data-tab="mistakes"]');
    await on('[data-tab="mistakes"]','vừa đổi thẻ');
    await p.locator('[data-mistake-remove]').last().focus();
    await p.keyboard.press('Enter');
    await on('[data-landing]','vừa gỡ lỗi');
  });
  await check('đồng hồ tập trung',async()=>{
    await visit('focus','[data-preset="15"]');
    await press('[data-preset="15"]');
    await on('[data-preset="15"]','vừa đổi số phút');
  });
  if(errors.length){failed.push('lỗi JavaScript');console.log('FAIL lỗi JavaScript ·',errors.join(' | '))}
  await browser.close();server.close();
  process.exit(failed.length?1:0);
})();
