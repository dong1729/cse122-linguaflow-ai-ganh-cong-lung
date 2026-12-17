import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import {
  seedContentSources,
  applySourcePolicy,
  validateSourceDraft,
  nextSourceStatus,
  summarize,
  youtubeChannelUrl,
  sourceKeyOf,
  itemKeyOf,
} from "../js/domain/content-sources.js";
import { adaptCurriculum } from "../js/domain/curriculum.js";

const catalog = JSON.parse(
  readFileSync(
    new URL("../assets/data/studee-video-recommendations.json", import.meta.url),
  ),
);
/** Mỗi test cần một db mới vì seedContentSources biến đổi trực tiếp. */
function seedDb() {
  const db = adaptCurriculum(
    JSON.parse(
      readFileSync(new URL("../assets/data/db.json", import.meta.url)),
    ),
  );
  db.videoRecommendations = structuredClone(catalog);
  return seedContentSources(db);
}

test("Nguồn học liệu seed đúng snapshot, không tự sinh URL và idempotent", () => {
  const db = seedDb();
  assert.equal(db.contentSources.length, catalog.channels.length);
  assert.equal(
    new Set(db.contentSources.map((row) => row.id)).size,
    db.contentSources.length,
  );
  assert.equal(
    new Set(db.contentSourceItems.map((row) => row.key)).size,
    db.contentSourceItems.length,
    "khóa video phải duy nhất",
  );
  const total = catalog.channels.reduce((s, c) => s + c.videos.length, 0);
  const withUrl = catalog.channels.reduce(
    (s, c) => s + c.videos.filter((v) => v[2]).length,
    0,
  );
  assert.equal(db.contentSourceItems.length, total);
  // Chỉ video đã có URL trong snapshot mới mang youtubeId, tức mới có ảnh bìa.
  assert.equal(db.contentSourceItems.filter((i) => i.linkState === "verified").length, withUrl);
  for (const item of db.contentSourceItems) {
    if (item.linkState === "unverified") {
      assert.equal(item.url, "");
      assert.equal(item.youtubeId, "");
    } else {
      assert.match(
        item.url,
        /^https:\/\/www\.youtube\.com\/watch\?v=[\p{L}\p{N}_-]{11}$/u,
      );
    }
    assert.ok(db.contentSources.some((s) => s.id === item.sourceId));
  }
  const snapshot = JSON.stringify(db);
  seedContentSources(db);
  assert.equal(JSON.stringify(db), snapshot, "seed lần hai không được đổi dữ liệu");
});

test("Seed giữ nguyên trạng thái nhóm đã bật/tắt khi danh mục có kênh mới", () => {
  const db = seedDb();
  const target = db.contentSources[0];
  target.status = "disabled";
  target.note = "Đã ghi chú";
  db.videoRecommendations.channels.push({
    name: "Kênh mới thêm",
    youtubeChannelId: "UC" + "x".repeat(22),
    videos: [["3:00", "Video mới chưa có URL"]],
  });
  seedContentSources(db);
  const kept = db.contentSources.find((row) => row.key === target.key);
  assert.equal(kept.status, "disabled");
  assert.equal(kept.note, "Đã ghi chú");
  assert.ok(db.contentSources.some((row) => row.name === "Kênh mới thêm"));
  assert.equal(db.contentSources.filter((r) => r.name === "Kênh mới thêm").length, 1);
});

test("Bật/tắt kênh và ẩn video quyết định danh mục mà Học qua video nhận", () => {
  const db = seedDb();
  const untouched = applySourcePolicy(db.videoRecommendations, db);
  assert.equal(untouched, db.videoRecommendations, "không đổi trạng thái thì trả nguyên đối tượng");

  const bbc = db.contentSources.find((row) => row.name === "BBC Learning English");
  bbc.status = "disabled";
  let filtered = applySourcePolicy(db.videoRecommendations, db);
  assert.ok(!filtered.channels.some((c) => sourceKeyOf(c) === bbc.key));
  assert.equal(filtered.channels.length, catalog.channels.length - 1);

  bbc.status = "active";
  const item = db.contentSourceItems.find((row) => row.linkState === "verified");
  item.status = "hidden";
  filtered = applySourcePolicy(db.videoRecommendations, db);
  const videos = filtered.channels.flatMap((c) => c.videos);
  assert.ok(!videos.some((v) => (v[2] || "").includes(item.youtubeId)));
  assert.ok(videos.length < catalog.channels.flatMap((c) => c.videos).length);
  // Khóa video tính lại từ snapshot phải khớp khóa đã lưu, nếu không bộ lọc sẽ bỏ sót.
  const owner = db.contentSources.find((row) => row.id === item.sourceId);
  const source = catalog.channels.find((c) => sourceKeyOf(c) === owner.key);
  assert.ok(
    source.videos.some((v) => itemKeyOf(owner.key, v) === item.key),
    "khóa phải ổn định sau khi nhóm nhập thêm URL",
  );
});

