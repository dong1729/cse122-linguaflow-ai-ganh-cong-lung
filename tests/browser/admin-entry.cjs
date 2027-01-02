// Chạy với Playwright. LF_BROWSER trỏ tới Chrome hoặc Chromium trên máy nếu cần.
// Kiểm tra trang duyệt hồ sơ, các màn quản trị và trình soạn quiz trên bản máy chủ với dữ liệu tạm.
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
  const dir=mkdtempSync(join(tmpdir(),'lf-admin-entry-'));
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
    const quiz={title:'Quiz thử',level:'B1',status:'active',questions:[
      {id:1,question:'She ___ tea.',options:['drinks','drink','drinking','drunk'],answer:0,explain:'Ngôi thứ ba số ít.',skill_tag:'grammar',
        optionExplanations:['Đúng: Ngôi thứ ba số ít.','Sai: “drink” không phù hợp. Ngôi thứ ba số ít.','Thiếu trợ động từ is.','Sai: “drunk” không phù hợp. Ngôi thứ ba số ít.']},
      {id:2,question:'Opposite of cheap?',options:['expensive','small','fast','late'],answer:0,explain:'Trái nghĩa.',skill_tag:'vocabulary'}]};
    for(const title of ['Quiz thử','Quiz kỹ năng 390','Quiz kỹ năng 1440'])
      store.courses.write(teacher,[{entity:'quizzes',values:{...quiz,title}}]);
    store.close();

    const env={...process.env,VIDEO_DATA_DIR:dir,PORT:'0',HOST:'127.0.0.1',LF_TEST_MAIL:'1',LF_APPROVAL_REQUIRED:'1'};
    server=spawn(process.execPath,['server.js'],{cwd:root,env,stdio:['ignore','pipe','inherit']});
    const [line]=await once(server.stdout,'data');
    const url=line.toString().trim().split(' ').at(-1);
    browser=await chromium.launch({executablePath:process.env.LF_BROWSER||undefined});
    for(const width of [390,1440]){
      const errors=[];
      const login=async email=>{
        const context=await browser.newContext({viewport:{width,height:900},timezoneId:'Asia/Ho_Chi_Minh'});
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
      const a=await login('admin@example.test'),t=await login('teacher@example.test');
      const users=async()=>{await a.goto(url+'/pages/admin-user-management.html');await a.locator('#users-table tr').first().waitFor()};
      const row=(p,text)=>p.locator('tr').filter({hasText:text});
      const review=async(p,id)=>{
        await p.goto(url+'/pages/reviews.html');
        await p.locator(`[data-file="${id}"]`).click();
        await p.locator('#detail h2').first().waitFor();
      };

      await check('hủy xác nhận thì biểu mẫu người dùng vẫn mở',async()=>{
        await users();
        await row(a,'a1@example.test').locator('[data-edit]').click();
        await a.locator('#editor [name=name]').fill('Tên đang sửa');
        await a.locator('#editor [name=status]').selectOption('disabled');
        a.once('dialog',d=>d.dismiss());
        await a.locator('#editor [type=submit]').click();
        await a.waitForTimeout(300);
        assert.equal(await a.locator('#editor [name=name]').isVisible(),true);
        assert.equal(await a.locator('#editor [name=name]').inputValue(),'Tên đang sửa');
      });
      await check('lọc được tài khoản A1',async()=>{
        await users();
        await a.locator('#level-filter').selectOption('A1');
        assert.equal(await row(a,'a1@example.test').count(),1);
        assert.equal(await row(a,'teacher@example.test').count(),0);
      });
      await check('tài khoản chờ kích hoạt có nhãn và không có nút máy chủ từ chối',async()=>{
        await users();
        await a.locator('#status-filter').selectOption('pending_activation');
        const line=row(a,'cho@example.test');
        assert.match(await line.innerText(),/Chờ kích hoạt/);
        assert.equal(await line.locator('[data-edit]:enabled,[data-status]:enabled,[data-archive]:enabled').count(),0);
      });
      await check('danh sách rỗng có nút xóa bộ lọc',async()=>{
        await users();
        await a.locator('#search').fill('khong co ai');
        await a.locator('[data-clear-filters]').click();
        assert.ok(await row(a,'a1@example.test').count());
      });
      await check('nhật ký quản trị ghi bằng tiếng Việt',async()=>{
        await a.goto(url+'/pages/admin-dashboard.html');
        await a.locator('.lf-operations details summary').click();
        const log=a.locator('.lf-operations details [role=status]');
        await log.locator('p').first().waitFor();
        const text=await log.innerText();
        assert.match(text,/Duyệt hồ sơ/);
        assert.doesNotMatch(text,/admission\./);
      });
      await check('cấu hình không có ô lọc cấp độ luôn cho kết quả rỗng',async()=>{
        await a.goto(url+'/pages/admin-config.html');
        await a.locator('#config-table tr').first().waitFor();
        const filter=a.locator('#level-filter');
        if(await filter.count()){
          await filter.selectOption('B1');
          assert.ok(await a.locator('[data-code]').count());
        }
        await a.goto(url+'/pages/admin-config.html?tab=topics');
        await a.locator('#level-filter').selectOption('B1');
      });
      await check('phễu đăng ký hiện lớp đã phân',async()=>{
        await a.goto(url+'/pages/features.html');
        await a.locator('.report-row').first().waitFor();
        assert.match(await a.locator('.report-row').filter({has:a.locator(`a[href$="${classed.id}"]`)}).innerText(),/A1-02/);
      });
      await check('đổi phạm vi không xóa thông báo đang soạn',async()=>{
        await a.goto(url+'/pages/features.html');
        await a.locator('#settings [name=mode]').selectOption('off');
        await a.locator('#settings [name=message]').fill('Bảo trì tối nay');
        await a.locator('#settings [name=scope]').fill('A1-02');
        assert.equal(await a.locator('#settings [name=message]').inputValue(),'Bảo trì tối nay');
        assert.equal(await a.locator('#settings [name=mode]').inputValue(),'off');
      });
      await check('liên kết từ phễu mở thẳng hồ sơ',async()=>{
        await a.goto(url+'/pages/reviews.html?application='+classed.id);
        await a.locator('#detail h2').first().waitFor();
        assert.match(await a.locator('#detail').innerText(),/Hồ Sơ Có Lớp/);
      });
      await check('xem trước báo thiếu lời nhắn, ghi chú và lớp',async()=>{
        await review(a,bare.id);
        await a.locator('#preview').click();
        assert.match(await a.locator('#problem').innerText(),/lớp/);
        await a.locator('#decision [name=action]').selectOption('reject');
        await a.locator('#preview').click();
        assert.match(await a.locator('#problem').innerText(),/lý do/);
        await a.locator('#decision [name=note]').fill('Trùng hồ sơ');
        await a.locator('#preview').click();
        assert.match(await a.locator('#problem').innerText(),/học viên/);
        assert.equal(await a.locator('#confirmation').isHidden(),true);
        await a.locator('#decision [name=message]').fill('Hẹn bạn đợt sau.');
        await a.locator('#preview').click();
        assert.match(await a.locator('#summary').innerText(),/Hẹn bạn đợt sau/);
      });
      await check('giảng viên biết hồ sơ thiếu lớp cần quản trị phân công',async()=>{
        await review(t,bare.id);
        await t.locator('#preview').click();
        assert.match(await t.locator('#problem').innerText(),/quản trị/i);
      });
      await check('lịch sử xét duyệt ghi tên người và thao tác tiếng Việt',async()=>{
        await review(t,classed.id);
        await t.locator('#detail details summary').last().click();
        const text=await t.locator('#detail details').last().innerText();
        assert.match(text,/Phân công · Quản trị thử/);
        assert.match(text,/Gửi hồ sơ · Học viên/);
      });
      await check('phản hồi không phải JSON có thông báo tiếng Việt',async()=>{
        await a.route('**/api/reviews',r=>r.fulfill({status:404,contentType:'text/html',body:'<!doctype html><p>404'}));
        try{
          await a.goto(url+'/pages/reviews.html');
          await a.waitForFunction(()=>document.querySelector('#problem').textContent);
          assert.match(await a.locator('#problem').innerText(),/máy chủ/);
        }finally{await a.unroute('**/api/reviews')}
      });
      await check('đổi đáp án quiz không giữ lời giải tự sinh cũ',async()=>{
        await t.goto(url+'/pages/teacher-content-build.html?tab=quizzes');
        await row(t,'Quiz thử').locator('[data-edit]').click();
        const first=t.locator('[data-question]').first();
        await first.locator('[data-answer]').selectOption(width===390?'1':'3');
        await t.locator('#editor > .modal-actions [type=submit]').click();
        await t.locator('#editor').waitFor({state:'hidden'});
        const data=await (await t.request.get(url+'/api/coursework')).json();
        const q=data.quizzes.find(r=>r.title==='Quiz thử').questions[0];
        q.optionExplanations.forEach((why,i)=>{
          if(i!==q.answer)assert.doesNotMatch(why,/^Đúng:/);
          else assert.match(why,/^Đúng:/);
        });
        assert.equal(q.optionExplanations[2],'Thiếu trợ động từ is.');
      });
      await check('xóa câu quiz không làm lệch kỹ năng câu sau',async()=>{
        await t.goto(url+'/pages/teacher-content-build.html?tab=quizzes');
        await row(t,'Quiz kỹ năng '+width).locator('[data-edit]').click();
        await t.locator('[data-question]').first().locator('[data-remove-question]').click();
        await t.locator('#editor > .modal-actions [type=submit]').click();
        await t.locator('#editor').waitFor({state:'hidden'});
        const data=await (await t.request.get(url+'/api/coursework')).json();
        assert.deepEqual(data.quizzes.find(r=>r.title==='Quiz kỹ năng '+width).questions.map(q=>q.skill_tag),['vocabulary']);
      });
      await check('JSON sai trong Xưởng Lumi báo bằng tiếng Việt',async()=>{
        await a.goto(url+'/pages/packages.html');
        await a.locator('#publish:enabled').waitFor();
        await a.locator('#json').fill('{"packageId":');
        await a.waitForFunction(()=>/JSON/.test(document.querySelector('#validation').textContent)&&!/SHA/.test(document.querySelector('#validation').textContent));
        assert.match(await a.locator('#validation').innerText(),/chưa đúng cú pháp/);
      });
      await check('bài đọc đang soạn không mất khi bấm nhầm bài khác',async()=>{
        await a.goto(url+'/pages/reader.html');
        await a.locator('#compose [name=code]').fill('bai-'+width);
        await a.locator('#compose [type=submit]').click();
        // Lần chạy thứ hai đã có sẵn #edit0, nên phải chờ đúng thông báo của lần lưu này.
        await a.getByText('Đã lưu bản nháp.').waitFor();
        await a.locator('#compose [name=title]').fill('Tên chưa lưu');
        a.once('dialog',d=>d.dismiss());
        await a.locator('#edit0').click();
        await a.waitForTimeout(200);
        assert.equal(await a.locator('#compose [name=title]').inputValue(),'Tên chưa lưu');
      });
      await check('hướng dẫn Lumi đóng được khi máy chủ lỗi',async()=>{
        const s=await login('a1@example.test');
        await s.goto(url+'/pages/student-dashboard.html');
        await s.locator('button[title="Hướng dẫn cùng Lumi"]').click();
        await s.locator('.lf-guide #skip').waitFor();
        await s.route('**/api/me/tours',r=>r.fulfill({status:500,contentType:'application/json',body:'{"error":"Lỗi thử"}'}));
        await s.locator('.lf-guide #skip').click();
        await s.locator('.lf-guide').waitFor({state:'detached'});
        await s.context().close();
      });
      if(width===1440)await check('xác nhận quyết định lưu được và khóa biểu mẫu',async()=>{
        await review(a,bare.id);
        await a.locator('#decision [name=classId]').fill('A1-03');
        await a.locator('#preview').click();
        await a.locator('#decide').click();
        await a.locator('#decision').waitFor({state:'detached'});
        await a.locator('#detail').filter({hasText:'Đã duyệt'}).waitFor();
      });
      await check('không có lỗi JavaScript trên trang',async()=>assert.deepEqual(errors,[]));
      await a.context().close();await t.context().close();
    }
  }finally{
    await browser?.close();
    if(server){server.kill();await once(server,'exit').catch(()=>{})}
    rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200});
  }
  if(failed.length){console.log(failed.length+' lỗi');process.exitCode=1}
})();
