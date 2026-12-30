// Chạy với Playwright. LF_BROWSER trỏ tới Chrome hoặc Chromium trên máy nếu cần.
// Nạp dữ liệu mẫu đã thêm chuỗi rất dài và mã HTML vào mọi ô người dùng nhập được,
// rồi mở từng màn của ba vai trò: không màn nào được tràn ngang hoặc chạy mã HTML đó.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {createServer}=require('node:http');
const {readFile}=require('node:fs/promises');
const {readFileSync,readdirSync}=require('node:fs');
const {join,extname,resolve}=require('node:path');
const root=resolve(process.env.LF_ROOT||join(__dirname,'../..'));
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
const typed=new Set(['title','name','description','text','feedback','meaning_vi','example_vi','question','explain_correct','comment','criterion','options','synonyms','script_text','transcript']);
const extra=' <img src=xq onerror="window.injected=1"> '+'https'+'duongdanratdai'.repeat(7);

const db=JSON.parse(readFileSync(join(root,'assets/data/db.json'),'utf8'));
const users={};
for(const user of db.users)users[user.role]??=user.id;
function lengthen(value,key){
  if(typeof value==='string')return typed.has(key)?value+extra:value;
  if(Array.isArray(value))return value.map(item=>lengthen(item,key));
  if(value&&typeof value==='object')for(const name in value)value[name]=lengthen(value[name],name);
  return value;
}
lengthen(db,'');

(async()=>{
  const server=createServer(async(req,res)=>{
    try{
      const path=decodeURIComponent(new URL(req.url,'http://x').pathname);
      if(path==='/js/runtime.js'){res.setHeader('Content-Type','text/javascript');return res.end('export const server=false;')}
      const file=resolve(join(root,path));
      if(!file.startsWith(root))throw Error();
      res.setHeader('Content-Type',mime[extname(file)]||'application/octet-stream');
      res.end(path==='/assets/data/db.json'?JSON.stringify(db):await readFile(file));
    }catch{res.statusCode=404;res.end()}
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const base=`http://127.0.0.1:${server.address().port}/pages/`;
  const browser=await chromium.launch({executablePath:process.env.LF_BROWSER||undefined});
  const failed=[];
  for(const width of [360,1280])for(const file of readdirSync(join(root,'pages'))){
    const role=file.split('-')[0];
    if(!users[role]||file==='student-personal-learning.html')continue;
    const context=await browser.newContext({viewport:{width,height:900}});
    await context.addInitScript(id=>sessionStorage.setItem('linguaflow.session',JSON.stringify({id})),users[role]);
    const p=await context.newPage();
    try{
      await p.goto(base+file);
      await p.locator('#content').waitFor();
      await p.waitForTimeout(900);
      const seen=await p.evaluate(()=>({
        over:document.documentElement.scrollWidth-document.documentElement.clientWidth,
        injected:!!window.injected||!!document.querySelector('img[src="xq"]')
      }));
      assert.equal(seen.injected,false,'mã HTML trong dữ liệu đã chạy');
      assert.ok(seen.over<=2,`tràn ngang ${seen.over}px`);
      console.log(`PASS ${width} ${file}`);
    }catch(e){failed.push(file);console.log(`FAIL ${width} ${file} · ${e.message.split('\n')[0]}`)}
    finally{await context.close()}
  }
  await browser.close();server.close();
  if(failed.length){console.error(`${failed.length} màn chưa đạt`);process.exitCode=1}
})();
