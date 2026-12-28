const {chromium}=require("playwright");
const assert=require("node:assert/strict");
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.LF_BROWSER});
  try {
    const page=await browser.newPage();
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    const prefix="http://127.0.0.1:8091/campus/";
    await page.goto(prefix+"campus.html");
    for (const [role,route] of Object.entries({teacher:"teacher-dashboard",student:"student-dashboard",admin:"admin-dashboard",guest:"visitor-preview"})){
      const selector=role==="guest"?"#visitor":'button[data-role="'+role+'"]';
      await page.locator(selector).click({timeout:8000});
      await page.waitForURL(prefix+"pages/"+route+".html",{timeout:12000});
      await page.locator("h1").first().waitFor({timeout:10000});
      assert.ok(await page.locator("main").count(),route);
      for (const width of [390,1440]) {
        await page.setViewportSize({width,height:900});
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),route+" "+width);
      }
      console.log("Campus",role,await page.locator("h1").first().innerText());
      await page.goBack();
      await page.waitForSelector("button[data-role=teacher]:enabled",{timeout:5000});
    }
    await page.locator('a[href*="register.html"]').click();
    await page.waitForSelector("#register-form");
    assert.deepEqual(errors,[]);
  } finally {await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
