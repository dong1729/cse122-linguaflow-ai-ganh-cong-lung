// node tests/browser/update03/h.cjs arrival arrival node staff
const assert=require("node:assert/strict");
module.exports=async({b,base,p,ctx,admin,teachers,invite,visit,q,click,size,snap,errors})=>{
  const endpoint=base+"/api/admin/announcement",auth=base+"/api/auth/login";
  const login=async data=>assert.ok((await ctx.request.post(auth,{data})).ok());
  assert.equal((await ctx.request.post(auth,{data:{email:"admin",password:"admin"}})).status(),401);
  assert.equal((await ctx.request.get(endpoint)).status(),401);
  await login(teachers[0]);
  assert.equal((await ctx.request.get(endpoint)).status(),403);
  const signup=await ctx.request.post(base+"/api/auth/register",{data:{name:"Mai Anh",level:"B1",email:"mai@example.test",password:require("crypto").randomUUID(),invite}});
  assert.ok(signup.ok());
  assert.equal((await ctx.request.post(endpoint,{data:{enabled:true}})).status(),403);
  for(const width of [320,390,768,1440]){
    await size(width);await visit("student-personal-learning#/grammar");
    await q(".gram-head").waitFor();
    const sizes=await p.locator(".gram-head").evaluateAll(rows=>rows.map(r=>[r.offsetHeight,r.querySelector("svg.chev").getBoundingClientRect().width,r.querySelector(".grow").offsetWidth]));
    assert.equal(sizes.length,6);
    assert.ok(sizes.every(([h,w,space])=>h<180&&w===20&&space>=132),JSON.stringify(sizes));
    await click(".gram-point:nth-child(2) .gram-head");
    assert.ok(await q(".gram-point:nth-child(2) .gram-body").isVisible());
    if(width===390||width===1440)await snap("grammar-"+width);
    await click(".gram-intro a");
    await q(".gc-unit").waitFor();
    assert.equal(await p.locator(".gc-unit").count(),18);
    await q("#gc-query").fill("hien tai");await q(".gc-unit").waitFor();
    await q("#gc-filter").selectOption("done");await click("#gc-clear");
    const expected=await q(".gc-unit strong").innerText();
    await click(".gc-unit");await q(".gc article h2").waitFor();
    assert.equal(await q(".gc article h2").innerText(),expected);
    await click("[data-do=tab][data-i='2']");await q("#gc-practice").waitFor();
    await visit("student-personal-learning#/dictionary");
    await q("#dict-topic").selectOption("shared");
    await q("#dictSearch").fill("library");await q("#dictSearch").press("Enter");
    await p.locator("#dict-result").filter({hasText:"thư viện"}).waitFor();
    if(width===390||width===1440)await snap("dictionary-"+width);
    await click(".lex-directions button");await q("#dict-input").fill("thư viện");await q("#dict-input").press("Enter");
    await q('#dict-result [data-term="library"]').waitFor();
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    console.log("PASS grammar and dictionary",width);
  }
  const guest=await b.newContext({viewport:{width:390,height:844},reducedMotion:"reduce"});
  await guest.route("**/*",r=>r.request().url().startsWith(base+"/")?r.continue():r.abort());
  await login(admin);await visit("admin-config");await click("#notice-panel summary");
  await q('#notice-panel [name=title]').fill("Lịch học mới");
  const body='Ngày mai\n<b>Phòng 301</b>';
  await q('#notice-panel textarea').fill(body);
  await click("#notice-panel [data-preview]");
  assert.equal(await q("#notice-copy").textContent(),body);
  assert.equal(await p.locator("#notice-copy b").count(),0);
  await p.keyboard.press("Escape");
  assert.deepEqual(await (await guest.request.get(base+"/api/announcement")).json(),{enabled:false});
  async function save(on){
    await q("#notice-panel input[type=checkbox]").setChecked(on);
    const saved=p.waitForResponse(r=>r.url()===endpoint&&r.request().method()==="POST");
    await click("#notice-panel [type=submit]");assert.equal((await saved).status(),200);
  }
  await save(true);
  const v=await guest.newPage();v.setDefaultTimeout(8000);await v.goto(base+"/");
  assert.equal(await v.locator("#notice-copy").innerText(),body);
  await v.locator(".lf-notice button").click();await v.reload();
  assert.equal(await v.locator(".lf-notice").count(),0);
  const newer=await guest.newPage();await newer.goto(base+"/pages/visitor-preview.html");
  await newer.locator(".lf-notice").waitFor();
  await save(false);
  assert.deepEqual(await (await guest.request.get(base+"/api/announcement")).json(),{enabled:false});
  const last=await guest.newPage();await last.goto(base+"/");assert.equal(await last.locator(".lf-notice").count(),0);
  assert.ok(!(await last.content()).includes("Phòng 301"));
  await guest.close();assert.deepEqual(errors,[]);console.log("PASS access, preview, announcement, dismissal, new guest, disabled");
};
