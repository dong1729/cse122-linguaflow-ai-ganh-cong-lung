import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { VIDEO_CATALOG } from "../js/domain/video-catalog.js";
import {
  migrateVideos,
  validateVideo,
  mediaUrl,
  activeSegment,
  addWatchSample,
  saveVideoProgress,
  gradeVideo,
} from "../js/domain/video.js";
const seed = JSON.parse(
  await readFile(new URL("../assets/data/db.json", import.meta.url)),
);
test("Video migration is idempotent and retains learner data and edited catalog", () => {
  const db = { videoLessons: [], progressLogs: [{ id: 1 }] };
  migrateVideos(db);
  assert.equal(db.videoLessons.length, 3);
  db.videoLessons[0].title = "My edit";
  migrateVideos(db);
  assert.equal(db.videoLessons[0].title, "My edit");
  assert.equal(db.progressLogs.length, 1);
  const conflict = { videoLessons: [{ id: 1, title: "Other" }] };
  assert.throws(() => migrateVideos(conflict), /Trùng ID/);
});
test("Video author validation rejects unsafe source, invalid timeline and bad questions", () => {
  for (const l of VIDEO_CATALOG)
    assert.equal(validateVideo(l, seed).segments.length, 4);
  for (const source of [
    "javascript:alert(1)",
    "https://youtube.com/watch?v=abc",
    "assets/video/../../evil.mp4",
    "http://example.com/v.mp4",
    "https://user:secret@example.com/v.mp4",
  ])
    assert.throws(() => mediaUrl(source));
  const l = structuredClone(VIDEO_CATALOG[0]);
  l.segments[1].start = 0;
  assert.throws(() => validateVideo(l, seed), /chồng/);
  const q = structuredClone(VIDEO_CATALOG[0]);
  q.questions[0].answer = 9;
  assert.throws(() => validateVideo(q, seed), /index/);
  assert.equal(activeSegment(VIDEO_CATALOG[0].segments, -1), -1);
});
test("Real watch credit excludes seeks, paused samples, repeated seconds and large gaps", () => {
  let s = addWatchSample([], 0, 1.1, 1.1, 1, true);
  assert.deepEqual(s, [0]);
  assert.deepEqual(addWatchSample(s, 1.1, 25, 0.2, 1, true), s);
  assert.deepEqual(addWatchSample(s, 1.1, 2.2, 1.1, 1, false), s);
  assert.deepEqual(addWatchSample(s, 0, 1.1, 1.1, 1, true), s);
  assert.deepEqual(addWatchSample(s, 2, 8, 6, 1, true), s);
});
test("Progress accumulates once, separates students, requires watch + exercises, and rejects archive", () => {
  const db = {
    videoLessons: [structuredClone(VIDEO_CATALOG[0])],
    videoProgress: [],
    progressLogs: [],
  };
  const put = (name, data) => {
    db[name] ||= [];
    const index = db[name].findIndex((x) => x.id === data.id);
    const row = { ...data, id: data.id || db[name].length + 1 };
    index >= 0 ? (db[name][index] = row) : db[name].push(row);
    return row;
  };
  const seconds = Array.from(
    { length: Math.floor(db.videoLessons[0].duration_sec) },
    (_, i) => i,
  );
  const input = {
    studentId: 1,
    lessonId: 1,
    watchedSeconds: seconds,
    position: 10,
    day: "2026-12-02",
  };
  saveVideoProgress(db, put, input);
  assert.equal(db.videoProgress[0].status, "in_progress");
  const minutes = db.progressLogs[0].minutes;
  saveVideoProgress(db, put, { ...input, exercise: { correct: 2, total: 2 } });
  assert.equal(db.videoProgress[0].status, "completed");
  assert.equal(db.progressLogs[0].minutes, minutes);
  assert.equal(db.progressLogs.length, 1);
  saveVideoProgress(db, put, {
    ...input,
    studentId: 2,
    watchedSeconds: [0, 1],
  });
  assert.equal(db.videoProgress.length, 2);
  db.videoLessons[0].status = "archived";
  assert.throws(() => saveVideoProgress(db, put, input), /lưu trữ/);
});
test("Video quiz validates completeness and normalizes dictation answer", () => {
  const lesson = VIDEO_CATALOG[0];
  assert.throws(() => gradeVideo(lesson, {}));
  assert.equal(
    gradeVideo(lesson, { 1: lesson.questions[0].answer, 2: " ROUTINE. " })
      .correct,
    2,
  );
});
test("YouTube watch, share, Shorts and embed links normalize to one video", () => {
  const id = "M7lc1UVf-VE";
  const canonical = `https://www.youtube.com/watch?v=${id}`;
  for (const url of [
    `${canonical}&list=example&t=30`,
    `https://youtu.be/${id}?si=example`,
    `https://m.youtube.com/shorts/${id}`,
    `https://www.youtube.com/embed/${id}`,
  ]) {
    const lesson = { ...VIDEO_CATALOG[0], sourceUrl: url };
    assert.equal(validateVideo(lesson, seed).sourceUrl, canonical);
  }
  for (const url of [
    `http://youtu.be/${id}`,
    `https://youtu.be.evil.example/${id}`,
    `https://user@youtu.be/${id}`,
    "https://www.youtube.com/playlist?list=example",
  ]) assert.throws(() => mediaUrl(url));
});
test("Mock API video save persists, archive preserves progress, delete is guarded, and failure is atomic", async () => {
  const map = new Map();
  globalThis.localStorage = {
    getItem: (k) => map.get(k) || null,
    setItem: (k, v) => map.set(k, v),
    removeItem: (k) => map.delete(k),
  };
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => structuredClone(seed),
  });
  const { api } = await import("../js/api.js");
  await api.init();
  const created = await api.save("videoLessons", validateVideo({
    ...structuredClone(seed.videoLessons[0]),
    id: undefined,
    title: "Teacher draft",
    sourceUrl: "https://youtu.be/M7lc1UVf-VE",
    status: "draft",
  }, seed));
  await api.save("videoLessons", { id: created.id, status: "active" });
  await api.transaction((db, put) =>
    saveVideoProgress(db, put, {
      studentId: 1,
      lessonId: created.id,
      watchedSeconds: [0, 1],
      position: 2,
      day: "2026-12-02",
    }),
  );
  api.reload();
  assert.equal(api.snapshot().videoLessons.find(lesson => lesson.id === created.id).sourceUrl,
    "https://www.youtube.com/watch?v=M7lc1UVf-VE");
  assert.equal(api.snapshot().videoProgress.length, 1);
  await assert.rejects(() => api.remove("videoLessons", created.id), /lưu trữ/);
  await api.save("videoLessons", { id: created.id, status: "archived" });
  assert.equal(api.snapshot().videoProgress.length, 1);
  const before = api.snapshot();
  api.simulateError();
  await assert.rejects(() =>
    api.save("videoLessons", { id: created.id, title: "Failed write" }),
  );
  assert.deepEqual(api.snapshot(), before);
});

