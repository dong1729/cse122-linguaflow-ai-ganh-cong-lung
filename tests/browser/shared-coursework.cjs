// Run with Playwright installed. LF_BROWSER can point to a local Chromium binary.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {spawn,execFileSync}=require('node:child_process');
const {mkdtempSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const {randomBytes}=require('node:crypto');
const {once}=require('node:events');

(async()=>{
  const dir=mkdtempSync(join(tmpdir(),'lf-channel-test-'));
  const password=randomBytes(22).toString('hex');
  const env={...process.env,VIDEO_DATA_DIR:dir,LF_APPROVAL_REQUIRED:'0',LF_SIGNUP_CODE:'',PORT:'0',HOST:'127.0.0.1',LF_ACCOUNT_PASSWORD:password};
  let server,browser;
  try {
    execFileSync(process.execPath,['scripts/create-account.mjs','teacher','teacher@example.test','Giảng viên kiểm thử'],{env});
    server=spawn(process.execPath,['server.js'],{env,stdio:['ignore','pipe','inherit']});
    const [line]=await once(server.stdout,'data');
    const base=line.toString().trim().split(' ').at(-1);
    browser=await chromium.launch({executablePath:process.env.LF_BROWSER||undefined});
    const teacher=await browser.newContext(), student=await browser.newContext();
    const t=await teacher.newPage(), s=await student.newPage();
    await t.goto(base+'/?login=1');
    await t.locator('#editor [name=email]').fill('teacher@example.test');
    await t.locator('#editor [name=password]').fill(password);
    await t.locator('#editor [type=submit]').click();
    await t.waitForURL('**/teacher-dashboard.html');
    // LF-M2-02: capture both breakpoints with isolated test accounts.
    async function capture(name){
      for(const width of [390,1440]){
        await t.setViewportSize({width,height:width===390?844:950});
        await t.evaluate(()=>document.fonts.ready.then(()=>true));
        assert.ok(await t.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' overflow '+width);
        await t.screenshot({path:'output/acceptance/campus/'+name+'-'+width+'.png'});
      }
    }
    await t.locator('#class-search').waitFor();
    await t.locator('#class-search').fill('lf-no-such-user');
    await t.getByText('Không có sinh viên phù hợp',{exact:true}).waitFor();
    await capture('T01-empty');
    await t.locator('[data-clear-filters]').click();
    assert.equal(await t.locator('#class-search').inputValue(),'');
    await t.getByText('Chưa có sinh viên được giao bài',{exact:true}).waitFor();
    let release;
    const gate=new Promise(resolve=>{release=resolve});
    await t.route('**/modules/teacher.js*',async route=>{await gate;await route.abort()},{times:1});
    await t.reload({waitUntil:'commit'});
    try {
      await t.locator('#content .loading').waitFor({timeout:10000});
      await capture('T01-loading');
    } finally { release() }
    await t.locator('#retry').waitFor();
    await capture('T01-error');
    // Địa chỉ tệp trong thông báo lỗi không có khoảng trắng, phải tự xuống dòng ở 390 px.
    await t.setViewportSize({width:390,height:844});
    await t.locator('.error-note').evaluate(el=>{el.textContent='Không tải được https://example.test/'+'module'.repeat(15)+'.js'});
    assert.ok(await t.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'long error overflow 390');
    await t.reload();
    await t.locator('#class-search').waitFor();
    await t.goto(base+'/pages/teacher-content-build.html');
    await t.locator('#create').click();
    await t.locator('#editor [name=title]').waitFor();
    await capture('T03-quiz');
    await s.goto(base+'/pages/register.html');
    await s.locator('[name=name]').fill('Sinh viên kiểm thử');
    await s.locator('[name=email]').fill('student@example.test');
    await s.locator('[name=password]').fill(password);
    await s.locator('[name=terms]').check();
    await s.locator('#register-form button.primary').click();
    await s.waitForURL('**/student-dashboard.html');
    await t.goto(base+'/pages/teacher-vocab-manage.html?tab=vocabSets');
    await t.locator('#create').click();
    await t.locator('[name=title]').fill('Campus test deck');
    await capture('T02-editor');
    await t.locator('#editor [type=submit]').click();
    await t.getByText('Campus test deck',{exact:true}).first().waitFor();
    await t.goto(base+'/pages/teacher-assignment.html');
    await t.locator('#create-assignment').click();
    await t.locator('[name=title]').fill('Campus writing test');
    await t.locator('#editor [name=description]').fill('Write about your campus and library.');
    await t.locator('[name=dueAt]').fill('2027-12-20T18:00');
    await t.locator('input[name^="student-"]').first().check();
    await capture('T04-deadline');
    await t.locator('#editor [type=submit]').click();
    await t.getByRole('heading',{name:'Campus writing test'}).waitFor();
    await t.locator('#assignment-search').fill('  CAMPUS   writing ');
    await t.getByRole('heading',{name:'Campus writing test'}).waitFor();
    await t.locator('#assignment-search').fill('lf-no-such-assignment');
    await t.getByText('Không có bài giao phù hợp',{exact:true}).waitFor();
    await capture('T04-empty');
    await s.goto(base+'/pages/student-submission.html');
    await s.locator('[data-assignment]').first().click();
    const answer='I study English in the campus library every afternoon with my friends.';
    await s.locator('[name=text]').fill(answer);
    await s.getByRole('button',{name:'Lưu nháp',exact:true}).click();
    await s.getByText(/^Đã lưu nháp lúc .* trên máy chủ$/).waitFor();
    // Mở tab mới để không dùng lại bản sao trong sessionStorage.
    const fresh=await student.newPage();
    await fresh.goto(base+'/pages/student-submission.html');
    await fresh.locator('[data-assignment]').first().click();
    assert.equal(await fresh.locator('[name=text]').inputValue(),answer);
    await fresh.close();
    s.once("dialog",d=>d.accept());
    await s.locator('#submission-form [type=submit]').click();
    await s.getByRole('button',{name:'Cập nhật bài nộp',exact:true}).waitFor();
    const teacherRecords=async()=> (await (await teacher.request.get(base+'/api/coursework')).json()).submissions;
    const before=await teacherRecords();
    const practice="I always check the new timetable before class because our language lab changes rooms every Friday.";
    await s.goto(base+'/pages/student-personal-learning.html#/write');
    await s.locator('#writeArea').fill(practice);
    await s.locator('[data-save-draft]').click();
    await s.locator('[data-review]').click();
    await s.locator('[data-ai-reject]').click({timeout:8000});
    assert.equal(await s.locator('#writeArea').inputValue(),practice);
    await s.reload();
    await s.locator('#writeArea').waitFor();
    assert.equal(await s.locator('#writeArea').inputValue(),practice);
    assert.equal(before.length,1);
    assert.deepEqual(await teacherRecords(),before);
    await t.goto(base+'/pages/teacher-grading.html');
    await t.locator('[data-submission]').first().click();
    assert.equal(await t.locator('[data-submission]').count(),1);
    assert.equal(await t.getByText(practice,{exact:true}).count(),0);
    // Gõ không dấu vẫn tìm được "Sinh viên kiểm thử"; xóa bộ lọc đưa bài trở lại.
    await t.locator('#grade-search').fill('sinh vien kiem');
    assert.equal(await t.locator('[data-submission]').count(),1);
    await t.locator('#grade-search').fill('lf-no-such-submission');
    await capture('T05-empty');
    await t.locator('[data-clear-filters]').click();
    assert.equal(await t.locator('[data-submission]').count(),1);
    console.log('PASS accent-insensitive search and clear-filter action');
    console.log('PASS private writing draft kept after rejection, absent from teacher grading');
    await s.goto(base+'/pages/student-submission.html');
    // Sinh viên nộp bản mới khi giảng viên đang viết nhận xét: giữ nhận xét, bỏ điểm cũ.
    const early='Nhận xét đang viết dở, chưa công bố.';
    await t.locator('[name=score]').fill('6');
    await t.locator('[name=feedback]').fill(early);
    await s.locator('[data-assignment]').first().click();
    await s.locator('[name=text]').fill(answer+' We also share notes.');
    s.once("dialog",d=>d.accept());
    await s.locator('#submission-form [type=submit]').click();
    await s.getByText(/Lần nộp 2/).first().waitFor();
    await t.reload();
    await t.locator('[data-submission]').first().click();
    await t.getByText(/Sinh viên đã nộp bản mới/).waitFor();
    assert.equal(await t.locator('[name=feedback]').inputValue(),early);
    assert.equal(await t.locator('[name=score]').inputValue(),'');
    console.log('PASS unfinished feedback survives a new submission');
    await t.locator('[name=score]').fill('8.5');
    await t.locator('[name=feedback]').fill('Good work. Please add more examples next time.');
    await capture('T05-feedback');
    t.once("dialog",d=>d.accept());
    await t.locator('#grading-form [type=submit]').click();
    await t.locator('#grade-list .badge').filter({hasText:'Đã chấm'}).waitFor();
    await capture('T05-saved');
    await s.reload();
    await s.locator('[data-assignment]').first().click();
    await s.getByText('Điểm chính thức: 8.5/10',{exact:true}).waitFor();
    assert.ok(await s.getByText('Good work. Please add more examples next time.',{exact:true}).isVisible());
    await s.getByText('Bài đã khóa. Bạn vẫn có thể đọc điểm và phản hồi phía trên.',{exact:true}).waitFor();
    assert.equal(await s.locator('#submission-form [type=submit]:enabled').count(),0);
    await t.goto(base+'/pages/teacher-dashboard.html');
    await t.locator('#class-search').waitFor();
    await capture('T01-class');
    // Bài đã chấm vẫn phải hiện khi mở từ nút "Xem bài nộp" của sinh viên.
    await t.locator('[data-student]').first().click();
    await t.locator('#student-skill a').click();
    await t.locator('#grade-list .badge').filter({hasText:'Đã chấm'}).waitFor();
    console.log('PASS graded work opens from the dashboard');
    console.log('PASS two browser profiles: create deck, assign, submit, grade, read feedback');
  } finally {
    if(browser) await browser.close();
    if(server && server.exitCode===null) { const stopped=once(server,'exit'); server.kill(); await stopped; }
    rmSync(dir,{recursive:true,force:true});
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
