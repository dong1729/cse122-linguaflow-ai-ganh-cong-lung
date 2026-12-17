import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {randomBytes} from "node:crypto";
import {sharedStore} from "../backend/shared.js";

test("Kho dùng chung giữ phiên và kiểm duyệt sau khi mở lại",async()=>{
  const dir=await mkdtemp(join(tmpdir(),"lf-shared-"));
  const stores=[];
  try {
    const original=sharedStore(dir); stores.push(original);
    const credentials={name:"Sinh viên mẫu",email:"learner@example.test",password:randomBytes(18).toString("hex"),role:"admin"};
    const learner=await original.create(credentials);
    assert.equal(learner.role,"student");
    await assert.rejects(original.create(credentials),{status:409});
    await assert.rejects(original.authenticate({...credentials,password:"incorrect"}),{status:401});
    const account=await original.authenticate(credentials);
    assert.deepEqual(account,learner);
    const token=original.start(learner.id);
    const feed={id:"UC"+"x".repeat(22),name:"Campus channel",avatar:"",videos:[{id:"abcdefghijk",title:"At school"}]};
    original.import(feed);
    const reopened=sharedStore(dir); stores.push(reopened);
    assert.deepEqual(reopened.user(token),learner);
    const channel=reopened.manage().contentSources.find(s=>s.name===feed.name);
    const visible=()=>original.library().channels.find(c=>c.name===feed.name);
    assert.equal(channel.status,"pending");
    assert.equal(visible(),undefined);
    reopened.edit({entity:"contentSources",values:{id:channel.id,status:"active"}});
    assert.equal(visible().videos.length,1);
    original.import(feed,channel.id);
    assert.equal(visible().videos.length,1);
    const video=original.manage().contentSourceItems.find(s=>s.sourceId===channel.id);
    reopened.edit({entity:"contentSourceItems",values:{id:video.id,status:"hidden"}});
    assert.equal(visible(),undefined);
    reopened.end(token);
    assert.equal(original.user(token),null);
  } finally { stores.forEach(s=>s.close()); await rm(dir,{recursive:true,force:true}); }
});