test("YouTube adapter emits the playback clock, seeks and handles blocked embeds", async () => {
  const nodes = new Map();
  const host = {
    querySelector(selector) {
      if (!nodes.has(selector)) nodes.set(selector, { replaceChildren() {} });
      return nodes.get(selector);
    },
    dispatchEvent(event) { this.cue = event.detail; },
  };
  let embedded;
  class Player {
    constructor(target, config) {
      this.events = config.events;
      this.time = 0;
      this.state = 1;
      embedded = this;
    }
    getIframe() { return { classList: { add() {} } }; }
    getCurrentTime() { return this.time; }
    getPlayerState() { return this.state; }
    getPlaybackRate() { return 1; }
    getDuration() { return VIDEO_CATALOG[0].duration_sec; }
    seekTo(time) { this.time = time; }
    playVideo() { this.state = 1; }
    destroy() { this.destroyed = true; }
  }
  globalThis.window = { YT: { Player } };
  globalThis.location = { origin: "http://localhost:5179" };
  globalThis.document = { createElement: () => ({}) };
  const { mountYouTubePlayer } = await import("../js/components/youtube-player.js");
  const samples = [];
  const lesson = VIDEO_CATALOG[0];
  let pauses = 0;
  const player = mountYouTubePlayer(host, lesson, "M7lc1UVf-VE", {
    onSample: (sample) => samples.push({ ...sample }),
    onPause: () => pauses++,
  });
  try {
    await Promise.resolve();
    embedded.events.onReady({ target: embedded });
    player.seek(2);
    assert.equal(samples.at(-1).seeking, true);
    embedded.events.onStateChange({ target: embedded, data: 1 });
    assert.equal(player.video.currentTime, lesson.segments[2].start);
    assert.equal(host.cue, 2);
    embedded.state = 2;
    embedded.events.onStateChange({ target: embedded, data: 2 });
    assert.equal(pauses, 1);
    embedded.events.onError({ target: embedded, data: 101 });
    assert.equal(embedded.destroyed, true);
    assert.equal(host.querySelector("[data-retry]").hidden, false);
    assert.match(host.querySelector(".video-media-state").textContent, /transcript/);
  } finally {
    player.dispose();
    delete globalThis.window;
    delete globalThis.location;
    delete globalThis.document;
  }
});
test("Editing a video keeps its archived topic but cannot pick another archived one", () => {
  const db = { topics: [{ id: 1, status: "active" }, { id: 2, status: "archived" }, { id: 3, status: "archived" }] };
  const lesson = { ...VIDEO_CATALOG[0], topicId: 2 };
  assert.equal(validateVideo(lesson, db, 2).topicId, 2);
  assert.throws(() => validateVideo(lesson, db), /chủ đề/);
  assert.throws(() => validateVideo({ ...lesson, topicId: 3 }, db, 2), /chủ đề/);
});

test("sửa bài video giữ mã các câu còn lại, câu mới nhận mã chưa dùng", () => {
  const lesson = structuredClone(seed.videoLessons[0]);
  const [first, ...rest] = lesson.segments;
  lesson.segments = [{ ...first, id: crypto.randomUUID(), text: "A new first line." }, ...rest];
  const ids = validateVideo(lesson, seed).segments.map((s) => s.id);
  assert.deepEqual(ids, [5, 2, 3, 4]);
});
