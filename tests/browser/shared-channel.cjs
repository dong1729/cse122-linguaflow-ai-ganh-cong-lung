// Run with Playwright installed and network access to YouTube.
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
  const env={...process.env,VIDEO_DATA_DIR:dir,PORT:'0',HOST:'127.0.0.1',LF_ACCOUNT_PASSWORD:password};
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
    await s.goto(base+'/pages/register.html');
    await s.locator('[name=name]').fill('Sinh viên kiểm thử');
    await s.locator('[name=email]').fill('student@example.test');
    await s.locator('[name=password]').fill(password);
    await s.locator('[name=terms]').check();
    await s.locator('#register-form button.primary').click();
    await s.waitForURL('**/student-dashboard.html');
    const denied=await student.request.get(base+'/api/sources');
    assert.equal(denied.status(),403);
    assert.equal((await student.request.post(base+'/api/sources/edit',{data:{}})).status(),403);
    await t.goto(base+'/pages/content-sources.html');
    await t.locator('#import-channel').click();
    await t.locator('#editor [name=channel]').fill('@Computerphile');
    await t.locator('#editor [type=submit]').click();
    const channel=t.locator('.source-card').filter({has:t.getByRole('heading',{name:'Computerphile',exact:true})});
    await channel.waitFor({timeout:35000});
    const title=(await (await teacher.request.get(base+'/api/sources')).json());
    const source=title.contentSources.find(r=>r.name==='Computerphile');
    assert.equal(source.status,'pending');
    const items=title.contentSourceItems.filter(r=>r.sourceId===source.id);
    assert.ok(items.length);
    const studentLibrary=base+'/pages/student-video.html';
    const row=s.locator('.video-recommendation-channel').filter({has:s.getByRole('heading',{name:'Computerphile',exact:true})});
    await s.goto(studentLibrary);
    await s.waitForSelector('.video-recommendation-channel');
    assert.equal(await row.count(),0);
    await channel.locator('[data-source-toggle]').click();
    await t.locator('#editor [type=submit]').click();
    await channel.getByRole('button',{name:'Tắt nguồn',exact:true}).waitFor();
    // Reopen the SQLite store in a fresh Node process with the same origin.
    const stopped=once(server,'exit'); server.kill(); await stopped;
    server=spawn(process.execPath,['server.js'],{env:{...env, PORT:new URL(base).port},stdio:['ignore','pipe','inherit']});
    await once(server.stdout,'data');
    await s.reload();
    await row.waitFor();
    assert.equal(await row.locator('.video-recommendation-card').count(),items.length);
    assert.equal(await row.locator('[data-add-recommended]').first().getAttribute('data-url'),items[0].url);
    await channel.locator('[data-source-toggle]').click();
    await t.locator('#editor [type=submit]').click();
    await channel.getByRole('button',{name:'Bật nguồn',exact:true}).waitFor();
    await s.reload();
    await s.waitForSelector('.video-recommendation-channel');
    assert.equal(await row.count(),0);
    await s.locator('#logout').click();
    await s.waitForURL('**/index.html');
    assert.equal((await student.request.get(base+'/api/library')).status(),401);
    console.log('PASS: isolated Chromium profiles, real feed, pending -> visible -> hidden, video count',items.length,'server restarted, student denied management, logout invalidated');
  } finally {
    if(browser) await browser.close();
    if(server && server.exitCode===null) { const stopped=once(server,'exit'); server.kill(); await stopped; }
    rmSync(dir,{recursive:true,force:true});
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
