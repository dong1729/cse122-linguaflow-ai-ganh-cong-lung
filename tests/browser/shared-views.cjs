const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({executablePath:process.env.LF_BROWSER||undefined});
  try {
    const base = "http://127.0.0.1:5179";
    for (const width of [1440, 390]) {
      const context = await browser.newContext({ viewport: { width, height: 900 } });
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (error) => errors.push(error.message));

      await page.goto(`${base}/404.html`);
      await page.waitForSelector(".not-found");
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth === document.documentElement.clientWidth,
        ),
        true,
        `404 tràn ngang ở ${width}px`,
      );
      assert.match(await page.locator(".not-found h1").textContent(), /không tồn tại/i);
      assert.equal(
        await page.locator(".skip").evaluate((link) => link.href),
        `${base}/404.html#main`,
        "liên kết bỏ qua điều hướng phải ở lại trang 404",
      );
      await page.locator("#not-found-login").click();
      assert.equal(
        await page.locator("#modal").evaluate((dialog) => dialog.open),
        true,
        "CTA đăng nhập demo phải mở hộp thoại",
      );
      await page.locator("#modal [data-close]").first().click();

      await page.goto(`${base}/pages/state-gallery.html`);
      await page.waitForSelector(".state-card");
      assert.equal(await page.locator(".state-card").count(), 9);
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth === document.documentElement.clientWidth,
        ),
        true,
        `state gallery tràn ngang ở ${width}px`,
      );
      const before = await page.evaluate(
        () => JSON.parse(localStorage.getItem("linguaflow.db.v1")).revision,
      );
      await page.locator("[data-demo-action]").first().click();
      assert.match(await page.locator("#toast").textContent(), /mô phỏng/);
      const after = await page.evaluate(
        () => JSON.parse(localStorage.getItem("linguaflow.db.v1")).revision,
      );
      assert.equal(after, before, "xem trạng thái không được ghi dữ liệu");
      assert.deepEqual(errors, []);
      await context.close();
    }

    const session = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await session.addInitScript(() =>
      sessionStorage.setItem("linguaflow.session", JSON.stringify({ id: 1 })),
    );
    const page = await session.newPage();
    await page.goto(`${base}/404.html`);
    await page.waitForSelector(".not-found");
    assert.match(
      await page.locator(".not-found-actions a").nth(1).getAttribute("href"),
      /student-dashboard\.html$/,
    );
    await session.close();
    console.log("PASS shared views: C04 at 1440/390, C08 nine states at 1440/390, no overflow, no writes");
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
