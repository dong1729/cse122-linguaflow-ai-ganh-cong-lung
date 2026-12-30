const fs=require("node:fs"),{spawn,execFileSync}=require("node:child_process"),{once}=require('node:events'),{chromium}=require("playwright"),{join}=require("node:path");
const path=__dirname, args=process.argv.slice(2), tag=args[0]||'after', node=args.includes("node");
const prefix=args.includes("prefix")?"/lingflow":"";
if(!/^[\w-]+$/.test(tag)||!/^[\w-]+$/.test(args[1]||""))throw Error("Provide an output tag and test name");
const folder=fs.mkdtempSync(join(require("node:os").tmpdir(),"lf-u03-")),outfile=process.cwd()+"/output/update-03/"+tag;
fs.mkdirSync(outfile,{recursive:true});
let server,b;
(async()=>{
let base,admin,invite,teachers=[];
const start=process.cwd();
if(node){
 if(args.includes("release")){
  execFileSync(process.execPath,["scripts/build-server.mjs",folder+'/dist'],{stdio:'pipe'});
  process.chdir(folder+'/dist');
 }
 const testEnv={...process.env,LF_TEST_MAIL:"1",LF_APPROVAL_REQUIRED:args.includes("approval")?"1":"0",VIDEO_DATA_DIR:folder+"/data",PORT:'0',HOST:'127.0.0.1',LF_HOSTED:'',LF_USE_CODEX_KEY:'',FREELLMAPI_API_KEY:'',LF_AI_MODEL:'',LF_AI_KEY:'',LF_AI_BASE_URL:'',LF_SIGNUP_CODE:''};
 if(args.includes("host")||args.includes("staff")){
  const random=()=>require("node:crypto").randomBytes(16).toString("hex");
  admin={email:"lf-admin@example.test",password:random()};
  invite=testEnv.LF_SIGNUP_CODE=random();
  execFileSync(process.execPath,["scripts/create-admin.mjs"],{env:{...testEnv,LF_ADMIN_EMAIL:admin.email,LF_ADMIN_PASSWORD:admin.password,LF_ROLE:'admin'},stdio:'pipe'});
 }
 if(args.includes("voice")||args.includes("staff")){
  for(let i=1;i<=2;i++){
    const t={email:"teacher"+i+"@example.test",password:require("node:crypto").randomBytes(14).toString("hex")};
    teachers.push(t);
    execFileSync(process.execPath,["scripts/create-admin.mjs"],{env:{...testEnv,LF_ADMIN_EMAIL:t.email,LF_ADMIN_PASSWORD:t.password,LF_ROLE:"teacher"},stdio:"pipe"});
  }
 }
 server=spawn(process.execPath,['server.js'],{env:testEnv,stdio:['ignore','pipe','inherit']});
 base=(await once(server.stdout,'data'))[0].toString().trim().split(' ').at(-1)+prefix;
}else{
 const www=folder+'/demo';fs.mkdirSync(www);execFileSync(process.execPath,['scripts/build-demo.mjs',www+(prefix||'/root')]);
 server=require("node:http").createServer((req,res)=>{
 let file=join(www+(prefix?'':'/root'),decodeURI(req.url.split('?')[0].replace(/\/$/,'/index.html')));
 if(!file.startsWith(join(www,"/"))||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.statusCode=404;file=www+(prefix||"/root")+'/404.html'}
 res.setHeader("Content-type",({css:"text/css",js:"application/javascript",svg:"image/svg+xml",html:"text/html",json:"application/json",wav:"audio/wav",webp:"image/webp",mp4:"video/mp4"})[file.split('.').pop()]||"application/octet-stream");
 fs.createReadStream(file).pipe(res);
 });server.listen(0,'127.0.0.1');await once(server,"listening");base="http://127.0.0.1:"+server.address().port+prefix;
}
b=await chromium.launch({executablePath:process.env.LF_BROWSER,args:args.includes("gl")?["--enable-unsafe-swiftshader","--use-angle=swiftshader"]:args.includes("voice")?["--use-fake-device-for-media-stream","--use-fake-ui-for-media-stream"]:[]});
const ctx=await b.newContext({reducedMotion:'reduce',viewport:{width:390,height:844},locale:'vi-VN',timezoneId:'Asia/Ho_Chi_Minh'});
const p=await ctx.newPage(), errors=[];p.setDefaultTimeout(8500);p.setDefaultNavigationTimeout(22000);
p.on("pageerror",e=>{errors.push(e.message);console.log("JS",e.message.slice(0,150))});
await ctx.route('**/*',r=>r.request().url().startsWith('http')&&!r.request().url().startsWith(new URL(base).origin)?r.abort():r.continue());
const q=s=>p.locator(s).first(),click=s=>q(s).click(),sleep=n=>p.waitForTimeout(n),size=width=>p.setViewportSize({width,height:width>1024?955:844}),visit=async (page='')=>{await p.goto(base+'/'+(page?(page.startsWith('!')?page.slice(1):'pages/'+page.replace(/^([\w-]+)/,'$1.html')):''),{waitUntil:'domcontentloaded'});await sleep(380)},snap=async n=>{await p.screenshot({path:outfile+'/'+n+'.jpg',type:'jpeg',quality:75})},role=async id=>p.evaluate(id=>sessionStorage.setItem("linguaflow.session",JSON.stringify({id})),id);
await require(path+'/'+args[1]+'.cjs')({p,b,ctx,base,admin,teachers,invite,size,visit,snap,q,click,sleep,role,errors,fs,outfile,args});
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{await b?.close();if(server&&node&&server.exitCode===null){
  const closed=once(server,"exit");server.kill();await closed;
 }else if(!node&&server)await new Promise(resolve=>server.close(resolve));
 fs.rmSync(folder,{recursive:true,force:true})})
