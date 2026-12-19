import test from 'node:test';
import assert from 'node:assert/strict';
import { createSentenceRecorder } from '../js/domain/sentence-recorder.js';

// Fake browser boundaries only. Blob and Promises are real Node primitives.
function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

function namedError(name) {
  const error = new Error(name);
  error.name = name;
  return error;
}

// A virtual clock that can run on schedule or simulate a stalled event loop.
function fakeClock() {
  let time = 0, nextId = 0;
  const jobs = new Map();
  function drain(until, late) {
    while (true) {
      const due = Array.from(jobs.entries())
        .filter(([, job]) => job.at <= until)
        .sort((a, b) => a[1].at - b[1].at || a[0] - b[0])[0];
      if (!due) break;
      jobs.delete(due[0]);
      if (!late) time = Math.max(time, due[1].at);
      due[1].fn();
    }
    time = until;
  }
  return {
    now: () => time,
    setTimeout(fn, ms) { const id = nextId++; jobs.set(id, { at: time + ms, fn }); return id; },
    clearTimeout(id) { jobs.delete(id); },
    advance(ms) { drain(time + ms, false); },
    stall(ms) { time += ms; drain(time, true); },
    get size() { return jobs.size; }
  };
}

function fakeTrack(kind = 'audio') {
  const listeners = new Set();
  return {
    kind, readyState: 'live', stops: 0,
    stop() { this.stops++; this.readyState = 'ended'; },
    addEventListener(type, handler) { assert.equal(type, 'ended'); listeners.add(handler); },
    removeEventListener(type, handler) { assert.equal(type, 'ended'); listeners.delete(handler); },
    interrupt() { this.readyState = 'ended'; for (const fn of Array.from(listeners)) fn(); },
    get listeners() { return listeners.size; }
  };
}

function fakeStream(...tracks) {
  return { tracks, getTracks: () => tracks.slice(), getAudioTracks: () => tracks.filter(t => t.kind === 'audio') };
}

function fakeURL() {
  let serial = 0;
  const live = new Map(), revoked = [];
  return {
    live, revoked,
    createObjectURL(blob) { assert.ok(blob instanceof Blob); const url = 'blob:fake-' + ++serial; live.set(url, blob); return url; },
    revokeObjectURL(url) { revoked.push(url); live.delete(url); }
  };
}

function harness(config = {}) {
  const clock = fakeClock(), urls = fakeURL();
  const requests = [], streams = [], recorders = [], notifications = [];
  class FakeRecorder {
    static isTypeSupported(mime) {
      if (config.probeThrows) throw namedError('NotSupportedError');
      return (config.supported || ['audio/webm;codecs=opus']).includes(mime);
    }
    constructor(stream, options) {
      if (config.constructError) throw config.constructError;
      this.stream = stream;
      this.options = options;
      this.mimeType = config.actualMime || (options && options.mimeType) || 'audio/mp4';
      this.state = 'inactive';
      this.starts = 0;
      this.stops = 0;
      this.ondataavailable = null;
      this.onstop = null;
      this.onerror = null;
      recorders.push(this);
    }
    start() {
      this.starts++;
      if (config.startError) throw config.startError;
      this.state = 'recording';
      if (config.syncError && this.onerror) this.onerror({ error: namedError('UnknownError') });
    }
    stop() {
      this.stops++;
      if (config.stopError) throw config.stopError;
      assert.notEqual(this.state, 'inactive', 'Cannot stop an inactive native recorder');
      this.state = 'inactive';
      if (config.syncStop) this.finish();
    }
    data(text, type = this.mimeType) {
      if (this.ondataavailable) this.ondataavailable({ data: new Blob([text], { type }) });
    }
    finish(text = 'sample') {
      this.state = 'inactive';
      this.data(text);
      if (this.onstop) this.onstop();
    }
    fail(name = 'UnknownError') {
      this.state = 'inactive';
      if (this.onerror) this.onerror({ error: namedError(name) });
    }
  }
  if (config.noProbe) FakeRecorder.isTypeSupported = undefined;
  const mediaDevices = {
    getUserMedia(constraints) {
      requests.push(constraints);
      if (config.requestThrows) throw config.requestThrows;
      if (config.request) return config.request();
      const stream = fakeStream(fakeTrack());
      streams.push(stream);
      return Promise.resolve(stream);
    }
  };
  const recorder = createSentenceRecorder(Object.assign({
    mediaDevices, MediaRecorder: FakeRecorder, URL: urls,
    now: clock.now, setTimeout: clock.setTimeout, clearTimeout: clock.clearTimeout,
    maxDurationMs: 1000, tickMs: 100, finalizeTimeoutMs: 500,
    onChange(snapshot) {
      notifications.push(snapshot);
      if (config.onChange) config.onChange(snapshot);
    }
  }, config.options || {}));
  return { recorder, clock, urls, requests, streams, recorders, notifications };
}

