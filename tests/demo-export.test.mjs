import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

test("Demo export isolates server files and provisions a single trial learner", t => {
  const root = mkdtempSync(join(tmpdir(), "lf-export-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const out = join(root, "public");
  const script = fileURLToPath(new URL("../scripts/build-demo.mjs", import.meta.url));
  const build = () => execFileSync(process.execPath, [script, out], { stdio:"pipe" });
  build();
  assert.throws(build, /EEXIST/);
  const read = name => readFileSync(join(out, name), "utf8");
  assert.deepEqual(readdirSync(out).sort(), ["404.html","_headers","assets","css","index.html","js","pages"]);
  assert.deepEqual(readdirSync(join(out,"assets/data")).sort(), ["db.json","studee-video-recommendations.json"]);
  assert.ok(!readdirSync(join(out,"js/domain")).includes("placement-bank.js"), "Đề kiểm tra không được có trong bản công khai");
  const { users } = JSON.parse(read("assets/data/db.json"));
  assert.equal(users.filter(u=>u.isTrial && u.role==="student" && u.status==="active").length,1);
  assert.ok(users.every(u=>u.email.endsWith("@linguaflow.demo")));
  assert.equal(new Set(users.map(u=>u.id)).size, users.length);
  for(const page of ["index.html",...readdirSync(join(out,"pages")).map(p=>"pages/"+p)]) {
    assert.match(read(page), /<meta name="lf-trial" content="1">/);
    assert.doesNotMatch(read(page), /<meta name="linguaflow-backend"/);
  }
  assert.match(read("_headers"), /X-Robots-Tag: noindex/);
});
