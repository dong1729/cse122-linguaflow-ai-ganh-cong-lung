// Chạy với Playwright. LF_BROWSER trỏ tới Chrome hoặc Chromium trên máy nếu cần.
// Kiểm tra việc sửa thẻ và bài giao sau khi bộ từ bị lưu trữ hoặc sinh viên bị khóa.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const {mkdtempSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const {randomBytes}=require('node:crypto');
const {once}=require('node:events');

(async()=>{
  const dir=mkdtempSync(join(tmpdir(),'lf-teacher-edits-'));
  const password=randomBytes(22).toString('hex');
  let server,browser;
  const failed=[];
  const check=async(name,run)=>{
    try{await run();console.log('PASS '+name)}
    catch(e){failed.push(name);console.log('FAIL '+name+' · '+e.message.split('\n')[0])}
  };
  try {
    const {sharedStore}=await import('../../backend/shared.js');
    const store=sharedStore(dir),c=store.courses;
    const account=(name,email,role)=>store.create({name,email,password},role);
    const admin=await account('Quản trị thử','admin@example.test','admin');
    const teacher=await account('Giảng viên thử','teacher@example.test','teacher');
    const an=await account('Sinh viên An','an@example.test','student');
    const binh=await account('Sinh viên Bình','binh@example.test','student');
    const write=(user,entity,values)=>c.write(user,[{entity,values}]);
    const find=(table,title)=>c.snapshot(teacher)[table].find(r=>(r.title||r.word)===title);
    const day=n=>new Date(Date.now()+n*86400000).toISOString();
    write(teacher,'vocabSets',{title:'Bộ đang dùng',level:'B1'});
    write(teacher,'vocabSets',{title:'Bộ cũ',level:'B1'});
    const old=find('vocabSets','Bộ cũ');
    write(teacher,'flashcards',{setId:old.id,word:'campus',meaning:'khuôn viên',phonetic:'/ˈkæmpəs/',type:'noun',example:'The campus is quiet.'});
    const base={description:'Write about the campus.',level:'B1',targetWords:80,keywords:[],studentIds:[an.id,binh.id],dueAt:day(5)};
    write(teacher,'assignments',{...base,title:'Bài có bộ từ',type:'vocabulary',resourceId:old.id,resourceType:'vocabSets'});
    write(teacher,'assignments',{...base,title:'Bài có người bị khóa',type:'writing'});
    const essay=find('assignments','Bài có người bị khóa');
    write(an,'submissions',{assignmentId:essay.id,text:'I study English in the campus library every afternoon.'});
    write(teacher,'vocabSets',{id:old.id,status:'archived'});
    // Bình nộp đúng hạn, sau đó giảng viên rút hạn về hôm qua.
    write(teacher,'assignments',{...base,title:'Bài bị rút hạn',type:'writing',studentIds:[binh.id]});
    const cut=find('assignments','Bài bị rút hạn');
    write(binh,'submissions',{assignmentId:cut.id,text:'I read English books in the library.'});
    write(teacher,'assignments',{...cut,dueAt:day(-1)});
    write(admin,'topics',{name:'Chủ đề cũ',level:'B1'});
    const topic=c.snapshot(admin).topics.find(r=>r.name==='Chủ đề cũ');
    write(teacher,'vocabSets',{title:'Bộ thuộc chủ đề cũ',topicId:topic.id,level:'B1'});
    write(admin,'topics',{id:topic.id,name:topic.name,level:topic.level,status:'archived',expectedRevision:topic.revision||0});
    await store.saveAccount(admin,{id:an.id,status:'disabled'});
    store.close();

    const env={...process.env,VIDEO_DATA_DIR:dir,PORT:'0',HOST:'127.0.0.1'};
    server=spawn(process.execPath,['server.js'],{env,stdio:['ignore','pipe','inherit']});
    const [line]=await once(server.stdout,'data');
    const url=line.toString().trim().split(' ').at(-1);
    browser=await chromium.launch({executablePath:process.env.LF_BROWSER||undefined});
    const t=await (await browser.newContext()).newPage();
    t.setDefaultTimeout(8000);
    const errors=[];
    t.on('pageerror',e=>errors.push(e.message));
    await t.goto(url+'/?login=1');
    await t.locator('#editor [name=email]').fill('teacher@example.test');
    await t.locator('#editor [name=password]').fill(password);
    await t.locator('#editor [type=submit]').click();
    await t.waitForURL('**/teacher-dashboard.html');
    const data=async()=>(await t.request.get(url+'/api/coursework')).json();
    const save=async()=>{
      await t.locator('#editor [type=submit]').click();
      await t.locator('#editor [type=submit]').waitFor({state:'hidden'});
    };
    const editAssignment=async title=>{
      await t.goto(url+'/pages/teacher-assignment.html');
      await t.locator('#assignments section').filter({hasText:title}).locator('[data-edit]').click();
      await t.locator('#editor [name=dueAt]').waitFor();
    };

    await check('sửa thẻ không làm thẻ rời bộ đã lưu trữ',async()=>{
      await t.goto(url+'/pages/teacher-vocab-manage.html?tab=flashcards');
      await t.locator('tr').filter({hasText:'campus'}).locator('[data-edit]').click();
      await t.locator('#editor [name=meaning]').fill('khuôn viên trường');
      await save();
      const card=(await data()).flashcards.find(r=>r.word==='campus');
      assert.equal(card.meaning,'khuôn viên trường');
      assert.equal(card.setId,old.id);
    });
    await check('gia hạn bài giao vẫn giữ bộ từ đã lưu trữ',async()=>{
      await editAssignment('Bài có bộ từ');
      assert.equal(await t.locator('#editor [name=resourceId]').inputValue(),String(old.id));
      await t.locator('#editor [name=dueAt]').fill('2030-12-20T18:00');
      await save();
      const row=(await data()).assignments.find(r=>r.title==='Bài có bộ từ');
      assert.equal(row.resourceId,old.id);
      assert.equal(row.dueAt,'2030-12-20T18:00:00+07:00');
    });
    await check('gia hạn được bài có sinh viên đã nộp rồi bị khóa',async()=>{
      await editAssignment('Bài có người bị khóa');
      await t.locator('#editor [name=dueAt]').fill('2030-12-20T18:00');
      await save();
      const row=(await data()).assignments.find(r=>r.title==='Bài có người bị khóa');
      assert.deepEqual([...row.studentIds].sort(),[an.id,binh.id].sort());
      assert.equal(row.dueAt,'2030-12-20T18:00:00+07:00');
    });
    await check('danh sách chấm bài không để trống tên người bị khóa',async()=>{
      await t.goto(url+'/pages/teacher-grading.html');
      assert.equal(await t.locator('[data-submission] strong').first().innerText(),'Tài khoản đã khóa #'+an.id);
    });
    await check('sửa video không đổi chủ đề đã lưu trữ',async()=>{
      await t.goto(url+'/pages/teacher-content-build.html?tab=videoLessons');
      await t.locator('#create-video').waitFor();
      const stored=()=>t.evaluate(()=>JSON.parse(localStorage.getItem('linguaflow.db.v1')).videoLessons.find(v=>v.title==='Video thử').topicId);
      await t.evaluate(async({topicId,ownerId})=>{
        const {api}=await import('/js/api.js');
        const {id,...video}=api.snapshot().videoLessons[0];
        await api.save('videoLessons',{...video,title:'Video thử',topicId,ownerId});
      },{topicId:topic.id,ownerId:teacher.id});
      assert.equal(await stored(),topic.id);
      await t.reload();
      await t.locator('tr').filter({hasText:'Video thử'}).locator('[data-edit-video]').click();
      assert.equal(await t.locator('#editor [name=topicId]').inputValue(),String(topic.id));
      await save();
      assert.equal(await stored(),topic.id);
    });
    await check('sửa bộ từ không đổi chủ đề đã lưu trữ',async()=>{
      await t.goto(url+'/pages/teacher-vocab-manage.html?tab=vocabSets');
      await t.locator('tr').filter({hasText:'Bộ thuộc chủ đề cũ'}).locator('[data-edit]').click();
      await t.locator('#editor [name=title]').fill('Bộ đã đổi tên');
      await save();
      const set=(await data()).vocabSets.find(r=>r.title==='Bộ đã đổi tên');
      assert.equal(set.topicId,topic.id);
    });
    await check('sinh viên nộp đúng hạn không bị gắn nhãn nộp muộn khi hạn bị rút',async()=>{
      const s=await (await browser.newContext()).newPage();
      s.setDefaultTimeout(8000);
      s.on('pageerror',e=>errors.push(e.message));
      await s.goto(url+'/?login=1');
      await s.locator('#editor [name=email]').fill('binh@example.test');
      await s.locator('#editor [name=password]').fill(password);
      await s.locator('#editor [type=submit]').click();
      await s.waitForURL('**/student-dashboard.html');
      const task=s.locator('a.task').filter({hasText:'Bài bị rút hạn'}).first();
      assert.doesNotMatch(await task.innerText(),/Nộp muộn/);
    });
    await check('không tràn ngang ở 390 và 1440 px, không lỗi JavaScript',async()=>{
      for(const width of [390,1440]){
        await t.setViewportSize({width,height:900});
        await editAssignment('Bài có người bị khóa');
        assert.ok(await t.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width);
        if(process.env.LF_SHOT)await t.screenshot({path:process.env.LF_SHOT+width+'.png'});
      }
      assert.deepEqual(errors,[]);
    });
    if(failed.length)throw Error(failed.length+' kiểm tra thất bại');
  } finally {
    if(browser) await browser.close();
    if(server && server.exitCode===null) { const stopped=once(server,'exit'); server.kill(); await stopped; }
    rmSync(dir,{recursive:true,force:true});
  }
})().catch(e=>{console.error(e.message);process.exitCode=1;});
