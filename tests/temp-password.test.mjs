import test from "node:test";
import assert from "node:assert/strict";
import {tempPassword} from "../js/domain/temp-password.js";

test("Mật khẩu tạm đủ dài, dễ đọc và không lặp lại", () => {
  const made=Array.from({length:200},()=>tempPassword());
  assert.equal(new Set(made).size,200);
  for(const p of made) assert.match(p,/^[a-km-np-z2-9]{16}$/);
  assert.equal(tempPassword(new Uint8Array([0,31,32,255])),"a9a9");
});
