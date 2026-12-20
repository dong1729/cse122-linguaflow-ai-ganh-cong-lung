// Admin lifecycle and session expiry, separate browser contexts on localhost.
const assert=require("node:assert/strict");
const {randomUUID}=require("node:crypto");
module.exports=async({ctx,base,admin,invite,b,visit,p,click,q,errors})=>{
  const student=await b.newContext({viewport:{width:390,height:844},reducedMotion:"reduce"});
  await student.route("**/*",r=>r.request().url().startsWith(new URL(base).origin+"/")?r.continue():r.abort());
  const learner=await student.newPage();
  learner.setDefaultTimeout(8500);
  learner.on("pageerror",e=>errors.push(e.message));
  const data={name:"Demo learner",email:"account@example.test",role:"student",password:randomUUID()};
  const auth=()=>student.request.post(base+"/api/auth/login",{data});
  try {
    assert.equal((await ctx.request.post(base+"/api/auth/login",{data:admin})).status(),200);
    await visit("admin-user-management");
    await click("#create");
    for(const name of ["name","email","password"])await q("#editor [name="+name+"]").fill(data[name]);
    await q("#editor [name=role]").selectOption(data.role);
    await click("#editor [type=submit]");
    const row=p.locator("#users-table tr").filter({hasText:data.email});
    const toggle=async(prev,next)=>{
      await row.locator('[data-status][data-next="'+prev+'"]').click();
      await click("#editor [type=submit]");
      await row.locator('[data-status][data-next="'+next+'"]').waitFor();
    };
    await row.waitFor();
    console.log("PASS account creation");
    const duplicate=await student.request.post(base+"/api/auth/register",{data:{...data,invite}});
    assert.equal(duplicate.status(),400);
    assert.doesNotMatch((await duplicate.json()).error,/đã được đăng ký/i);
    await learner.goto(base+"/index.html?login=1&next=student-grammar.html");
    await learner.fill("#editor [name=email]",data.email);
    const pass=learner.locator("#editor [name=password]");
    await pass.fill(data.password);
    await student.setOffline(true);
    await pass.press("Enter");
    await learner.getByText(/Chưa nhận được phản hồi/).first().waitFor();
    await student.setOffline(false);
    await pass.press("Enter");
    await learner.waitForURL(url=>url.pathname.endsWith("/student-grammar.html"));
    assert.equal((await student.request.get(base+"/api/admin/users")).status(),403);
    console.log("PASS login after network loss and deep link");
    await toggle("disabled","active");
    await learner.evaluate(()=>window.dispatchEvent(new Event("focus")));
    await learner.locator("#session-changed").waitFor();
    assert.ok(await learner.locator("body").isHidden());
    assert.ok(await learner.locator("#session-changed a").isVisible());
    assert.equal((await student.request.get(base+"/api/coursework")).status(),401);
    assert.equal((await auth()).status(),403);
    await toggle("active","disabled");
    assert.equal((await auth()).status(),200);
    assert.deepEqual(errors,[]);
    console.log("PASS disabled account, locked tab and reactivation");
  }finally{await student.close();}
};
