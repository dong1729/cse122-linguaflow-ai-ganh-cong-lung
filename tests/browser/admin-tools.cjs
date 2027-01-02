// Chạy với Playwright. LF_BROWSER trỏ tới Chrome hoặc Chromium trên máy nếu cần.
// Kiểm tra Hồ sơ đầu vào, Điều hành, Xưởng Lumi, Hướng dẫn và Nguồn học liệu trên máy chủ với dữ liệu tạm.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {mkdtempSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join,resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const {randomBytes,randomUUID}=require('node:crypto');
const {once}=require('node:events');
const root=resolve(process.env.LF_ROOT||join(__dirname,'../..'));
const load=file=>import(pathToFileURL(join(root,file)).href);

(async()=>{
  process.env.LF_TEST_MAIL='1';
  const dir=mkdtempSync(join(tmpdir(),'lf-admin-tools-'));
  const password=randomBytes(22).toString('hex');
  let server,browser;
  const failed=[];
  try{
    const {sharedStore}=await load('backend/shared.js');
    const store=sharedStore(dir);
    const account=(name,email,role,level)=>store.create({name,email,password,level},role);
    const admin=await account('Quản trị thử','admin@example.test','admin');
    const teacher=await account('Giảng viên thử','teacher@example.test','teacher');
    await account('Người học A1','a1@example.test','student','A1');
    // Ba hồ sơ: một chờ duyệt đã phân lớp, một chưa phân lớp, một đã duyệt nhưng chưa kích hoạt.
    const apply=async(guest,name)=>{
      let a=store.exam.handle(guest,'start');
      while(a.question)a=store.exam.handle(guest,'choose',{id:a.id,question:a.question.id,choice:0});
      a=store.exam.handle(guest,'submit',{id:a.id});
      const app=store.admit.apply(guest,{name,email:guest+'@example.test',phone:'0912345678',dial:'+84',attempt:a.id});
      return store.admit.consume(guest,{code:app.mailbox.path.split('=')[1]},false);
    };
    const decide=(app,action,more={})=>store.admit.decide(admin,app.id,{requestId:randomUUID(),expectedRevision:app.revision,action,...more});
    const classed=await apply('lop','Hồ Sơ Có Lớp');
    decide(classed,'assign',{teacher:teacher.id,classId:'A1-02'});
    const bare=await apply('trong','Hồ Sơ Thiếu Lớp');
    decide(bare,'assign',{teacher:teacher.id,classId:''});
    const waiting=await apply('cho','Chờ Kích Hoạt');
    decide(waiting,'approve',{level:waiting.result.level,classId:'A1-02'});
    store.close();

    const env={...process.env,VIDEO_DATA_DIR:dir,PORT:'0',HOST:'127.0.0.1',LF_TEST_MAIL:'1',LF_APPROVAL_REQUIRED:'1'};
    server=spawn(process.execPath,['server.js'],{cwd:root,env,stdio:['ignore','pipe','inherit']});
    const [line]=await once(server.stdout,'data');
    const url=line.toString().trim().split(' ').at(-1);
    browser=await chromium.launch({executablePath:process.env.LF_BROWSER||undefined});
    for(const width of [390,1440]){
      const errors=[];
      const login=async email=>{
        const context=await browser.newContext({viewport:{width,height:900},timezoneId:'America/New_York'});
        const res=await context.request.post(url+'/api/auth/login',{data:{email,password},headers:{Origin:url}});
        assert.equal(res.status(),200);
        const p=await context.newPage();
        p.setDefaultTimeout(6000);
        p.on('pageerror',e=>errors.push(e.message));
        return p;
      };
      const check=async(name,run)=>{
        try{await run();console.log(`PASS ${width} ${name}`)}
        catch(e){failed.push(name);console.log(`FAIL ${width} ${name} · ${e.message.split('\n')[0]}`)}
      };
      const a=await login('admin@example.test');
      const go=async(page,ready)=>{
        await a.goto('about:blank');
        await a.goto(url+'/pages/'+page+'.html');
        await a.locator(ready).first().waitFor();
      };
      // Trả lời hộp xác nhận kế tiếp và cho biết hộp có hiện hay không.
      const answer=yes=>{
        const seen={text:''};
        a.once('dialog',d=>{seen.text=d.message();return yes?d.accept():d.dismiss()});
        return seen;
      };
      const settle=()=>a.waitForFunction(()=>!document.querySelector('#flow').hasAttribute('aria-busy'));
      const open=async()=>{
        await go('reviews','[data-file]');
        await a.locator(`[data-file="${classed.id}"]`).click();
        await a.locator('#decision').waitFor();
      };

      await check('cấp quyền lớp không đóng hồ sơ đang xem',async()=>{
        await open();
        await a.locator('#grant').evaluate(f=>{f.closest('details').open=true});
        await a.locator('#grant [name=classId]').fill('LOP-'+width);
        await a.locator('#grant button').click();
        await a.getByText('Thu hồi · LOP-'+width).waitFor({state:'attached'});
        await settle();
        assert.match(await a.locator('#detail').innerText(),/Hồ Sơ Có Lớp/);
      });
      await check('làm mới giữ mở bộ lọc thêm đang áp dụng',async()=>{
        await go('reviews','[data-file]');
        await a.getByText('Lọc thêm').click();
        await a.locator('#filters [name=hours]').fill('500');
        await a.locator('#reload').click();
        await settle();
        assert.equal(await a.locator('#filters [name=hours]').isVisible(),true);
      });
      await check('hỏi trước khi bỏ ghi chú hồ sơ',async()=>{
        await open();
        await a.locator('#decision [name=note]').fill('Đã gọi điện');
        const seen=answer(false);
        await a.locator(`[data-file="${bare.id}"]`).click();
        await settle();
        assert.match(seen.text,/chưa gửi/);
        assert.equal(await a.locator('#decision [name=note]').inputValue(),'Đã gọi điện');
        answer(true);
        await a.locator(`[data-file="${bare.id}"]`).click();
        await a.locator('#detail h2').filter({hasText:'Hồ Sơ Thiếu Lớp'}).waitFor();
      });

      const rule=async(scope,mode)=>{
        await a.locator('#settings [name=scope]').fill(scope);
        await a.locator('#settings [name=mode]').selectOption(mode);
        await a.locator('#settings button').click();
        await a.waitForTimeout(400);
      };
      await check('lưu chính sách xong giữ phạm vi và tính năng',async()=>{
        await go('features','#settings');
        const second=await a.locator('#settings [name=module] option').nth(1).getAttribute('value');
        await a.locator('#settings [name=module]').selectOption(second);
        await rule('GIU-'+width,'view');
        assert.match(await a.locator('#saved-rule').innerText(),/Đã lưu/);
        assert.equal(await a.locator('#settings [name=scope]').inputValue(),'GIU-'+width);
        assert.equal(await a.locator('#settings [name=module]').inputValue(),second);
      });
      await check('hạn mức ẩn không chặn nút lưu',async()=>{
        await go('features','#settings');
        await a.locator('#settings [name=limit]').fill('99999');
        await rule('AN-'+width,'view');
        assert.match(await a.locator('#saved-rule').innerText(),/Đã lưu/);
      });
      await check('mã lớp kèm khoảng trắng vẫn lưu được',async()=>{
        await go('features','#settings');
        await rule(' CACH-'+width+' ','view');
        assert.match(await a.locator('#saved-rule').innerText(),/Đã lưu/);
      });
      await check('không báo đã gỡ khi chưa có chính sách',async()=>{
        await go('features','#settings');
        await rule('TRONG-'+width,'inherit');
        assert.match(await a.locator('#problem').innerText(),/chưa có chính sách/);
        assert.equal(await a.locator('#saved-rule').innerText(),'');
      });
      await check('hành trình đăng ký giữ tiêu điểm bàn phím',async()=>{
        await go('features','[data-stage]');
        await a.locator('[data-stage="2"]').focus();
        await a.keyboard.press('Enter');
        await a.locator('[data-stage="2"][aria-pressed=true]').waitFor();
        assert.equal(await a.evaluate(()=>document.activeElement.dataset.stage),'2');
      });

      const versions=()=>a.locator('#versions article').count();
      await check('gói Lumi: hỏi trước khi thay, bỏ thông báo cũ, giờ Việt Nam',async()=>{
        await go('packages','#publish:enabled');
        const text=await a.locator('#json').inputValue();
        const pack={...JSON.parse(text),version:1+await versions()};
        await a.locator('#json').fill(JSON.stringify(pack));
        const seen=answer(false);
        await a.locator('#example').click();
        await settle();
        assert.match(seen.text,/đang soạn/);
        assert.equal(await a.locator('#json').inputValue(),JSON.stringify(pack));
        await a.locator('#publish:enabled').click();
        await a.getByText('Đã xuất bản vào cửa hàng.').waitFor();
        await settle();
        const expected=await a.evaluate(()=>new Date().toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}).slice(0,2));
        assert.equal((await a.locator('#versions small').first().innerText()).slice(0,2),expected);
        await a.locator('#json').press('End');
        await a.locator('#json').pressSequentially(' ');
        assert.equal(await a.locator('#outcome').innerText(),'');
      });
      await check('hoàn tác gói có bước xác nhận',async()=>{
        await go('packages','#publish:enabled');
        const seen=answer(false);
        await a.locator('[id^=undo]').first().click();
        await settle();
        assert.match(seen.text,/Ngừng bán/);
        assert.match(await a.locator('#versions').innerText(),/Đang mở/);
      });
      await check('sao chép yêu cầu khi không có bộ nhớ tạm hiện đại',async()=>{
        await go('packages','#publish:enabled');
        await a.evaluate(()=>{
          Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true});
          document.addEventListener('copy',()=>{window.copied=document.activeElement.value});
        });
        await a.locator('#copy').click();
        await settle();
        assert.match(await a.evaluate(()=>window.copied||''),/LinguaFlow/);
        assert.equal(await a.locator('#copy').innerText(),'Đã sao chép');
        await a.locator('#idea').fill('Quán cà phê');
        assert.match(await a.locator('#copy').innerText(),/^Sao chép/);
      });

      await check('hướng dẫn Lumi giữ bước và chỉ rõ bước trống',async()=>{
        await go('tour-editor','[data-step]');
        await a.locator('[data-step="1"]').focus();
        await a.keyboard.press('Enter');
        assert.equal(await a.evaluate(()=>document.activeElement.dataset.step),'1');
        await a.locator('#title').fill('Bước thử '+width);
        await a.locator('#save').click();
        await a.getByText('Đã lưu nháp.').waitFor();
        await settle();
        assert.equal(await a.locator('#title').inputValue(),'Bước thử '+width);
        await a.locator('#title').fill('');
        await a.locator('[data-step="0"]').click();
        await a.locator('#save').click();
        await settle();
        assert.match(await a.locator('#problem').innerText(),/Bước 2/);
        assert.equal(await a.locator('[data-step="1"]').getAttribute('aria-pressed'),'true');
      });
      await check('nguồn học liệu giữ tiêu điểm khi mở danh sách',async()=>{
        await go('content-sources','[data-source-expand]');
        const id=await a.locator('[data-source-expand]').first().getAttribute('data-source-expand');
        await a.locator(`[data-source-expand="${id}"]`).focus();
        await a.keyboard.press('Enter');
        await a.locator(`[data-source-expand="${id}"][aria-expanded=true]`).waitFor();
        assert.equal(await a.evaluate(()=>document.activeElement.dataset.sourceExpand),id);
        const item=a.locator('[data-item-toggle]').first(),key=await item.getAttribute('data-item-toggle');
        const label=await item.innerText();
        await item.focus();
        await a.keyboard.press('Enter');
        await a.waitForFunction(([k,l])=>[...document.querySelectorAll('[data-item-toggle]')].find(b=>b.dataset.itemToggle===k)?.innerText.trim()!==l,[key,label.trim()]);
        await a.waitForTimeout(100);
        assert.equal(await a.evaluate(()=>document.activeElement.dataset.itemToggle),key);
      });
      await check('không có lỗi JavaScript trên trang',async()=>assert.deepEqual(errors,[]));
      await a.context().close();
    }
  }finally{
    await browser?.close();
    if(server){server.kill();await once(server,'exit').catch(()=>{})}
    rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200});
  }
  if(failed.length){console.log(failed.length+' lỗi');process.exitCode=1}
})();
