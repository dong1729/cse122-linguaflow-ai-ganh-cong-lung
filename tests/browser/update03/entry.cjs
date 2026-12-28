const assert=require("node:assert/strict");
const {randomUUID}=require("node:crypto");
module.exports=async({ctx,p,base,b,visit,click,snap,q,args,sleep,size,errors,admin,teachers,outfile})=>{
  const server=args.includes("node");
  const check=async(page=p)=>{
    assert.equal(await page.locator("#problem").innerText(),"");
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  };
  await visit("trial");
  await q(".trial-tile").waitFor();await check();await snap("trial");
  await click('[href="?skill=dictionary"]');await click("[data-word]");await click("#save");await p.getByText("Đã lưu",{exact:true}).last().waitFor();
  const message="Hi Maya, can we meet in the upstairs study room at four instead?";
  await visit("trial?skill=planner");
  await q("#minutes").selectOption("45");await q("#accent").selectOption("GB");
  await click("#keep-prefs");await p.getByText("Đã lưu lựa chọn").waitFor();
  await click("#go");await q("#focus-meter").waitFor();await sleep(1200);await p.reload();
  await q("#focus-meter").waitFor();assert.notEqual(await q("#clock").innerText(),"5:00");await snap("timer");
  await visit("trial?skill=writing");await q("#draft").fill(message);
  await click("#save-writing");await p.getByText("Đã lưu bản nháp").waitFor();
  await p.reload();await q("#draft").waitFor();assert.equal(await q("#draft").inputValue(),message);await snap("draft");
  if(server){
    await visit("grammar-lab?trial=1&lesson=library");
    await click("#books");await click("#practice");await click('[data-answer="2"]');await click('[data-answer="1"]');await click("#next");
    await q("[data-answer]").waitFor();await check();
  }
  await visit("trial?skill=quiz");await click("#pick0");await click("#next");await q('[href="placement.html"]').waitFor();await check();
  await visit("trial?skill=quiz");await q('[href="placement.html"]').waitFor();assert.equal(await p.locator("#pick0").count(),0);
  await visit("trial?skill=reading");await q("#pick0").waitFor();
  await visit("");
  await snap("home");
  await click(".lf-test");
  await q("#start").waitFor();
  for(const width of [320,390,768,1105,1440]){
    await size(width);await check();await snap("intro"+width);
  }
  await size(390);
  await click("#start");await q(".option").waitFor();await snap("first");
  for(let i=0;i<22;i++){
    if(await q("#submit").count())break;
    await q(".question").waitFor();
    const title=await q(".question").innerText();
    if(i===1){
      await p.reload();await q(".question").waitFor();
      assert.equal(await q(".question").innerText(),title);
    }
    await check();
    if(i===4&&server){
      const response=await ctx.request.get(base+"/api/placement/audio");
      console.log("audio",response.status(),(await response.body()).length);
      if(args.includes("voice"))assert.equal(response.status(),200);
    }
    if(await q("#skip").count())await click("#skip");
    else {await click(".option");await click("#next")}
    await p.waitForFunction(t=>document.querySelector("#submit")||document.querySelector(".question")?.innerText!==t||document.querySelector("#problem")?.innerText,title,{timeout:5000});
    await check();
  }
  await click("#submit");await q("#apply").waitFor();await snap("result");
  await click("#apply");
  if(!server){
    for(let i=0;i<3;i++)await click("#advance");
    await q("#redo").waitFor();await snap("mock");
    assert.equal(await p.locator("input").count(),0);
    assert.deepEqual(errors,[]);console.log("Demo OK");return;
  }
  const email="test-form@example.test";
  for(const [k,v] of Object.entries({name:"Nguyễn Thử Nghiệm",email,phone:"0912345678"}))await q("[name="+k+"]").fill(v);
  await click("#send");await q("#mail").waitFor();await check();
  await click("#mail");await q("#confirm-link").waitFor();await click("#confirm-link");
  await p.getByText(/Chờ duyệt/).first().waitFor();await snap("pending");
  assert.equal((await ctx.request.post(base+"/api/auth/register",{data:{}})).status(),403);
  assert.equal((await ctx.request.get(base+"/js/domain/placement-bank.js")).status(),404);
  const staff=async u=>{
    const c=await b.newContext({viewport:{width:1280,height:920}});
    const response=await c.request.post(base+"/api/auth/login",{data:u});
    assert.ok(response.ok());
    const s=await c.newPage();s.setDefaultTimeout(4200);
    s.on("pageerror",e=>errors.push(e.message));
    await s.goto(base+"/pages/reviews.html");await s.waitForSelector("#rows");
    await check(s);return s;
  };

  const ops=await staff(admin);
  await ops.click("#class-practice summary");await ops.getByText(/Chưa có lớp/).waitFor();
  await ops.click("#class-practice summary");
  await ops.locator("[data-file]").click();
  await ops.selectOption("#assign select",{index:1});await ops.fill("#assign input","A1-02");
  await ops.click("#assign button");await ops.waitForSelector("#detail:has-text('2 thay đổi'), #detail:has-text('3 thay đổi')");
  await ops.waitForTimeout(450);await check(ops);
  const other=await staff(teachers[1]);
  assert.equal(await other.locator("[data-file]").count(),0);
  const teacher=await staff(teachers[0]);
  await teacher.click("[data-file]");await teacher.click("#preview");
  await teacher.screenshot({path:outfile+"/review.jpg",fullPage:true});
  await teacher.click("#decide");await teacher.locator("#detail").getByText(/Đã duyệt/).first().waitFor();
  await check(teacher);
  await click("#refresh");await q("#mail").waitFor();
  const link=await q("#mail").getAttribute("href");
  const client=await b.newContext({viewport:{width:320,height:760}});
  const device=await client.newPage();device.setDefaultTimeout(4800);
  await device.goto(new URL(link,p.url()).href);
  const password=randomUUID();
  await device.fill("input[name=password]",password);await device.click("#confirm-link");
  await device.getByText(/Đã kích hoạt/).first().waitFor();
  await check(device);
  await device.click("#flow a.primary");await device.fill("#editor [name=email]",email);await device.fill("#editor [name=password]",password);
  await device.click("#editor [type=submit]");await device.waitForURL(/student-dashboard/);
  await device.waitForTimeout(700);
  await device.waitForSelector("#tour");
  await device.check("#carry");
  await device.click("#tour");await device.click("dialog #next");
  await device.waitForTimeout(260);await device.reload();await device.waitForSelector("dialog #prev:enabled");
  await device.screenshot({path:outfile+"/tour.jpg"});
  await device.click("dialog #skip");await device.waitForTimeout(200);
  await device.reload();await device.waitForTimeout(600);assert.equal(await device.locator("dialog[open]").count(),0);
  await device.click('[aria-label="Hướng dẫn cùng Lumi"]');await device.waitForSelector("dialog #next");await device.keyboard.press("Escape");
  assert.equal((await client.request.get(base+"/api/grammar/groups")).status(),403);
  const savedLab=(await (await client.request.get(base+"/api/grammar/attempts")).json()).library;
  assert.equal(savedLab.errors[0].index,0);assert.equal(savedLab.attempts.length,1);
  const prefs=await (await client.request.get(base+"/api/me/preferences")).json();
  assert.equal(prefs.minutes,45);assert.equal(prefs.accent,"GB");
  await device.getByText("Viết tiếp tin nhắn").click();
  await device.waitForSelector("#writeArea");
  await device.waitForFunction(msg=>document.querySelector("#writeArea")?.value===msg,message);
  await device.click("dialog #skip");await device.waitForSelector("dialog[open]",{state:"detached"});
  await device.locator(".writing-prompt-pill.active").getByText("Có nháp").waitFor();
  await device.click('[data-select-prompt="daily"]');
  await device.click('[data-select-prompt="meetup"]');
  await device.waitForFunction(msg=>document.querySelector("#writeArea")?.value===msg,message);
  await device.locator("#writeArea").scrollIntoViewIfNeeded();
  await device.screenshot({path:outfile+"/resumed-writing.jpg"});
  await device.goto(base+"/pages/student-dictionary.html");
  await device.waitForSelector('[data-term="instead"]');
  await device.waitForSelector("dialog #skip");await device.click("dialog #skip");
  await device.waitForTimeout(240);
  await device.screenshot({path:outfile+"/imported.jpg"});
  await ops.goto(base+"/pages/features.html");await ops.waitForSelector("#settings");
  await ops.fill("#settings [name=scope]","A1-02");await ops.selectOption("#settings [name=module]","video");
  await ops.selectOption("#settings [name=mode]","off");await ops.click("#settings button");
  await ops.waitForSelector("[data-row]");
  console.log("Applied",await ops.locator("[data-row]").first().innerText(),(await (await client.request.get(base+"/api/me/capabilities")).json()).features.video);
  assert.equal((await client.request.get(base+"/api/library")).status(),403);
  await device.goto(base+"/pages/student-video.html");await device.getByText("Tính năng tạm đóng").waitFor();
  await ops.click("[data-row]");await ops.selectOption("#settings [name=mode]","inherit");
  await ops.click("#settings button");await ops.waitForSelector("[data-row]",{state:"detached"});
  assert.equal((await client.request.get(base+"/api/library")).status(),200);
  console.log("Activation and login OK",new URL(device.url()).pathname);
  assert.deepEqual(errors,[]);
};