function assertReleased(stream) {
  for (const track of stream.tracks) {
    assert.equal(track.readyState, 'ended');
    assert.equal(track.stops, 1, 'Every track should be stopped exactly once in the mock');
    assert.equal(track.listeners, 0);
  }
}

function assertClean(h) {
  for (const stream of h.streams) assertReleased(stream);
  assert.equal(h.clock.size, 0, 'No scheduled work after terminal state');
  for (const rec of h.recorders) {
    assert.equal(rec.ondataavailable, null);
    assert.equal(rec.onstop, null);
    assert.equal(rec.onerror, null);
  }
}

async function ready(h, text = 'sample') {
  await h.recorder.start();
  h.clock.advance(250);
  const pending = h.recorder.stop();
  h.recorders.at(-1).finish(text);
  const snapshot = await pending;
  assert.equal(snapshot.state, 'ready');
  return snapshot;
}

// Flush promise jobs, including the cleanup of a cancelled getUserMedia request.
async function flush() { await Promise.resolve(); await Promise.resolve(); }

test('idle is passive: constructing, querying and stopping never request a microphone', async () => {
  const h = harness();
  assert.deepEqual(h.recorder.getState(), { state: 'idle', elapsedMs: 0, blob: null, url: null, error: null });
  await h.recorder.stop();
  assert.equal(h.requests.length, 0);
  assert.equal(h.notifications.length, 0);
  assert.equal(h.clock.size, 0);
});

test('normal recording: audio only, real Blob, proper MIME, all lifecycle states and cleanup', async () => {
  const h = harness();
  const start = h.recorder.start();
  assert.equal(h.recorder.getState().state, 'requesting');
  assert.deepEqual(h.requests, [{ audio: true, video: false }]);
  assert.equal((await start).state, 'recording');
  assert.deepEqual(h.recorders[0].options, { mimeType: 'audio/webm;codecs=opus' });
  h.clock.advance(375);
  assert.equal(h.recorder.getState().elapsedMs, 375);
  const stop = h.recorder.stop();
  assert.equal(h.recorder.getState().state, 'stopping');
  assertReleased(h.streams[0]); // release immediately, before final data/stop
  h.recorders[0].finish('real blob bytes');
  const clip = await stop;
  assert.equal(clip.state, 'ready');
  assert.equal(clip.elapsedMs, 375);
  assert.ok(clip.blob instanceof Blob);
  assert.equal(await clip.blob.text(), 'real blob bytes');
  assert.equal(clip.blob.type, 'audio/webm;codecs=opus');
  assert.equal(h.urls.live.get(clip.url), clip.blob);
  assert.deepEqual([...new Set(h.notifications.map(s => s.state))], ['requesting', 'recording', 'stopping', 'ready']);
  assertClean(h);
});

test('progress ticks and getState do not create another recorder or request', async () => {
  const h = harness();
  await h.recorder.start();
  h.clock.advance(325);
  assert.deepEqual(h.notifications.filter(s => s.state === 'recording').map(s => s.elapsedMs), [0, 100, 200, 300]);
  assert.equal(h.recorder.getState().elapsedMs, 325);
  assert.equal(h.recorders.length, 1);
  assert.equal(h.requests.length, 1);
  h.recorder.dispose();
  assertClean(h);
});

