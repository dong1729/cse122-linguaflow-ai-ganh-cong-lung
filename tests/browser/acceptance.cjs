// Local acceptance sweep with disposable accounts and separate sessions.
const fs = require("node:fs"),
  { chromium } = require("playwright"),
  { spawn } = require("node:child_process"),
  { once } = require("node:events");
const assert = require("node:assert/strict");
const dir = fs.mkdtempSync(require("node:os").tmpdir() + "/lf-final-");
const label = process.argv[2] || "after";
const out = "output/acceptance/" + label;
fs.mkdirSync(out, { recursive: true });
(async () => {
  const { sharedStore } = await import("../../backend/shared.js");
  const store = sharedStore(dir),
    password = require("node:crypto").randomUUID();
  const accounts = ["admin", "teacher", "student", "teacher2", "student2"];
  for (const name of accounts)
    await store.create(
      { name: "Demo " + name, email: name + "@example.test", password },
      name.replace("2", ""),
    );
  store.close();
  const proc = spawn(process.execPath, ["server.js"], {
    env: { ...process.env, HOST: "127.0.0.1", PORT: "0", VIDEO_DATA_DIR: dir },
    stdio: ["ignore", "pipe", "inherit"],
  });
  let browser;
  try {
    const base = (await once(proc.stdout, "data"))[0]
      .toString()
      .trim()
      .split(" ")
      .at(-1);
    browser = await chromium.launch({
      executablePath: process.env.BROWSER_PATH,
    });
    const sessions = {},
      rows = [];
    for (const name of ["guest", ...accounts]) {
      const ctx = (sessions[name] = await browser.newContext({
        reducedMotion: "reduce",
      }));
      await ctx.route("**/*", (r) =>
        r
          .request()
          .url()
          .startsWith(base + "/")
          ? r.continue()
          : r.abort(),
      );
      if (name === "guest") continue;
      const res = await ctx.request.post(base + "/api/auth/login", {
        data: { email: name + "@example.test", password },
      });
      assert.equal(res.status(), 200);
      assert.match(res.headers()["set-cookie"], /HttpOnly.*SameSite/);
    }
    const files = [
      "index.html",
      "404.html",
      ...fs
        .readdirSync("pages")
        .filter((f) => f.endsWith(".html"))
        .map((f) => "pages/" + f),
    ];
    const jobs = files.map((file) => {
      const slug = file.split("/").pop().split(".")[0];
      const role =
        fs.readFileSync(file, "utf8").match(/data-role="(\w+)/)?.[1] ||
        {
          features: "admin",
          "tour-editor": "admin",
          reviews: "teacher",
          "grammar-lab": "student",
          reader: "student",
          packages: "admin",
          "student-personal-learning": "student",
        }[slug] ||
        "guest";
      return { file, role };
    });
    for (const key of "onboard dashboard path planner profile rewards listen read write speak pron grammar exams chat flashcards dictionary placement focus".split(
      " ",
    ))
      jobs.push({
        file: "pages/student-personal-learning.html#/" + key,
        role: "student",
      });
    for (const [file, role] of [
      ["content-sources", "teacher"],
      ["student-grammar", "admin"],
      ["student-grammar", "teacher"],
      ["reviews", "admin"],
    ])
      jobs.push({ file: "pages/" + file + ".html", role });
    async function worker() {
      while (jobs.length) {
        const { file, role } = jobs.shift();
        const p = await sessions[role].newPage(),
          errors = [],
          widths = [];
        const id = file.replace(/[^a-z0-9-]/g, "_") + "-" + role;
        p.on("pageerror", (e) => errors.push(e.message.slice(0, 100)));
        await p.setViewportSize({ width: 390, height: 844 });
        const response = await p.goto(base + "/" + file, {
          waitUntil: "domcontentloaded",
        });
        await p.waitForTimeout(550);
        await p.waitForFunction(()=>document.body.innerText.trim().length>60 &&
          !document.querySelector("#content > .loading, #content > [aria-busy=true]") &&
          (!document.querySelector("#app") || document.querySelector("#app").innerText.trim().length>40),
          null,{timeout:10000}).catch(()=>errors.push("Page did not finish loading"));
        await p.evaluate(()=>document.fonts.ready);
        await p.keyboard.press("Tab");
        await p.keyboard.press("Escape");
        if(await p.evaluate(()=>document.activeElement?.classList.contains("skip-link")))await p.keyboard.press("Tab");
        await p.evaluate(()=>{document.activeElement?.blur();scrollTo(0,0);});
        for (const width of [390, 360, 768, 1440]) {
          await p.setViewportSize({ width, height: 900 });
          await p.waitForTimeout(130);
          const overflow = await p.evaluate(
            () => document.documentElement.scrollWidth - innerWidth,
          );
          if (overflow > 1) widths.push(width + "+" + overflow);
          if (width === 390 || width === 1440)
            await p.screenshot({
              path: out + "/" + id + "-" + width + ".jpg",
              quality: 65,
            });
        }
        const toast=await p.locator("#toast").first().textContent({timeout:150}).catch(()=>"");
        if(/Cannot (read|set)|is not a function|is not defined/.test(toast))errors.push(toast);
        const info = await p.evaluate(() => ({
          heading:
            document.querySelector("main h1,h1,main h2,h2")?.innerText ||
            document.title,
          controls: document.querySelectorAll(
            "a[href],button,input,select,textarea",
          ).length,
          warning:
            document.body.innerText.match(
              /Chưa tải được dữ liệu|Bạn không có quyền|Đăng nhập để tiếp tục|Tính năng tạm đóng/,
            )?.[0] || "",
          size: document.body.innerText.length,
          url: location.pathname + location.hash,
        }));
        // 720 CSS pixels simulates reflow at 200% on a 1440px wide window.
        // It does not exercise the operating system magnifier or mobile keyboard.
        await p.emulateMedia({ colorScheme:"dark" });
        await p.setViewportSize({width:720,height:450});
        await p.waitForTimeout(180);
        const extra=await p.evaluate(()=>({
          surface:document.documentElement.dataset.surface || getComputedStyle(document.documentElement).colorScheme,
          reflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),
          unnamed:[...document.querySelectorAll("input,select,textarea,button")].filter(el=>
            el.checkVisibility({visibilityProperty:true}) && el.getClientRects().length && !el.closest("[inert],[aria-hidden=true]") &&
            !(el.textContent?.trim()||el.labels?.length||el.getAttribute("aria-label")||
              el.getAttribute("aria-labelledby")||el.title||el.querySelector("img[alt]")))
            .map(el=>el.id||el.name||el.className||el.tagName).slice(0,15)
        }));
        await p.screenshot({path:out+"/"+id+"-dark-720.jpg",quality:65});
        rows.push({
          ...extra,
          file,
          role,
          ...info,
          errors,
          widths,
          status: response.status(),
        });
        fs.writeFileSync(out + "/results.json", JSON.stringify(rows, null, 2));
        await p.close();
      }
    }
    await Promise.all(Array.from({ length: 5 }, worker));
    for (const [name, c] of Object.entries(sessions)) {
      const hit = async (path) =>
        (await c.request.get(base + "/api/" + path)).status();
      assert.equal(
        await hit("admin/users"),
        name === "guest" ? 401 : name === "admin" ? 200 : 403,
      );
      assert.equal(
        await hit("grammar/curriculum"),
        name === "guest" ? 401 : 200,
      );
      assert.equal(
        await hit("sources"),
        name === "guest" ? 401 : name.startsWith("student") ? 403 : 200,
      );
      if (name !== "guest") {
        assert.equal(
          (
            await c.request.post(base + "/api/auth/logout", { data: {} })
          ).status(),
          200,
        );
        assert.equal(await hit("coursework"), 401);
      }
    }
    const broken=rows.filter(row=>row.errors.length||row.widths.length||row.reflow>1||row.status>=400||!row.size||(row.warning&&row.file!=="pages/state-gallery.html"));
    assert.deepEqual(broken.map(row=>row.file+" "+row.role),[]);
    console.log(
      "Routes",
      rows.length,
      "sessions checked",
      Object.keys(sessions).length,
    );
  } finally {
    await browser?.close();
    proc.kill();
    await once(proc, "exit");
    fs.rmSync(dir, { recursive: true, force: true });
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
