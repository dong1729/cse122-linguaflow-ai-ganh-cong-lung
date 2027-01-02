// Chạy với Playwright. LF_BROWSER trỏ tới Chrome hoặc Chromium trên máy nếu cần.
// Kiểm tra phần lõi khu tự học trên bản tĩnh: sáng/tối, qua nửa đêm, hai tab và hộp thoại.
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
  let failed=0;
  for(const width of [390,1440]){
    const errors=[];
    const check=async(name,run)=>{
      const context=await browser.newContext({viewport:{width,height:900}});
      context.setDefaultTimeout(6000);
      await context.addInitScript(()=>sessionStorage.setItem('linguaflow.session',JSON.stringify({id:1})));
      // Khu tự học cần dữ liệu mẫu có sẵn, nên mở Tổng quan trước.
      const open=async route=>{
        const p=await context.newPage();
        p.on('pageerror',e=>errors.push(e.message));
        await p.goto(base+'student-dashboard.html');
        await p.waitForFunction(()=>localStorage.getItem('linguaflow.db.v1'));
        await p.goto(base+'student-personal-learning.html#/'+route);
        await p.locator('#view > *').first().waitFor();
        await p.waitForFunction(()=>window.LF?.official);
        return p;
      };
      try{await run(open);console.log(`PASS ${width} ${name}`)}
      catch(e){failed++;console.log(`FAIL ${width} ${name} · ${process.env.LF_DEBUG?e.message:e.message.split('\n')[0]}`)}
      finally{await context.close()}
    };

    await check('đổi sáng tối giữ nguyên màn đang làm',async open=>{
      // Trên máy tính, màn tập trung ẩn thanh trên nên thử ở Từ điển.
      const p=await open(width<800?'listen':'dictionary');
      const before=await p.evaluate(()=>{const v=document.querySelector('#view');v.firstElementChild.dataset.mark='1';return document.documentElement.dataset.surface});
      await p.locator('[data-theme-toggle]').click();
      assert.notEqual(await p.evaluate(()=>document.documentElement.dataset.surface),before);
      assert.equal(await p.locator('#view [data-mark]').count(),1,'màn hình bị vẽ lại');
      const label=await p.locator('[data-theme-toggle]').getAttribute('aria-label');
      assert.match(label,before==='dark'?/tối/:/sáng/);
    });
    await check('học qua nửa đêm tính vào ngày mới',async open=>{
      const p=await open('dashboard');
      const out=await p.evaluate(()=>{
        LF.store.addXp(20);
        const old=LF.store.getProgress().dailyXp;
        const real=Date;
        window.Date=class extends real{constructor(...a){super(...(a.length?a:[real.now()+864e5]))}static now(){return real.now()+864e5}};
        LF.store.addXp(5);
        const p=LF.store.getProgress();
        window.Date=real;
        return {old,daily:p.dailyXp,last:p.week.at(-1)};
      });
      assert.ok(out.old>=20);
      assert.deepEqual([out.daily,out.last],[5,5]);
    });
    await check('hai tab không ghi đè từ đã lưu của nhau',async open=>{
      const a=await open('dashboard'),b=await open('dashboard');
      await b.evaluate(()=>LF.store.saveWord('tab-b'));
      await a.waitForTimeout(300);
      await a.evaluate(()=>LF.store.saveWord('tab-a'));
      const words=await a.evaluate(()=>JSON.parse(localStorage.getItem('linguaflow.member.v1:1')).progress.savedWords);
      assert.ok(words.includes('tab-a')&&words.includes('tab-b'),words.join(','));
    });
    await check('hộp thoại giữ phím Tab, trả tiêu điểm và đóng khi quay lại',async open=>{
      const p=await open('dashboard');
      // Mở hộp thoại khi tiêu điểm đang ở nút thông báo.
      const show=()=>p.evaluate(()=>{document.querySelector('[data-notif-toggle]').focus();
        LF.ui.modal({title:'Thử',body:'<input aria-label="Thử">',actions:[{label:'Để sau'},{label:'Đồng ý'}]})});
      const inside=()=>p.evaluate(()=>!!document.activeElement.closest('.overlay'));
      await show();
      await p.waitForFunction(()=>document.activeElement.closest('.overlay'));
      for(let i=0;i<6;i++){await p.keyboard.press('Tab');assert.ok(await inside(),'Tab ra ngoài hộp thoại')}
      await p.keyboard.press('Escape');
      assert.ok(await p.evaluate(()=>document.activeElement.matches('[data-notif-toggle]')),'mất tiêu điểm');
      await p.waitForFunction(()=>!document.querySelector('.overlay'));
      await p.evaluate(()=>{location.hash='#/profile'});
      await p.waitForFunction(()=>document.body.dataset.view==='profile');
      await show();
      await p.goBack();
      await p.waitForFunction(()=>!document.querySelector('.overlay'));
    });
    await check('vạch chuỗi ngày và số thẻ đến hạn khớp dữ liệu chính thức',async open=>{
      const p=await open('dashboard');
      await p.waitForFunction(()=>LF.official&&LF.reviews&&document.querySelectorAll('.streak-dots .on').length);
      const out=await p.evaluate(()=>{
        const today=LF.week.dayKey(Date.now()),days=Array.from({length:7},(_,i)=>LF.week.shift(today,i-6));
        return {on:document.querySelectorAll('.streak-dots .on').length,want:days.filter(d=>LF.official.days.includes(d)).length,
          due:LF.reviews.due.length,tile:document.querySelector('.quick-tile').textContent};
      });
      assert.equal(out.on,out.want);
      assert.match(out.tile,out.due?new RegExp(`Ôn ${out.due} thẻ`):/Chưa có thẻ đến hạn/);
    });
    await check('nút thông báo báo đúng trạng thái đóng',async open=>{
      const p=await open('dashboard'),bell=p.locator('[data-notif-toggle]');
      await bell.click();assert.equal(await bell.getAttribute('aria-expanded'),'true');
      await p.mouse.click(5,890);
      assert.equal(await bell.getAttribute('aria-expanded'),'false');
    });
    if(errors.length){failed++;console.log(`FAIL ${width} lỗi JavaScript · ${[...new Set(errors)].join(' | ')}`)}
    else console.log(`PASS ${width} không có lỗi JavaScript`);
  }
  await browser.close();server.close();
  if(failed){console.log(failed+' lỗi');process.exitCode=1}
})();
