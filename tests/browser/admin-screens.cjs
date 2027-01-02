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

    await check('hộp thoại có tên, báo đang xử lý và trả tiêu điểm về dòng vừa sửa',async()=>{
      const p=await open('admin-user-management.html');
      await p.fill('#search','loc7@');
      const editButton=p.locator('#users-table [data-edit]');
      const id=await editButton.getAttribute('data-edit');
      await editButton.click();
      assert.equal(await p.locator('#modal').getAttribute('aria-label'),'Chỉnh sửa người dùng');
      await p.evaluate(()=>{const b=document.querySelector('#modal [type=submit]');window.labels=[];new MutationObserver(()=>window.labels.push(b.textContent)).observe(b,{childList:true})});
      await save(p,'Đã lưu người dùng.');
      assert.ok((await p.evaluate(()=>window.labels)).includes('Đang xử lý…'));
      assert.equal(await p.evaluate(()=>document.activeElement.dataset.edit),id);
      await p.goto(base+'admin-config.html?tab=topics');
      const topic=p.locator('#config-table [data-edit]').nth(1),topicId=await topic.getAttribute('data-edit');
      await topic.click();
      await save(p,'Đã lưu danh mục.');
      assert.equal(await p.evaluate(()=>document.activeElement.dataset.edit),topicId);
    });

    await check('tài khoản vừa tạo đứng đầu danh sách',async()=>{
      const p=await open('admin-user-management.html');
      await p.selectOption('#role-filter','teacher');
      await p.locator('#create').click();
      await p.fill('#modal [name=name]','Zzz Vừa Tạo');
      await p.fill('#modal [name=email]','vuatao@example.test');
      await save(p,'Đã lưu người dùng.');
      assert.match(await p.locator('#users-table tbody tr').first().textContent(),/Zzz Vừa Tạo/);
      assert.deepEqual(await values(p,['#role-filter','#user-sort']),['','id']);
    });

    await check('Tổng quan dẫn tới đúng nhóm người dùng',async()=>{
      const p=await open('admin-user-management.html');
      await p.goto(base+'admin-dashboard.html');
      const link=p.locator('a[href="admin-user-management.html?role=student"]');
      const total=await link.locator('strong').textContent();
      await link.click();
      await p.locator('#users-pager').waitFor();
      assert.equal(await p.locator('#role-filter').inputValue(),'student');
      assert.equal(await p.locator('#users-count').textContent(),total+' tài khoản phù hợp');
      await p.goto(base+'admin-user-management.html?role=sai');
      await p.locator('#users-pager').waitFor();
      assert.equal(await p.locator('#role-filter').inputValue(),'');
    });

    await check('chi tiết số liệu ghi tên học viên và bảng Tổng quan không cuộn ngang',async()=>{
      const p=await open('admin-user-management.html');
      await p.goto(base+'admin-dashboard.html');
      const button=p.locator('[data-count="1"]');
      await button.click();
      assert.equal(await button.getAttribute('aria-pressed'),'true');
      const row=await p.locator('#metric-details p').first().textContent();
      assert.equal(row.split(' · ').length,4);
      assert.ok(!row.includes('Không rõ học viên')&&!row.includes('undefined'));
      assert.ok(await p.evaluate(()=>[...document.querySelectorAll('.dashboard-grid .table-wrap')].every(e=>e.scrollWidth<=e.clientWidth+1)),'bảng cuộn ngang');
      await overflow(p);
    });

    await check('màn Cấu hình đếm mục, đánh dấu tab và hộp Nơi sử dụng có một nút',async()=>{
      const p=await open('admin-config.html?tab=topics');
      assert.equal(await p.locator('.tabs [aria-current=page]').textContent(),'Chủ đề');
      const all=await p.locator('#config-table tbody tr').count();
      assert.equal(await p.locator('#config-count').textContent(),`${all}/${all} mục`);
      await p.fill('#search','zzz không có');
      assert.equal(await p.locator('#config-count').textContent(),`0/${all} mục`);
      await p.fill('#search','');
      await p.locator('#config-table [data-refs]').first().click();
      assert.deepEqual(await p.locator('#modal .modal-actions button').allTextContents(),['Đóng']);
    });

    await check('lưu lỗi đưa tiêu điểm về đúng ô và giữ nội dung đang nhập',async()=>{
      const p=await open('admin-user-management.html');
      const focused=()=>p.evaluate(()=>document.activeElement.name);
      const fails=async(text,name)=>{
        await p.locator('#modal [type=submit]').click();
        await p.locator('#modal .form-error').filter({hasText:text}).waitFor();
        assert.equal(await focused(),name);
      };
      await p.locator('#create').click();
      await p.fill('#modal [name=name]','Người Trùng');
      await p.fill('#modal [name=email]','LOC1@example.test');
      await fails('Email này đã tồn tại.','email');
      await p.fill('#modal [name=email]','a@b');
      await fails('Email cần có tên miền','email');
      assert.equal(await p.locator('#modal [name=name]').inputValue(),'Người Trùng');
      await p.goto(base+'admin-config.html?tab=topics');
      const name=(await p.locator('#config-table tbody tr').first().locator('td').nth(1).evaluate(td=>td.firstChild.textContent)).trim();
      await p.locator('#create').click();
      await p.fill('#modal [name=name]',name);
      await fails('Danh mục đã tồn tại.','name');
    });

    await check('Tổng quan giữ mục đang xem khi đổi kỳ và đếm đúng flashcard',async()=>{
      const p=await open('admin-user-management.html');
      await p.goto(base+'admin-dashboard.html');
      await p.locator('[data-count="0"]').click();
      await p.selectOption('#metric-period','30');
      assert.equal(await p.locator('[data-count="0"]').getAttribute('aria-pressed'),'true');
      assert.equal(await p.locator('#metric-details h3').textContent(),'Lượt quiz');
      const cells=await p.locator('.dashboard-grid tbody tr').filter({hasText:'Flashcard'}).locator('td').allTextContents();
      assert.ok(Number(cells[1])>0);
      assert.equal(cells[2],cells[1]);
    });

    await check('chi tiết số liệu dừng ở 20 mục mới nhất',async()=>{
      const p=await open('admin-user-management.html');
      await p.evaluate(()=>{
        const db=JSON.parse(localStorage.getItem('linguaflow.db.v1')),row=db.quizResults[0];
        db.quizResults=Array.from({length:25},(_,i)=>({...row,id:8000+i,completedAt:new Date(Date.now()-(25-i)*60000).toISOString()}));
        localStorage.setItem('linguaflow.db.v1',JSON.stringify(db));
      });
      await p.goto(base+'admin-dashboard.html');
      await p.locator('[data-count="0"]').click();
      const lines=await p.locator('#metric-details p').allTextContents();
      assert.equal(lines.length,21);
      assert.match(lines[0],/^#8024 /);
      assert.equal(lines[20],'Hiện 20 mục mới nhất trong 25 mục.');
    });

    await check('Tổng quan dẫn tới tài khoản đang khóa',async()=>{
      const p=await open('admin-user-management.html');
      await p.fill('#search','loc7@');
      await p.locator('#users-table [data-next=disabled]').click();
      await save(p,'Đã cập nhật tài khoản.');
      await p.goto(base+'admin-dashboard.html');
      const link=p.locator('a[href="admin-user-management.html?status=disabled"]');
      assert.equal(await link.locator('strong').textContent(),'1');
      await link.click();
      await p.locator('#users-pager').waitFor();
      assert.equal(await p.locator('#status-filter').inputValue(),'disabled');
      assert.equal(await p.locator('#users-table tbody tr').count(),1);
      await p.goto(base+'admin-user-management.html?status=sai');
      await p.locator('#users-pager').waitFor();
      assert.equal(await p.locator('#status-filter').inputValue(),'');
    });

    await check('phân trang có tên và dòng của mình ghi rõ lý do',async()=>{
      const p=await open('admin-user-management.html');
      await p.getByRole('button',{name:'Trang sau'}).click();
      await p.getByRole('button',{name:'Trang trước'}).click();
      await p.selectOption('#role-filter','admin');
      assert.match(await p.locator('[data-self]').textContent(),/không thể tự khóa/);
      assert.equal(await p.locator('tr:has([data-self]) [data-next]').isDisabled(),true);
      await overflow(p);
    });

    await check('không có lỗi JavaScript',async()=>assert.deepEqual(errors,[]));
  }
  await browser.close();
  server.close();
  if(failed.length){console.log(failed.length+' tình huống lỗi');process.exitCode=1}
})();