test('multiple dataavailable chunks including final chunk are joined; empty chunks ignored', async () => {
  const h = harness();
  await h.recorder.start();
  h.recorders[0].data('a');
  h.recorders[0].data('');
  h.recorders[0].data('b');
  const stop = h.recorder.stop();
  h.recorders[0].finish('c');
  assert.equal(await (await stop).blob.text(), 'abc');
  assertClean(h);
});

test('actual recorded MIME takes priority over requested MIME', async () => {
  const h = harness({ actualMime: 'audio/mp4' });
  const clip = await ready(h);
  assert.equal(clip.blob.type, 'audio/mp4');
});

test('chooses later supported audio MIME', async () => {
  const h = harness({ supported: ['audio/ogg;codecs=opus'] });
  await h.recorder.start();
  assert.deepEqual(h.recorders[0].options, { mimeType: 'audio/ogg;codecs=opus' });
  h.recorder.dispose();
  assertClean(h);
});

for (const [label, config] of [
  ['no candidate supported', { supported: [] }],
  ['isTypeSupported unavailable', { noProbe: true }],
  ['isTypeSupported throws', { probeThrows: true }]
]) {
  test('uses browser-default constructor when ' + label, async () => {
    const h = harness(config);
    const clip = await ready(h);
    assert.equal(h.recorders[0].options, undefined);
    assert.equal(clip.blob.type, 'audio/mp4');
    assertClean(h);
  });
}

for (const [label, options] of [
  ['mediaDevices missing', { mediaDevices: null }],
  ['getUserMedia missing', { mediaDevices: {} }],
  ['MediaRecorder missing', { MediaRecorder: null }],
  ['Object URL unavailable', { URL: {} }]
]) {
  test('unsupported API: ' + label, async () => {
    const h = harness({ options });
    const result = await h.recorder.start();
    assert.equal(result.state, 'error');
    assert.equal(result.error.code, 'UNSUPPORTED');
    assert.ok(result.error.message.length > 10);
    assert.equal(h.requests.length, 0);
    assertClean(h);
  });
}

for (const [name, code] of [
  ['NotAllowedError', 'PERMISSION_DENIED'], ['SecurityError', 'PERMISSION_DENIED'],
  ['NotFoundError', 'DEVICE_NOT_FOUND'], ['NotReadableError', 'DEVICE_UNAVAILABLE'],
  ['AbortError', 'DEVICE_UNAVAILABLE'], ['UnknownError', 'MICROPHONE_ERROR']
]) {
  test('getUserMedia rejection: ' + name, async () => {
    const h = harness({ request: () => Promise.reject(namedError(name)) });
    const result = await h.recorder.start();
    assert.equal(result.state, 'error');
    assert.equal(result.error.code, code);
    assert.equal(result.error.name, name);
    assertClean(h);
  });
}

test('synchronous permission failure is handled without rejection', async () => {
  const h = harness({ requestThrows: namedError('NotAllowedError') });
  assert.equal((await h.recorder.start()).error.code, 'PERMISSION_DENIED');
  assertClean(h);
});

test('stream without a usable audio track fails safely', async () => {
  const h = harness({ request: () => Promise.resolve(fakeStream()) });
  assert.equal((await h.recorder.start()).error.code, 'DEVICE_NOT_FOUND');
  assert.equal(h.recorders.length, 0);
  assertClean(h);
});

test('already-ended track is rejected and released', async () => {
  const track = fakeTrack();
  track.readyState = 'ended';
  const stream = fakeStream(track);
  const h = harness({ request: () => Promise.resolve(stream) });
  assert.equal((await h.recorder.start()).error.code, 'DEVICE_NOT_FOUND');
  assertReleased(stream);
  assertClean(h);
});

test('unexpected video track is never recorded; every returned track released', async () => {
  const stream = fakeStream(fakeTrack(), fakeTrack('video'));
  const h = harness({ request: () => Promise.resolve(stream) });
  assert.equal((await h.recorder.start()).error.code, 'MICROPHONE_ERROR');
  assert.equal(h.recorders.length, 0);
  assertReleased(stream);
});

test('all audio tracks are released and listeners removed on normal stop', async () => {
  const stream = fakeStream(fakeTrack(), fakeTrack(), fakeTrack());
  const h = harness({ request: () => Promise.resolve(stream) });
  await ready(h);
  assertReleased(stream);
  assertClean(h);
});

