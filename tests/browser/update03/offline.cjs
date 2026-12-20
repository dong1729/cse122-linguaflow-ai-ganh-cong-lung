const assert = require("node:assert/strict");
module.exports = async ({ p, ctx, base, visit, q, click, errors }) => {
  const data = {
    name: "Demo Test",
    email: "offline@example.test",
    level: "B1",
    password: require("node:crypto").randomUUID(),
  };
  assert.ok(
    (await ctx.request.post(base + "/api/auth/register", { data })).ok(),
  );
  await visit("student-video");
  const status = await (
    await ctx.request.get(base + "/api/studio/status")
  ).json();
  assert.ok(status.whisper && status.vietnamese);
  await p.route(
    "**/api/studio/vietnamese",
    async (r) => {
      await ctx.setOffline(true);
      await r.abort();
    },
    { times: 1 },
  );
  await click("#vs-sample");
  await q("[data-vi-retry]").waitFor({ timeout: 70000 });
  assert.match(await q("#vs-review").innerText(), /Whisper/);
  const rows = p.locator(".vs-cue [lang=vi]");
  assert.ok((await rows.count()) > 1);
  await rows.first().fill("Đã sửa tay");
  await ctx.setOffline(false);
  await p.waitForFunction(
    () =>
      [...document.querySelectorAll(".vs-cue [lang=vi]")].every((el) =>
        el.value.trim(),
      ),
    null,
    { timeout: 60000 },
  );
  assert.equal(await rows.first().inputValue(), "Đã sửa tay");
  console.log(
    "Whisper, translation recovery, manual edit OK",
    await rows.count(),
  );
  await visit("student-personal-learning#/exams");
  await click("[data-exam]");
  await q("[data-answer]").waitFor();
  await ctx.setOffline(true);
  await click('[data-answer="1"]');
  await q("[data-retry-save]").waitFor();
  console.log(await q("[data-save-status]").innerText());
  await ctx.setOffline(false);
  await p.waitForFunction(
    () =>
      document
        .querySelector("[data-save-status]")
        ?.textContent.includes("Đã lưu trên máy chủ"),
    null,
    { timeout: 9000 },
  );
  await p.reload();
  await q('[data-answer="1"][aria-pressed=true]').waitFor();
  await click("[data-submit]");
  await ctx.setOffline(true);
  await p.getByRole("button", { name: "Nộp bài", exact: true }).last().click();
  await q("[data-retry-save]").waitFor();
  assert.match(
    await q("[data-save-status]").innerText(),
    /Chưa xác nhận nộp bài/,
  );
  assert.equal(await p.locator(".exam-result").count(), 0);
  await ctx.setOffline(false);
  await q(".exam-result").waitFor();
  const result = await (await ctx.request.get(base + "/api/exams")).json();
  assert.equal(result.history.length, 1);
  console.log("Submission acknowledged once after reconnect");
  await click("[data-exam-retry]");
  await q("[data-answer]").waitFor();
  await p.evaluate(()=>{
    const put=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      if(key.includes("exam"))throw new DOMException("Full","QuotaExceededError");
      return put.call(this,key,value);
    };
  });
  await ctx.setOffline(true);
  await click('[data-answer="0"]');
  await q("[data-retry-save]").waitFor();
  assert.match(await q("[data-save-status]").innerText(),/Không lưu được bản nháp/);
  await ctx.setOffline(false);
  await p.waitForFunction(()=>document.querySelector("[data-save-status]")?.textContent.includes("Đã lưu trên máy chủ"));
  await p.route("**/api/exams",async route=>{
    const response=await route.fetch();
    assert.equal(response.status(),200);
    await route.abort();
  },{times:1});
  await click("[data-submit]");
  await p.getByRole("button",{name:"Nộp bài",exact:true}).last().click();
  await q("[data-retry-save]").waitFor();
  assert.equal(await p.locator(".exam-result").count(),0);
  await click("[data-retry-save]");
  await q(".exam-result").waitFor();
  const final=await (await ctx.request.get(base+"/api/exams")).json();
  assert.equal(final.count,2);
  console.log("Storage quota and lost submission receipt OK");
  assert.deepEqual(errors, []);
  console.log("Exam offline, reconnect and reload OK");
};
