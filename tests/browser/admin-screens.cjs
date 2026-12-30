// Chạy với Playwright. LF_BROWSER trỏ tới Chrome hoặc Chromium trên máy nếu cần.
// Bộ lọc, phân trang, nút xác nhận và bảng trên điện thoại ở màn quản trị, dùng bản tĩnh với dữ liệu mẫu.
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
  for(const width of [360,390,768,1440]){
    const errors=[];
    // Mỗi tình huống có trình duyệt riêng, thêm 12 sinh viên mẫu để danh sách có hai trang.
    const open=async url=>{
      const context=await browser.newContext({viewport:{width,height:900},timezoneId:'Asia/Ho_Chi_Minh'});
      const p=await context.newPage();
      p.setDefaultTimeout(8000);
      p.on('pageerror',e=>errors.push(e.message));
      p.on('dialog',d=>d.accept());
      await p.goto(base+'admin-dashboard.html');
      await p.waitForFunction(()=>localStorage.getItem('linguaflow.db.v1'));
      await p.evaluate(()=>{
        const db=JSON.parse(localStorage.getItem('linguaflow.db.v1'));
        const admin=db.users.find(u=>u.role==='admin'&&u.status==='active');
        for(let i=1;i<=12;i++)db.users.push({id:9000+i,name:'Thử lọc '+String(i).padStart(2,'0'),email:`loc${i}@example.test`,role:'student',level:'B1',status:'active'});
        localStorage.setItem('linguaflow.db.v1',JSON.stringify(db));
        sessionStorage.setItem('linguaflow.session',JSON.stringify({id:admin.id}));
      });
      await p.goto(base+url);
      await p.locator('#search').waitFor();
      return p;
    };
    const save=async(p,text)=>{
      await p.locator('#modal [type=submit]').click();
      await p.locator('#toast').filter({hasText:text}).waitFor();
      await p.waitForFunction(()=>!document.querySelector('#modal').open&&document.querySelector('#search'));
    };
    const check=async(name,run)=>{
      try{await run();console.log(`PASS ${width} ${name}`)}
      catch(e){failed.push(name);console.log(`FAIL ${width} ${name} · ${e.message.split('\n')[0]}`)}
    };
    const values=(p,ids)=>p.evaluate(ids=>ids.map(s=>document.querySelector(s).value),ids);
    const overflow=async p=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'trang tràn ngang');
    const userFilters=['#search','#role-filter','#user-sort'];

    await check('khóa rồi mở lại tài khoản giữ bộ lọc và trang',async()=>{
      const p=await open('admin-user-management.html');
      await p.fill('#search','thu loc');
      await p.selectOption('#role-filter','student');
      await p.selectOption('#user-sort','id');
      await p.locator('#user-next').click();
      for(const next of ['disabled','active']){
        const row=p.locator('#users-table tbody tr').filter({hasText:'loc1@example.test'});
        await row.locator(`[data-next=${next}]`).click();
        await save(p,'Đã cập nhật tài khoản.');
        assert.deepEqual(await values(p,userFilters),['thu loc','student','id']);
        assert.match(await p.locator('#users-pager').textContent(),/2\/2 · 12 tài khoản/);
        await row.getByText(next==='disabled'?'Vô hiệu hóa':'Hoạt động',{exact:true}).waitFor();
      }
      await overflow(p);
    });

    await check('khóa khi đang lọc Hoạt động thì tài khoản rời danh sách',async()=>{
      const p=await open('admin-user-management.html');
      await p.fill('#search','loc12@');
      await p.selectOption('#status-filter','active');
      await p.locator('#users-table [data-next=disabled]').click();
      await save(p,'Đã cập nhật tài khoản.');
      assert.deepEqual(await values(p,['#search','#status-filter']),['loc12@','active']);
      assert.match(await p.locator('#users-pager').textContent(),/ 0 tài khoản/);
    });

    await check('sửa người dùng giữ bộ lọc, thêm mới thì hiện toàn bộ',async()=>{
      const p=await open('admin-user-management.html');
      await p.fill('#search','loc3@');
      await p.locator('#users-table [data-edit]').click();
      await p.fill('#modal [name=name]','Tên đã sửa');
      await save(p,'Đã lưu người dùng.');
      assert.deepEqual(await values(p,['#search']),['loc3@']);
      await p.locator('#users-table').getByText('Tên đã sửa').waitFor();
      await p.locator('#create').click();
      await p.fill('#modal [name=name]','An Mới Tạo');
      await p.fill('#modal [name=email]','moi@example.test');
      await save(p,'Đã lưu người dùng.');
      await p.waitForFunction(()=>document.querySelector('#search').value==='');
    });

    await check('sửa chủ đề giữ bộ lọc và còn sau khi tải lại',async()=>{
      const p=await open('admin-config.html?tab=topics');
      const name=(await p.locator('#config-table tbody tr').first().locator('td').nth(1).evaluate(td=>td.firstChild.textContent)).trim();
      await p.fill('#search',name);
      await p.selectOption('#status-filter','active');
      await p.locator('#config-table [data-edit]').first().click();
      await p.fill('#modal [name=description]','Mô tả thử');
      await save(p,'Đã lưu danh mục.');
      assert.deepEqual(await values(p,['#search','#status-filter']),[name,'active']);
      await overflow(p);
      await p.reload();
      await p.locator('#config-table [data-edit]').first().waitFor();
      assert.deepEqual(await values(p,['#search']),['']);
      await p.fill('#search','mo ta thu');
      assert.equal(await p.locator('#config-table tbody tr').count(),1);
    });

    await check('chuyển trang giữ tiêu điểm bàn phím',async()=>{
      const p=await open('admin-user-management.html');
      await p.fill('#search','thu loc');
      await p.focus('#user-next');
      await p.keyboard.press('Enter');
      assert.match(await p.locator('#users-pager').textContent(),/2\/2/);
      assert.equal(await p.evaluate(()=>document.activeElement.id),'user-prev');
    });

    await check('nút xác nhận ghi đúng thao tác',async()=>{
      const p=await open('admin-user-management.html');
      await p.fill('#search','loc5@');
      await p.locator('#users-table [data-next=disabled]').click();
      assert.equal(await p.locator('#modal [type=submit]').textContent(),'Vô hiệu hóa');
      await p.locator('#modal .modal-actions [data-close]').click();
      await p.locator('#users-table [data-archive]').click();
      assert.equal(await p.locator('#modal [type=submit]').textContent(),'Lưu trữ');
      await p.goto(base+'admin-config.html?tab=topics');
      await p.locator('#config-table [data-store]').first().click();
      assert.equal(await p.locator('#modal [type=submit]').textContent(),'Lưu trữ');
    });

    await check('lịch sử ghi tên và nằm trong tầm nhìn',async()=>{
      const p=await open('admin-user-management.html');
      await p.fill('#search','thu loc');
      await p.locator('[data-user-log]').first().click();
      const title=p.locator('#user-audit-name');
      assert.match(await title.textContent(),/^Lịch sử · Thử lọc/);
      await p.waitForFunction(()=>{const r=document.querySelector('#user-audit-name').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight});
    });

    await check('nút thao tác không nằm ngoài bảng',async()=>{
      for(const [url,table] of [['admin-user-management.html','#users-table'],['admin-config.html','#config-table'],['admin-config.html?tab=topics','#config-table']]){
        const p=await open(url);
        assert.ok(await p.evaluate(s=>{const box=document.querySelector(s);return box.scrollWidth<=box.clientWidth+1},table),url);
        await overflow(p);
      }
    });

    await check('không có lỗi JavaScript',async()=>assert.deepEqual(errors,[]));
  }
  await browser.close();
  server.close();
  if(failed.length){console.log(failed.length+' tình huống lỗi');process.exitCode=1}
})();