test('constructor codec failure releases stream', async () => {
  const h = harness({ constructError: namedError('NotSupportedError') });
  assert.equal((await h.recorder.start()).error.code, 'RECORDER_CONSTRUCTION_FAILED');
  assertClean(h);
});

test('recorder start failure releases stream', async () => {
  const h = harness({ startError: namedError('InvalidStateError') });
  assert.equal((await h.recorder.start()).error.code, 'RECORDER_START_FAILED');
  assertClean(h);
});

test('synchronous error during start does not publish a recording snapshot', async () => {
  const h = harness({ syncError: true });
  assert.equal((await h.recorder.start()).error.code, 'RECORDER_ERROR');
  assert.equal(h.notifications.some(s => s.state === 'recording'), false);
  assertClean(h);
});

test('recorder error while recording clears timers and releases microphone', async () => {
  const h = harness();
  await h.recorder.start();
  h.recorders[0].fail();
  assert.equal(h.recorder.getState().error.code, 'RECORDER_ERROR');
  assertClean(h);
});

test('recorder error while stopping resolves pending stop and does not create preview', async () => {
  const h = harness();
  await h.recorder.start();
  const stopping = h.recorder.stop();
  h.recorders[0].fail();
  assert.equal((await stopping).error.code, 'RECORDER_ERROR');
  assert.equal(h.urls.live.size, 0);
  assertClean(h);
});

test('track interruption stops recorder, releases microphone and ignores obsolete events', async () => {
  const h = harness();
  await h.recorder.start();
  const stale = h.recorders[0].onstop;
  h.streams[0].tracks[0].interrupt();
  assert.equal(h.recorder.getState().error.code, 'TRACK_ENDED');
  stale();
  assert.equal(h.recorder.getState().error.code, 'TRACK_ENDED');
  assertClean(h);
});

test('unexpected native stop is not treated as a valid completed recording', async () => {
  const h = harness();
  await h.recorder.start();
  h.recorders[0].finish();
  assert.equal(h.recorder.getState().error.code, 'UNEXPECTED_STOP');
  assert.equal(h.urls.live.size, 0);
  assertClean(h);
});

test('recorder.stop throws: no microphone leak and stop resolves error', async () => {
  const h = harness({ stopError: namedError('InvalidStateError') });
  await h.recorder.start();
  assert.equal((await h.recorder.stop()).error.code, 'RECORDER_STOP_FAILED');
  assertClean(h);
});

test('empty recording fails with clear error rather than zero-byte preview', async () => {
  const h = harness();
  await h.recorder.start();
  const stop = h.recorder.stop();
  h.recorders[0].finish('');
  assert.equal((await stop).error.code, 'EMPTY_RECORDING');
  assert.equal(h.urls.live.size, 0);
  assertClean(h);
});

test('Object URL creation failure does not leak microphone or timers', async () => {
  const h = harness({ options: { URL: { createObjectURL() { throw new Error('URL failed'); }, revokeObjectURL() {} } } });
  await h.recorder.start();
  const stop = h.recorder.stop();
  h.recorders[0].finish();
  assert.equal((await stop).error.code, 'PREVIEW_FAILED');
  assertClean(h);
});

test('concurrent starts share one pending request, recording start is a no-op', async () => {
  const permission = deferred();
  const stream = fakeStream(fakeTrack());
  const h = harness({ request: () => permission.promise });
  const a = h.recorder.start(), b = h.recorder.start();
  assert.equal(a, b);
  assert.equal(h.requests.length, 1);
  permission.resolve(stream);
  assert.equal((await a).state, 'recording');
  assert.equal((await b).state, 'recording');
  assert.equal((await h.recorder.start()).state, 'recording');
  assert.equal(h.recorders.length, 1);
  h.recorder.dispose();
  assertReleased(stream);
  assertClean(h);
});