test("Liên kết kênh chỉ nhận HTTPS YouTube và suy ra mã kênh an toàn", () => {
  assert.equal(
    youtubeChannelUrl("https://www.youtube.com/channel/UCHaHD477h-FeBbVh9Sh7syA"),
    "https://www.youtube.com/channel/UCHaHD477h-FeBbVh9Sh7syA",
  );
  assert.equal(youtubeChannelUrl("https://youtube.com/@bbclearningenglish"), "https://youtube.com/@bbclearningenglish");
  for (const bad of [
    "http://youtube.com/@x",
    "https://evil.example/channel/UCHaHD477h-FeBbVh9Sh7syA",
    "https://youtube.com/watch?v=f2FlKi3GNvQ",
    "not a url",
    "",
  ])
    assert.equal(youtubeChannelUrl(bad), null, bad);
});

test("Biểu mẫu nguồn chặn liên kết sai, chặn trùng và giữ nguồn mới ở trạng thái chờ", () => {
  const db = seedDb();
  const draft = validateSourceDraft(
    {
      name: "Kênh của nhóm",
      channelUrl: "https://www.youtube.com/channel/UCabcdefghijabcdefghij01",
      status: "active",
      note: "  kiểm tra  ",
    },
    db,
    undefined,
  );
  assert.equal(draft.key, "youtube:UCabcdefghijabcdefghij01");
  assert.equal(draft.origin, "manual");
  assert.equal(draft.youtubeChannelId, "UCabcdefghijabcdefghij01");
  assert.equal(draft.note, "kiểm tra");
  assert.equal(draft.isDemo, false);

  assert.throws(() => validateSourceDraft({ name: "X", channelUrl: "https://youtube.com/@x" }, db), /2–80 ký tự/);
  assert.throws(() => validateSourceDraft({ name: "Kênh lạ", channelUrl: "https://example.com/@x" }, db), /HTTPS dạng youtube/);
  assert.throws(() => validateSourceDraft({ name: "Kênh lạ", channelUrl: "" }, db), /cần liên kết kênh/);
  assert.throws(
    () => validateSourceDraft({ name: "BBC Learning English", channelUrl: "https://youtube.com/@any" }, db),
    /đã có trong danh sách/,
  );
  // Trùng mã kênh với snapshot dù tên khác.
  assert.throws(
    () =>
      validateSourceDraft(
        { name: "Tên khác", channelUrl: "https://www.youtube.com/channel/UCHaHD477h-FeBbVh9Sh7syA" },
        db,
      ),
    /đã có trong danh sách/,
  );
  // Không cho status lạ lọt xuống kho.
  assert.equal(validateSourceDraft({ name: "Nguồn mới", channelUrl: "https://youtube.com/@new", status: "bogus" }, db).status, "pending");
});

test("Kênh từ snapshot không được lưu trữ cứng, nguồn manual thì được", () => {
  const db = seedDb();
  assert.throws(() => nextSourceStatus(db.contentSources[0], "archived"), /chỉ tắt được/);
  assert.deepEqual(nextSourceStatus(db.contentSources[0], "disabled"), {
    id: db.contentSources[0].id,
    key: db.contentSources[0].key,
    status: "disabled",
  });
  assert.throws(() => nextSourceStatus(db.contentSources[0], "nope"), /không hợp lệ/);
  const manual = { id: 99, key: "manual:kenh-nhom", origin: "manual" };
  assert.equal(nextSourceStatus(manual, "archived").status, "archived");
});

test("Thống kê phân biệt nguồn đang bật, chờ duyệt và video thiếu URL", () => {
  const db = seedDb();
  const summary = summarize(db.contentSources, db.contentSourceItems);
  assert.equal(summary.total, catalog.channels.length);
  assert.equal(summary.on, catalog.channels.length);
  assert.equal(summary.pending, 0);
  assert.equal(summary.verified, 9);
  assert.equal(summary.videos, catalog.channels.reduce((s, c) => s + c.videos.length, 0));
  db.contentSources[0].status = "pending";
  db.contentSourceItems[0].status = "hidden";
  const next = summarize(db.contentSources, db.contentSourceItems);
  assert.equal(next.pending, 1);
  assert.equal(next.on, catalog.channels.length - 1);
  assert.equal(next.hidden, 1);
});

/* ---- Mock API: lưu thật trên LocalStorage giả, không giả báo thành công ---- */
const storage = new Map();
globalThis.localStorage = {
  getItem: (k) => storage.get(k) || null,
  setItem: (k, v) => storage.set(k, String(v)),
  removeItem: (k) => storage.delete(k),
};
globalThis.fetch = async () => ({
  ok: true,
  json: async () => structuredClone(seedDb()),
});
const { api } = await import("../js/api.js");

