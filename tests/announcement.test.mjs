import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {sharedStore} from "../backend/shared.js";

test("Ẩn nội dung bản nháp và từ chối ghi đè thông báo cũ",async()=>{
  const dir=await mkdtemp(join(tmpdir(),"lf-notice-"));
  let store=sharedStore(dir);
  const admin={role:"admin",id:101};
  try {
    const first=store.announcement(admin);
    const off=store.announcement(admin,{...first,enabled:false,body:"Bản nháp riêng"});
    assert.deepEqual(store.announcement(),{enabled:false});
    for(const actor of [null,{role:"student"},{role:"teacher"}]){
      assert.throws(()=>store.announcement(actor,off),{status:403});
    }
    assert.throws(()=>store.announcement(admin,{...first,enabled:true}),{status:409});
    for(const patch of [{title:"  "},{body:" "},{body:"x".repeat(1001)},{enabled:1},{title:"x".repeat(101)}]){
      assert.throws(()=>store.announcement(admin,{...off,enabled:true,...patch}),{status:400});
    }
    const active=store.announcement(admin,{...off,enabled:true,body:"  Chào bạn! "});
    assert.equal(active.body,"Chào bạn!");
    assert.equal(active.revision,first.revision+2);
    store.close();store=sharedStore(dir);
    assert.deepEqual(store.announcement(),active);
    assert.equal(store.auditLog().filter(a=>a.action==="notice.save").length,2);
  } finally {store.close();await rm(dir,{recursive:true,force:true})}
});
