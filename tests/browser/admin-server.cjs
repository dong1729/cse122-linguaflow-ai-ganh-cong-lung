// Chạy với Playwright. LF_BROWSER trỏ tới Chrome hoặc Chromium trên máy nếu cần.
// Phần quản trị chỉ có ở bản máy chủ: thông báo, khóa AI và mật khẩu tạm. Dùng thư mục dữ liệu riêng, xong thì xóa.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {spawn,execFileSync}=require('node:child_process');
const {mkdtempSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join,resolve}=require('node:path');
const {randomBytes}=require('node:crypto');
const {once}=require('node:events');

(async()=>{
  const cwd=resolve(__dirname,'../..');
  const dir=mkdtempSync(join(tmpdir(),'lf-admin-screens-'));
  const password=randomBytes(22).toString('hex');
  const env={...process.env,VIDEO_DATA_DIR:dir,LF_APPROVAL_REQUIRED:'0',LF_SIGNUP_CODE:'',PORT:'0',HOST:'127.0.0.1',LF_ACCOUNT_PASSWORD:password};
  let server,browser;
  try {
    execFileSync(process.execPath,['scripts/create-account.mjs','admin','admin@example.test','Quản trị kiểm thử'],{env,cwd});
    server=spawn(process.execPath,['server.js'],{env,cwd,stdio:['ignore','pipe','inherit']});
    const [line]=await once(server.stdout,'data');
    const base=line.toString().trim().split(' ').at(-1);
    browser=await chromium.launch({executablePath:process.env.LF_BROWSER||undefined});
    const context=await browser.newContext({viewport:{width:1440,height:900}});
    const p=await context.newPage(),errors=[],dialogs=[];
    p.setDefaultTimeout(8000);
    p.on('pageerror',e=>errors.push(e.message));
    p.on('dialog',d=>{dialogs.push(d.type());void d.accept()});
    const login=async(page,email,secret)=>{
      await page.goto(base+'/?login=1');
      await page.locator('#editor [name=email]').fill(email);
      await page.locator('#editor [name=password]').fill(secret);
      await page.locator('#editor [type=submit]').click();
      await page.waitForURL('**/pages/*');
    };
    const config=async()=>{
      await p.goto(base+'/pages/admin-config.html');
      await p.locator('#notice-panel form').waitFor({state:'attached'});
      await p.locator('#ai-settings [data-mode]').filter({hasNotText:'Đang kiểm tra'}).waitFor();
      if(!await p.locator('#notice-panel').evaluate(e=>e.open))await p.locator('#notice-panel summary').click();
    };
    const title=p.locator('#notice-panel [name=title]'),text=p.locator('#notice-panel [name=body]'),status=p.locator('#notice-panel > p');
    await login(p,'admin@example.test',password);

    await config();
    await title.fill('Bảo trì tối nay');
    await text.fill('Hệ thống nghỉ lúc 22 giờ.');
    await p.locator('#config-table [data-edit]').first().click();
    await p.locator('#modal [type=submit]').click();
    await p.locator('#toast').filter({hasText:'Đã lưu danh mục.'}).waitFor();
    await status.filter({hasText:'Có thay đổi chưa lưu.'}).waitFor();
    assert.equal(await title.inputValue(),'Bảo trì tối nay');
    assert.equal(await text.inputValue(),'Hệ thống nghỉ lúc 22 giờ.');
    console.log('PASS lưu danh mục giữ thông báo đang soạn');

    dialogs.length=0;
    await p.goto(base+'/pages/admin-dashboard.html');
    assert.deepEqual(dialogs,['beforeunload']);
    await config();
    dialogs.length=0;
    await p.goto(base+'/pages/admin-dashboard.html');
    assert.deepEqual(dialogs,[]);
    console.log('PASS chỉ hỏi lại khi rời trang mà thông báo chưa lưu');

    await config();
    await title.fill('Lịch thi');
    await text.fill('Thi ngày 5/1.');
    assert.equal(await p.locator('#notice-panel [data-length]').textContent(),'Tiêu đề 8/100 · Nội dung 13/1000 ký tự');
    await p.locator('#notice-panel [type=submit]').click();
    await status.filter({hasText:'Đã tắt thông báo.'}).waitFor();
    assert.equal(await p.evaluate(()=>document.activeElement.textContent),'Lưu thông báo');
    await title.fill('Lịch thi mới');
    assert.equal(await status.textContent(),'Có thay đổi chưa lưu.');
    await title.fill('Lịch thi');
    assert.equal(await status.textContent(),'');
    // Quản trị viên khác lưu trước: bản cũ bị từ chối, Bỏ thay đổi lấy bản mới về.
    const other=await context.newPage();
    await other.goto(base+'/pages/admin-config.html');
    await other.locator('#notice-panel summary').click();
    await other.locator('#notice-panel [name=title]').fill('Bản mới hơn');
    await other.locator('#notice-panel [type=submit]').click();
    await other.locator('#notice-panel > p').filter({hasText:'Đã tắt thông báo.'}).waitFor();
    await other.close();
    await title.fill('Bản cũ');
    await p.locator('#notice-panel [type=submit]').click();
    await status.filter({hasNotText:/Đang lưu|chưa lưu/}).waitFor();
    assert.equal(await title.inputValue(),'Bản cũ');
    await p.locator('#notice-panel [data-reset]').click();
    await status.filter({hasText:'Đã trở về bản đang lưu.'}).waitFor();
    assert.equal(await title.inputValue(),'Bản mới hơn');
    console.log('PASS đếm ký tự, bỏ thay đổi và xung đột khi hai người cùng sửa thông báo');

    // Không có khóa nên máy chủ từ chối trước khi gọi nhà cung cấp nào.
    const key=p.locator('#ai-settings input');
    const sent=p.waitForRequest(r=>r.url().endsWith('/api/admin/ai')&&r.method()==='POST');
    await key.focus();
    await p.keyboard.press('Enter');
    assert.equal(JSON.parse((await sent).postData()).action,'enable');
    await p.locator('#ai-settings [data-error]').filter({hasText:/./}).waitFor();
    await p.waitForFunction(()=>document.activeElement.matches('#ai-settings input'));
    await p.locator('#ai-settings [data-action=refresh]').click();
    await p.waitForFunction(()=>document.activeElement.dataset.action==='refresh');
    console.log('PASS Enter ở ô khóa AI gửi kiểm tra và tiêu điểm không mất');

    await p.goto(base+'/pages/admin-user-management.html');
    await p.locator('#create').click();
    const secret=p.locator('#modal [name=password]');
    await secret.fill('tam');
    assert.equal(await secret.getAttribute('type'),'password');
    await p.locator('#show-password').check();
    assert.equal(await secret.getAttribute('type'),'text');
    await p.locator('#make-password').click();
    const made=await secret.inputValue();
    assert.equal(made.length,16);
    await p.fill('#modal [name=name]','Giảng viên mới');
    await p.fill('#modal [name=email]','moi@example.test');
    await p.selectOption('#modal [name=role]','teacher');
    await p.locator('#modal [type=submit]').click();
    await p.locator('#toast').filter({hasText:'Đã lưu người dùng.'}).waitFor();
    const guest=await browser.newContext(),t=await guest.newPage();
    await login(t,'moi@example.test',made);
    await t.waitForURL('**/teacher-dashboard.html');
    await guest.close();
    console.log('PASS mật khẩu tạm ngẫu nhiên đăng nhập được');

    await p.goto(base+'/pages/admin-dashboard.html');
    await p.getByRole('button',{name:'Kiểm tra máy chủ'}).click();
    await p.getByRole('button',{name:'Kiểm tra lại'}).waitFor();
    await p.waitForFunction(()=>document.activeElement.textContent==='Kiểm tra lại');
    await p.fill('#ops-search','phan thuong');
    assert.equal(await p.locator('#ops-count').textContent(),'1 công cụ phù hợp');
    assert.equal(await p.locator('#ops-links a').count(),1);
    console.log('PASS kiểm tra máy chủ giữ tiêu điểm, tìm công cụ không cần dấu');

    // Thêm tình huống mới phía trên dòng này.
    assert.deepEqual(errors,[]);
  } finally {
    if(browser)await browser.close();
    if(server&&server.exitCode===null){const stopped=once(server,'exit');server.kill();await stopped}
    rmSync(dir,{recursive:true,force:true});
  }
})().catch(e=>{console.error(e);process.exitCode=1});