for (const action of ['stop', 'reset', 'dispose']) {
  test(action + ' during pending permission cancels immediately and releases late stream', async () => {
    const permission = deferred();
    const stream = fakeStream(fakeTrack(), fakeTrack());
    const h = harness({ request: () => permission.promise });
    const start = h.recorder.start();
    const snapshot = await h.recorder[action]();
    const expected = action === 'dispose' ? 'disposed' : 'idle';
    assert.equal(snapshot.state, expected);
    assert.equal((await start).state, expected); // no need to wait for browser permission
    permission.resolve(stream);
    await flush();
    assertReleased(stream);
    assert.equal(h.recorders.length, 0);
    assert.equal(h.recorder.getState().state, expected);
    assertClean(h);
  });
}

test('late denial after cancellation cannot replace idle state with error', async () => {
  const permission = deferred();
  const h = harness({ request: () => permission.promise });
  const start = h.recorder.start();
  h.recorder.reset();
  permission.reject(namedError('NotAllowedError'));
  await start;
  await flush();
  assert.equal(h.recorder.getState().state, 'idle');
  assertClean(h);
});

test('old permission resolution cannot replace or stop the new session', async () => {
  const first = deferred(), second = deferred();
  const firstStream = fakeStream(fakeTrack()), secondStream = fakeStream(fakeTrack());
  let n = 0;
  const h = harness({ request: () => (++n === 1 ? first.promise : second.promise) });
  const old = h.recorder.start();
  await h.recorder.stop();
  const current = h.recorder.start();
  second.resolve(secondStream);
  assert.equal((await current).state, 'recording');
  first.resolve(firstStream);
  await flush();
  assert.equal((await old).state, 'idle');
  assertReleased(firstStream);
  assert.equal(secondStream.tracks[0].readyState, 'live');
  assert.equal(h.recorder.getState().state, 'recording');
  assert.equal(h.recorders.length, 1);
  h.recorder.dispose();
  assertReleased(secondStream);
  assertClean(h);
});

test('double stop shares completion; start while stopping is a no-op', async () => {
  const h = harness();
  await h.recorder.start();
  const first = h.recorder.stop(), second = h.recorder.stop();
  assert.equal(first, second);
  assert.equal((await h.recorder.start()).state, 'stopping');
  assert.equal(h.requests.length, 1);
  h.recorders[0].finish();
  const clip = await first;
  assert.equal((await second).url, clip.url);
  assert.equal((await h.recorder.stop()).url, clip.url);
  assert.equal(h.recorders[0].stops, 1);
  assertClean(h);
});

test('synchronous stop/data mock still finalizes once', async () => {
  const h = harness({ syncStop: true });
  await h.recorder.start();
  assert.equal((await h.recorder.stop()).state, 'ready');
  assertClean(h);
});

test('configured short maximum automatically stops at deadline', async () => {
  const h = harness({ options: { maxDurationMs: 350, tickMs: 1000 } });
  await h.recorder.start();
  h.clock.advance(349);
  assert.equal(h.recorder.getState().state, 'recording');
  h.clock.advance(1);
  assert.equal(h.recorder.getState().state, 'stopping');
  assert.equal(h.recorder.getState().elapsedMs, 350);
  assertReleased(h.streams[0]);
  const pending = h.recorder.stop();
  h.recorders[0].finish();
  assert.equal((await pending).elapsedMs, 350);
  assertClean(h);
});

test('default maximum is 30000 ms', async () => {
  const h = harness({ options: { maxDurationMs: 30000, tickMs: 60000 } });
  // The harness normally uses a short duration; create a separate default instance.
  const clock = fakeClock();
  const engine = createSentenceRecorder({
    mediaDevices: { getUserMedia: () => Promise.resolve(fakeStream(fakeTrack())) },
    MediaRecorder: class {
      constructor() { this.state = 'inactive'; }
      start() { this.state = 'recording'; }
      stop() { this.state = 'inactive'; this.ondataavailable({ data: new Blob(['x']) }); this.onstop(); }
    },
    URL: h.urls, now: clock.now, setTimeout: clock.setTimeout, clearTimeout: clock.clearTimeout,
    tickMs: 60000
  });
  await engine.start();
  clock.advance(29999);
  assert.equal(engine.getState().state, 'recording');
  clock.advance(1);
  assert.equal(engine.getState().state, 'ready');
  assert.equal(engine.getState().elapsedMs, 30000);
  assert.equal(clock.size, 0);
  engine.dispose();
});

