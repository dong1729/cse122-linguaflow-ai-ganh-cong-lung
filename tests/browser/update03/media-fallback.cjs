const assert=require("node:assert/strict");
module.exports=async({p,ctx,base,visit,q,click,errors,snap})=>{
  const data={name:"Demo Test",email:"access@example.test",password:require("node:crypto").randomUUID(),level:"B1"};
  assert.ok((await ctx.request.post(base+"/api/auth/register",{data})).ok());
  // Deny the test request before any physical input device can be opened.
  await p.addInitScript(()=>{
    navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException("Denied","NotAllowedError")};
  });
  await visit("student-pronunciation");
  await click("#pronounce-list .study-item");
  await click("[data-record]");
  await p.locator("[data-recorder-state]").filter({hasText:"Không thu được"}).waitFor();
  assert.ok(await q("[data-record]").isEnabled());
  console.log("PASS microphone denied");
  await visit("student-video");
  await p.route("**/api/studio/captions",r=>r.fulfill({status:422,json:{error:"Không đọc được phụ đề tiếng Anh công khai. Chọn Nhập phụ đề để dùng SRT/VTT."}}));
  await click("#vs-start");
  await click('[data-source="url"]');
  await q("#vs-url").fill("https://www.youtube.com/watch?v=f2FlKi3GNvQ");
  await q("#vs-title").fill("Campus");
  await click("#vs-analyze");
  await q("#vs-retry").waitFor();
  assert.equal(await q("#vs-method").inputValue(),"manual");
  await q("#vs-text").fill("A line without any timestamp.");
  await click("#vs-analyze");
  assert.ok((await q("#vs-status").innerText()).length);
  assert.equal(await p.locator(".vs-cue").count(),0);
  const vtt="WEBVTT\n\n00:00:00.000 --> 00:00:03.000\nWelcome to our English class.\n\n00:00:03.000 --> 00:00:07.000\nWe visit the library after school.";
  await q("#vs-sub").setInputFiles({name:"Bài nghe.vtt",mimeType:"text/vtt",buffer:Buffer.from(vtt)});
  await p.waitForFunction(()=>document.querySelector("#vs-text").value.includes("WEBVTT"));
  // Simulate a timed-out fetch, then retry against a real server without the model.
  await p.evaluate(()=>{
    const original=window.fetch;
    window.fetch=(...args)=>{
      if(args[0]==="/api/studio/vietnamese"){
        window.fetch=original;
        return Promise.reject(new DOMException("Timed out","TimeoutError"));
      }
      return original(...args);
    };
  });
  await click("#vs-analyze");
  await q(".vs-cue").waitFor();
  await p.locator("#vs-review [data-vi-progress]").filter({hasText:"quá thời gian"}).waitFor();
  await click("#vs-review [data-vi-retry]");
  await p.locator("#vs-review [data-vi-progress]").filter({hasText:"chưa cài"}).waitFor();
  await q("[data-vi-retry]").waitFor();
  await q(".vs-cue [lang=vi]").fill("Chào mừng đến lớp học.");
  await snap("manual-captions");
  const lessons=async()=>(await (await ctx.request.get(base+"/api/studio")).json()).lessons;
  assert.equal((await lessons()).length,0);
  await click("#vs-save");
  await q("[data-study-cover]").waitFor({state:"attached"});
  await p.reload();
  await q("[data-study-cover]").waitFor({state:"attached"});
  assert.equal((await lessons())[0].segments[0].translation,"Chào mừng đến lớp học.");
  assert.deepEqual(errors,[]);
  console.log("PASS unavailable captions, timestamp validation, VTT, no translator and explicit save");
};
