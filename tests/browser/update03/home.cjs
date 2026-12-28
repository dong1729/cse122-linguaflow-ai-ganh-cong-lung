const assert=require("node:assert/strict");
module.exports=async({base,visit,snap,p,q,click,sleep,errors,args})=>{
 p.on("console",m=>{if(m.type()==="error")console.log(m.text().slice(0,600))});p.on("response",r=>{if(r.status()>=400)console.log(r.status(),r.url())});
 await p.emulateMedia({reducedMotion:"no-preference"});
 let release;
 const gate=new Promise(resolve=>{release=resolve});
 await p.route("**/js/main.js",async r=>{await gate;await r.continue()});
 await p.goto(base+"/",{waitUntil:"commit"});
 try{
    await q(".lf-welcome-load").waitFor();
    await p.evaluate(()=>document.fonts.ready);
    await snap("loading");
 }finally{release()}
 await q(".lf-welcome-load").waitFor({state:"detached"});
 await p.unroute("**/js/main.js");
 await p.emulateMedia({reducedMotion:"reduce"});
 await visit();
 assert.equal(await q(".lf-welcome-load").count(),0);
 assert.equal(await p.getByText("Bạn muốn luyện gì hôm nay",{exact:true}).count(),0);
 await snap("start"); console.log((await p.locator("body").innerText()).slice(0,300));
 await q(".lf-panorama").waitFor();
 for(const [width,height] of [[1440,850],[390,844],[320,670],[768,1024],[1105,768],[1121,700],[1280,800],[1860,965]]){
   await p.setViewportSize({width,height});
   await sleep(140);
   console.log(width,await p.evaluate(()=>[document.documentElement.scrollWidth,document.querySelector('#intro').offsetHeight,document.querySelector(".lf-navigation").scrollWidth,document.querySelector(".lf-navigation").clientWidth]));
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await snap("home"+width);
 }
 for(let i=1;i<=3;i++){await click(`[data-slide="${i}"]`);await sleep(280);await snap("slide"+i)}
 await click("#theme");await snap('dark');
 await click("#theme");await click("[data-slide='0']");
 await click("a[href='#path']");await sleep(600);await snap("path");
 if(args.includes("more"))await require("./welcome-more.cjs")({p,snap,q,click,visit,sleep});
 assert.deepEqual(errors,[]);
};