test('configuration cannot extend hard maximum beyond 30 seconds', async () => {
  const h = harness({ options: { maxDurationMs: 90000, tickMs: 90000 } });
  await h.recorder.start();
  h.clock.advance(30000);
  assert.equal(h.recorder.getState().state, 'stopping');
  assert.equal(h.recorder.getState().elapsedMs, 30000);
  h.recorders[0].finish();
  assert.equal(h.recorder.getState().state, 'ready');
  assertClean(h);
});

test('late timer after stalled event loop stops immediately and elapsed is capped', async () => {
  const h = harness({ options: { maxDurationMs: 100 } });
  await h.recorder.start();
  h.clock.stall(500);
  assert.equal(h.recorder.getState().state, 'stopping');
  assert.equal(h.recorder.getState().elapsedMs, 100);
  assertReleased(h.streams[0]);
  h.recorders[0].finish();
  assert.equal(h.recorder.getState().elapsedMs, 100);
  assertClean(h);
});

test('missing final stop event times out while microphone is already released', async () => {
  const h = harness();
  await h.recorder.start();
  const stop = h.recorder.stop();
  assertReleased(h.streams[0]);
  h.clock.advance(499);
  assert.equal(h.recorder.getState().state, 'stopping');
  h.clock.advance(1);
  assert.equal((await stop).error.code, 'STOP_TIMEOUT');
  assertClean(h);
});

test('reset and dispose revoke a ready preview; dispose is terminal and idempotent', async () => {
  const h = harness();
  const first = await ready(h);
  h.recorder.reset();
  assert.deepEqual(h.urls.revoked, [first.url]);
  assert.equal(h.recorder.getState().blob, null);
  const second = await ready(h);
  h.recorder.dispose();
  h.recorder.dispose();
  h.recorder.reset();
  await h.recorder.start();
  await h.recorder.stop();
  assert.equal(h.recorder.getState().state, 'disposed');
  assert.deepEqual(h.urls.revoked, [first.url, second.url]);
  assert.equal(h.urls.live.size, 0);
  assert.equal(h.requests.length, 2);
  assertClean(h);
});

test('previous clip survives pending request, recording and stopping until a valid replacement', async () => {
  const h = harness();
  const first = await ready(h, 'first');
  const start = h.recorder.start();
  assert.equal(h.recorder.getState().url, first.url);
  await start;
  assert.equal(h.recorder.getState().url, first.url);
  const stop = h.recorder.stop();
  assert.equal(h.recorder.getState().url, first.url);
  h.recorders[1].finish('second');
  const second = await stop;
  assert.notEqual(second.url, first.url);
  assert.equal(await second.blob.text(), 'second');
  assert.deepEqual(h.urls.revoked, [first.url]);
  assert.equal(h.urls.live.size, 1);
  assertClean(h);
});

test('failed re-record retains the previous blob URL', async () => {
  const h = harness();
  const first = await ready(h);
  await h.recorder.start();
  const stop = h.recorder.stop();
  h.recorders[1].finish('');
  const failed = await stop;
  assert.equal(failed.state, 'error');
  assert.equal(failed.url, first.url);
  assert.equal(failed.blob, first.blob);
  assert.equal(h.urls.revoked.length, 0);
  h.recorder.dispose();
  assert.deepEqual(h.urls.revoked, [first.url]);
  assertClean(h);
});

test('cancelled re-record pending permission restores prior ready clip', async () => {
  const permission = deferred();
  const oldStream = fakeStream(fakeTrack()), lateStream = fakeStream(fakeTrack());
  let n = 0;
  const h = harness({ request: () => ++n === 1 ? Promise.resolve(oldStream) : permission.promise });
  const first = await ready(h);
  const start = h.recorder.start();
  const restored = await h.recorder.stop();
  assert.equal(restored.state, 'ready');
  assert.equal(restored.url, first.url);
  assert.equal(restored.elapsedMs, first.elapsedMs);
  assert.equal((await start).url, first.url);
  permission.resolve(lateStream);
  await flush();
  assertReleased(oldStream);
  assertReleased(lateStream);
  assertClean(h);
});