test("Mock API persist trạng thái nguồn qua reload và chặn xóa kênh còn video", async () => {
  await api.init();
  const fresh = api.snapshot();
  assert.equal(fresh.contentSources.length, catalog.channels.length);
  const bbc = fresh.contentSources.find((row) => row.name === "BBC Learning English");
  await api.save("contentSources", { id: bbc.id, key: bbc.key, status: "disabled" });
  await api.init();
  assert.equal(
    api.snapshot().contentSources.find((row) => row.name === "BBC Learning English").status,
    "disabled",
  );
  // Khóa tự nhiên 'key' giúp sửa không cần id và không tạo bản trùng.
  await api.save("contentSources", { key: bbc.key, note: "Đổi ghi chú" });
  const afterSave = api.snapshot().contentSources.filter((row) => row.key === bbc.key);
  assert.equal(afterSave.length, 1);
  assert.equal(afterSave[0].status, "disabled");
  assert.equal(afterSave[0].note, "Đổi ghi chú");

  await assert.rejects(api.remove("contentSources", bbc.id), /đang được sử dụng/);

  const item = api.snapshot().contentSourceItems.find((row) => row.linkState === "unverified");
  await api.save("contentSourceItems", {
    id: item.id,
    url: "https://www.youtube.com/watch?v=KLf25wR7bNQ",
    youtubeId: "KLf25wR7bNQ",
    linkState: "declared",
  });
  await api.init();
  const updated = api.snapshot().contentSourceItems.find((row) => row.id === item.id);
  assert.equal(updated.linkState, "declared");
  assert.equal(updated.youtubeId, "KLf25wR7bNQ");

  // Nguồn manual không có video thì xóa được thật.
  const manual = await api.save(
    "contentSources",
    validateSourceDraft(
      { name: "Nguồn tạm", channelUrl: "https://youtube.com/@tam" },
      api.snapshot(),
    ),
  );
  assert.equal(manual.status, "pending");
  await api.remove("contentSources", manual.id);
  assert.ok(!api.snapshot().contentSources.some((row) => row.id === manual.id));

  api.simulateError();
  await assert.rejects(api.list("contentSources"), /gián đoạn/);
  assert.equal(api.snapshot().contentSources.length, catalog.channels.length);
  await api.reset();
  assert.equal(api.snapshot().contentSources.length, catalog.channels.length);
});

test("Trang nguồn học liệu có route, vai trò kép và tài nguyên tồn tại", () => {
  const html = readFileSync(new URL("../pages/content-sources.html", import.meta.url), "utf8");
  assert.ok(html.includes('data-page="content-sources"'));
  assert.ok(html.includes('data-role="admin teacher"'));
  for (const match of html.matchAll(/(?:href|src)="([^"]+\.(?:css|js))"/g))
    assert.ok(
      existsSync(new URL(match[1], new URL("../pages/content-sources.html", import.meta.url))),
      match[1],
    );
  const main = readFileSync(new URL("../js/main.js", import.meta.url), "utf8");
  const navHits = main.match(/\["content-sources", "Nguồn học liệu", "video"\]/g) || [];
  assert.equal(navHits.length, 2, "phải có mục điều hướng cho cả admin và giảng viên");
  assert.ok(main.includes("declaredRoles.includes(user.role)"));
  const admin = readFileSync(new URL("../js/modules/admin.js", import.meta.url), "utf8");
  const teacher = readFileSync(new URL("../js/modules/teacher.js", import.meta.url), "utf8");
  assert.ok(admin.includes('page === "content-sources"'), "admin phải route trước nhánh else");
  assert.ok(teacher.includes('"content-sources": contentSources'));
  const student = readFileSync(new URL("../js/learning/video.js", import.meta.url), "utf8");
  assert.ok(student.includes("applySourcePolicy(db.videoRecommendations, db)"));
});

test("Nhập feed, duyệt kênh và đồng bộ lại giữ kiểm duyệt trên thư viện sinh viên", async () => {
  const { importChannelFeed } = await import("../js/domain/content-sources.js");
  await api.init();
  const feed = { id: "UC" + "b".repeat(22), name: "Campus English", avatar: "", videos: [{ id: "abcdefghijk", title: "At the library" }] };
  const sync = () => api.transaction((state, put) => importChannelFeed(state, put, feed));
  const id = await sync();
  const list = () => applySourcePolicy(api.snapshot().videoRecommendations, api.snapshot()).channels;
  assert.ok(!list().some(channel => channel.name === feed.name));
  await api.save("contentSources", { id, status: "active", name: "Tiếng Anh thư viện" });
  assert.equal(list().find(channel => channel.youtubeChannelId === feed.id).videos[0][2], "https://www.youtube.com/watch?v=abcdefghijk");
  const item = api.snapshot().contentSourceItems.find(item => item.sourceId === id);
  await api.save("contentSourceItems", { id: item.id, status: "hidden" });
  assert.equal(await sync(), id);
  assert.equal(api.snapshot().contentSourceItems.filter(row => row.sourceId === id).length, 1);
  assert.ok(!list().some(channel => channel.youtubeChannelId === feed.id));
});
