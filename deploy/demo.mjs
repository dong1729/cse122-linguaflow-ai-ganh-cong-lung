// A throwaway classroom uses only synthetic identities. Never mount the real school database here.
import { randomBytes } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { sharedStore } from "../backend/shared.js";
const dir=process.env.VIDEO_DATA_DIR;
if(dir!=="/tmp/lf-campus" || process.env.LF_HOSTED!=="1") throw Error("Require isolated demo storage");
const password=process.env.CAMPUS_DEMO_PASSWORD;
if(!password || password.length<16 || password.length>128) throw Error("Set CAMPUS_DEMO_PASSWORD (16–128 characters) in Render.");
delete process.env.CAMPUS_DEMO_PASSWORD;
await mkdir(dir,{recursive:true,mode:0o700});
const store=sharedStore(dir);
try {
  for (const [role,name] of [["admin","Quản trị Demo"],["teacher","Giảng viên Demo"],["student","Sinh viên Demo"]]){
    const email=role+"@linguaflow.test";
    try {await store.create({email,name,password},role)}
    catch(error){
      if(error.status!==409) throw error;
      const existing=await store.authenticate({email,password});
      if(existing.role!==role) throw Error("Unexpected demo role");
    }
  }
} finally {store.close()}
// Only the pre-created classroom can sign in, no public sign-up on temporary storage.
process.env.LF_SIGNUP_CODE=randomBytes(32).toString("hex");
process.env.LF_APPROVAL_REQUIRED="0";
process.env.LF_TEMP_CLASSROOM="1";
await import("../server.js");
