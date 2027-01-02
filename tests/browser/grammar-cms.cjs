// Run on an isolated SQLite store with the project's local server.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { mkdtempSync, rmSync } = require("node:fs");
const { spawn } = require("node:child_process");
const { randomUUID } = require("node:crypto");
const dir = mkdtempSync(require("node:os").tmpdir() + "/grammar-");
const base = "http://127.0.0.1:5359";
const password = randomUUID();
(async () => {
  const { sharedStore } = await import("../../backend/shared.js");
  const store = sharedStore(dir);
  const roles = ["student", "teacher", "admin"];
  for (const role of roles)
    await store.create(
      { email: role + "@example.test", name: "Test " + role, password },
      role,
    );
  store.close();
  const proc = spawn(process.execPath, ["server.js"], {
    env: {
      ...process.env,
      PORT: "5359",
      HOST: "127.0.0.1",
      VIDEO_DATA_DIR: dir,
    },
    stdio: "inherit",
  });
  let browser;
  try {
    browser = await chromium.launch({
      executablePath: process.env.BROWSER_PATH,
    });
    assert.equal(proc.exitCode, null);
    const errors = [];
    async function page(role) {
      const p = await browser.newPage({
        viewport: { width: 1320, height: 880 },
      });
      // Máy chạy kiểm tra trên GitHub có lúc rất chậm nên chờ rộng hơn máy cá nhân.
      p.setDefaultTimeout(15000);
      p.on("pageerror", (e) => errors.push(e.message));
      const login = await p.request.post(base + "/api/auth/login", {
        data: { email: role + "@example.test", password },
      });
      assert.equal(login.status(), 200);
      await p.goto(base + "/pages/student-grammar.html");
      await p.waitForSelector(".gc").catch(async (e) => {
        console.log((await p.locator("body").innerText()).slice(-450), errors);
        throw e;
      });
      console.log(role, await p.locator(".gc article h2").first().innerText());
      return p;
    }
    const [s, t, a] = await Promise.all(roles.map(page));
    const click = (p, key) =>
      p
        .locator('[data-do="' + key + '"]')
        .first()
        .click();
    const path = base + "/api/grammar/curriculum";
    const data = async (p) => (await p.request.get(path)).json();
    for (const path of [
      "/api/admin/users",
      "/api/admin/features",
      "/api/admin/audit",
    ]) {
      for (const p of [s, t])
        assert.equal((await p.request.get(base + path)).status(), 403);
      assert.equal((await a.request.get(base + path)).status(), 200);
    }
    assert.equal((await s.request.get(base + "/api/sources")).status(), 403);
    for (const p of [t, a])
      assert.equal((await p.request.get(base + "/api/sources")).status(), 200);
    const student = await data(s);
    assert.equal(
      (
        await s.request.post(path, {
          data: { action: "save", rev: student.rev, groups: [] },
        })
      ).status(),
      403,
    );
    assert.equal(await s.locator("[data-do=save]").count(), 0);
    assert.equal(await a.locator('[data-field="g.title"]').count(), 1);
    const tab = (i) => s.locator("[data-do=tab]").nth(i).click();
    await tab(2);
    const qs = student.groups[0].lessons[0].exercises;
    await s
      .locator("[name=a0]")
      .nth(qs[0].options.indexOf(qs[0].answer))
      .check();
    await s.fill("[name=a1]", qs[1].answer);
    await s.fill("[name=a2]", qs[2].answer);
    await s.click("#gc-practice button");
    await s.waitForSelector('#gc-score:has-text("3/3")');
    await tab(3);
    await s.fill("[name=note]", "Test note");
    await s.check("[name=star]");
    await s.click("#gc-notes .primary");
    await s.waitForSelector('.gc-leaf:has-text("★")');
    await click(s, "card");
    await s.waitForFunction(
      async () =>
        (await (await fetch("/api/coursework")).json()).personalWords.length >
        0,
    );
    await click(t, "cloneGroup");
    await t.fill('[data-field="g.title"]', "Test group");
    await t.selectOption('[data-field="g.status"]', "published");
    await t.fill('[data-field="l.title"]', "Published unit");
    await click(t, "addSection");
    await t.locator('[data-field="sections.5.text"]').fill("Additional rule");
    await click(t, "mode");
    await t.waitForSelector(".gc-tabs");
    await click(t, "save");
    await t.waitForFunction(
      async () =>
        (await (await fetch("/api/grammar/curriculum")).json()).groups
          .length === 7,
    );
    await s.bringToFront();
    await s.waitForSelector('summary:has-text("Test group")', {
      timeout: 20000, // trang sinh viên tự hỏi bản mới mỗi 5 giây
    }).catch(async (e) => {
      console.log("Thông báo trên trang:", await s.locator("#gc-info").innerText(), errors);
      throw e;
    });
    await s.setViewportSize({ width: 390, height: 844 });
    await s.reload();
    await s.waitForSelector(".gc");
    assert.ok(
      await s.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    await tab(3);
    assert.equal(await s.inputValue("[name=note]"), "Test note");
    await t.reload();
    await t.waitForSelector(".gc");
    const out = t.waitForEvent("download");
    await click(t, "export");
    const json = await (await out).path();
    await t
      .locator("#gc-import")
      .setInputFiles({
        name: "sample.json",
        mimeType: "application/json",
        buffer: require("node:fs").readFileSync(json),
      });
    await t.waitForFunction(
      () => document.querySelectorAll("#gc-list details").length === 14,
    );
    await click(t, "save");
    await t.waitForFunction(
      async () =>
        (await (await fetch("/api/grammar/curriculum")).json()).groups
          .length === 14,
    );
    assert.equal((await data(s)).groups.length, 7);
    assert.equal((await data(a)).groups.length, 14);
    assert.equal((await data(s)).groups[6].lessons[0].title, "Published unit");
    assert.deepEqual(errors, []);
    console.log(
      "PASS student, teacher, admin, preview, sync, mobile, private notes and flashcard",
    );
  } finally {
    await browser?.close();
    proc.kill();
    proc.once("exit", () => rmSync(dir, { recursive: true, force: true }));
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