for (const action of ['reset', 'dispose']) {
  test(action + ' while recording discards data, detaches handlers and stops tracks', async () => {
    const h = harness();
    await h.recorder.start();
    const rec = h.recorders[0];
    const staleData = rec.ondataavailable, staleStop = rec.onstop, staleError = rec.onerror;
    h.recorder[action]();
    staleData({ data: new Blob(['obsolete']) });
    staleStop();
    staleError({ error: namedError('UnknownError') });
    assert.equal(h.recorder.getState().state, action === 'reset' ? 'idle' : 'disposed');
    assert.equal(h.urls.live.size, 0);
    assertClean(h);
  });
  test(action + ' while stopping resolves pending stop and ignores late final data', async () => {
    const h = harness();
    await h.recorder.start();
    const pending = h.recorder.stop();
    const staleStop = h.recorders[0].onstop;
    h.recorder[action]();
    assert.equal((await pending).state, action === 'reset' ? 'idle' : 'disposed');
    staleStop();
    assert.equal(h.urls.live.size, 0);
    assertClean(h);
  });
}

test('obsolete recorder callbacks cannot alter new recording or its chunks', async () => {
  const h = harness();
  await h.recorder.start();
  const old = h.recorders[0];
  const data = old.ondataavailable, stop = old.onstop, error = old.onerror;
  h.recorder.reset();
  await h.recorder.start();
  data({ data: new Blob(['old bytes']) });
  stop();
  error({ error: namedError('UnknownError') });
  assert.equal(h.recorder.getState().state, 'recording');
  const pending = h.recorder.stop();
  h.recorders[1].finish('new bytes');
  assert.equal(await (await pending).blob.text(), 'new bytes');
  assertClean(h);
});

test('onChange throwing does not prevent capture, stop or cleanup', async () => {
  const h = harness({ onChange() { throw new Error('UI error'); } });
  await ready(h);
  h.recorder.dispose();
  assertClean(h);
  assert.equal(h.urls.live.size, 0);
});

test('reentrant reset in requesting notification never requests permission', async () => {
  let engine;
  const h = harness({ onChange(snapshot) { if (snapshot.state === 'requesting') engine.reset(); } });
  engine = h.recorder;
  assert.equal((await engine.start()).state, 'idle');
  assert.equal(h.requests.length, 0);
  assertClean(h);
});

test('reentrant dispose in stopping notification releases microphone and resolves stop', async () => {
  let engine;
  const h = harness({ onChange(snapshot) { if (snapshot.state === 'stopping') engine.dispose(); } });
  engine = h.recorder;
  await engine.start();
  assert.equal((await engine.stop()).state, 'disposed');
  assertClean(h);
});

test('invalid duration configuration fails before any permission request', () => {
  for (const value of [0, -1, NaN, Infinity, '30000', 0.5]) {
    assert.throws(() => createSentenceRecorder({ maxDurationMs: value }), RangeError);
  }
});

test('getState returns fresh state and error objects, not mutable internal state', async () => {
  const h = harness({ requestThrows: namedError('NotAllowedError') });
  const first = await h.recorder.start();
  first.state = 'ready';
  first.error.code = 'changed';
  const actual = h.recorder.getState();
  assert.equal(actual.state, 'error');
  assert.equal(actual.error.code, 'PERMISSION_DENIED');
});

test('microphone is already released when the controller receives stopping notification', async () => {
  let h;
  let seen = false;
  h = harness({ onChange(snapshot) {
    if (snapshot.state === 'stopping') {
      // Do not throw here: engine deliberately isolates onChange exceptions.
      seen = h.streams[0].tracks.every(track => track.readyState === 'ended');
    }
  } });
  await ready(h);
  assert.equal(seen, true);
  assertClean(h);
});

test('synchronous recorder finalization still notifies stopping before ready', async () => {
  const h = harness({ syncStop: true });
  await h.recorder.start();
  await h.recorder.stop();
  assert.deepEqual([...new Set(h.notifications.map(s => s.state))], ['requesting', 'recording', 'stopping', 'ready']);
  assertClean(h);
});
