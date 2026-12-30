import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable } from "node:stream";
import { sharedStore } from "../backend/shared.js";

test("Bài nói: nháp riêng tư, giảng viên nghe và tua được sau khi nộp", async t => {
  const dir = await mkdtemp(join(tmpdir(), "lf-speaking-"));
  const store = sharedStore(dir);
  t.after(async () => {
    store.close();
    await rm(dir, { recursive: true, force: true });
  });
  const create = (name, role) => store.create({
    name, email: name + "@example.test", password: randomBytes(16).toString("hex")
  }, role);
  const teacher = await create("Instructor", "teacher");
  const student = await create("Speaker", "student");
  const peer = await create("Listener", "student");
  const courses = store.courses;
  courses.write(teacher, [{ entity: "assignments", values: {
    title: "Daily routine", type: "speaking", studentIds: [student.id, peer.id],
    dueAt: new Date(Date.now() + 86400000).toISOString()
  }}]);
  const assignmentId = courses.snapshot(student).assignments[0].id;
  const clip = await readFile(new URL("../assets/audio/word-routine.wav", import.meta.url));
  const request = Readable.from([clip]);
  request.headers = { "content-type": "audio/wav" };
  const audioMeta = await courses.speech.upload(request, student, assignmentId);
  // Mô phỏng yêu cầu của trình phát, kể cả khi tua đến một đoạn ngắn.
  function listen(user, range) {
    const response = {
      setHeader() {},
      writeHead(status, headers) { this.status = status; this.headers = headers; },
      end(data) { this.data = Buffer.from(data); }
    };
    courses.speech.serve({ method: "GET", headers: { range } }, response, user, audioMeta.fileId);
    return response;
  }
  const original = listen(student).data;
  assert.equal(original.toString("ascii", 0, 4), "RIFF");
  assert.ok(original.length > 16000);
  assert.throws(() => listen(teacher), { status: 404 });
  courses.write(student, [{ entity: "submissions", values: {
    assignmentId, audioMeta, text: "I am practising the English word routine."
  }}]);
  assert.throws(() => listen(peer), { status: 404 });
  const playback = listen(teacher);
  assert.equal(playback.status, 200);
  assert.equal(playback.headers["Content-Type"], "audio/wav");
  assert.deepEqual(playback.data, original);
  const part = listen(teacher, "bytes=512-1023");
  assert.equal(part.status, 206);
  assert.deepEqual(part.data, original.subarray(512, 1024));
});
