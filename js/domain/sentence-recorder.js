/**
 * LinguaFlow P4.1 - sentence recording engine (ES module, no dependencies).
 * Only start() requests the microphone. Call it from an explicit user action.
 * No DOM, playback, scoring, persistence, upload, or speech recognition.
 */
const HARD_MAX_MS = 30000;
const AUDIO_MIME_TYPES = [
  'audio/webm;codecs=opus',
  'audio/mp4',
  'audio/ogg;codecs=opus',
  'audio/webm',
  'audio/ogg'
];

function deferred() {
  let resolve;
  const promise = new Promise(function (done) { resolve = done; });
  return { promise, resolve };
}

function option(options, name, fallback) {
  return Object.prototype.hasOwnProperty.call(options, name) ? options[name] : fallback;
}

function positiveMilliseconds(value, name) {
  if (!Number.isFinite(value) || value < 1) {
    throw new RangeError(name + ' must be a finite number >= 1');
  }
  return Math.floor(value);
}

function failure(code, message, cause) {
  const info = { code, message };
  if (cause && typeof cause.name === 'string') info.name = cause.name;
  return info;
}

function microphoneFailure(cause) {
  const name = cause && cause.name;
  switch (name) {
    case 'NotAllowedError':
    case 'PermissionDeniedError':
    case 'SecurityError':
      return failure('PERMISSION_DENIED', 'Không được cấp quyền microphone. Hãy kiểm tra quyền của trang hoặc luyện nói thủ công.', cause);
    case 'NotFoundError':
    case 'DevicesNotFoundError':
    case 'OverconstrainedError':
      return failure('DEVICE_NOT_FOUND', 'Không tìm thấy microphone phù hợp. Hãy kết nối thiết bị hoặc luyện nói thủ công.', cause);
    case 'NotReadableError':
    case 'TrackStartError':
    case 'AbortError':
      return failure('DEVICE_UNAVAILABLE', 'Không thể sử dụng microphone. Thiết bị có thể đang bận hoặc đã ngắt kết nối.', cause);
    default:
      return failure('MICROPHONE_ERROR', 'Không thể mở microphone. Hãy kiểm tra thiết bị và quyền truy cập.', cause);
  }
}

function chooseMime(Recorder) {
  if (typeof Recorder.isTypeSupported !== 'function') return '';
  for (const mime of AUDIO_MIME_TYPES) {
    try {
      if (Recorder.isTypeSupported(mime)) return mime;
    } catch (ignore) {
      // A failed capability probe is not proof that recording is unsupported.
    }
  }
  return '';
}

function streamTracks(stream) {
  const tracks = new Set();
  if (!stream) return [];
  // getTracks() is the native API; getAudioTracks() also helps release a
  // partially supplied/invalid stream in failure paths.
  for (const method of ['getTracks', 'getAudioTracks']) {
    try {
      if (typeof stream[method] === 'function') {
        for (const track of stream[method]()) if (track) tracks.add(track);
      }
    } catch (ignore) { /* Keep any tracks already discovered. */ }
  }
  return Array.from(tracks);
}

function stopTracks(tracks) {
  for (const track of new Set(tracks)) {
    try { track.stop(); } catch (ignore) { /* Release every other track too. */ }
  }
}

/**
 * @param {Object} [options]
 * @returns {{start: Function, stop: Function, reset: Function, dispose: Function, getState: Function}}
 * start()/stop(): Promise<snapshot>; reset()/dispose()/getState(): snapshot.
 * Operational failures resolve with state=error, not rejected promises.
 * Invalid configuration throws synchronously.
 */
export function createSentenceRecorder(options = {}) {
  const devices = option(options, 'mediaDevices',
    typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined);
  const Recorder = option(options, 'MediaRecorder',
    typeof MediaRecorder !== 'undefined' ? MediaRecorder : undefined);
  const urlApi = option(options, 'URL', typeof URL !== 'undefined' ? URL : undefined);
  const BlobType = typeof Blob !== 'undefined' ? Blob : undefined;
  const now = option(options, 'now', function () {
    return typeof performance !== 'undefined' && typeof performance.now === 'function'
      ? performance.now() : Date.now();
  });
  const setTimer = option(options, 'setTimeout', function (fn, ms) { return setTimeout(fn, ms); });
  const clearTimer = option(options, 'clearTimeout', function (id) { clearTimeout(id); });
  const maxDurationMs = Math.min(HARD_MAX_MS,
    positiveMilliseconds(option(options, 'maxDurationMs', HARD_MAX_MS), 'maxDurationMs'));
  const tickMs = positiveMilliseconds(option(options, 'tickMs', 200), 'tickMs');
  // A broken recorder must not leave stop() pending forever. This timeout is
  // for final data delivery, not additional microphone recording time.
  const finalizeTimeoutMs = positiveMilliseconds(option(options, 'finalizeTimeoutMs', 5000), 'finalizeTimeoutMs');
  const onChange = option(options, 'onChange', function () {});
  for (const fn of [now, setTimer, clearTimer, onChange]) {
    if (typeof fn !== 'function') throw new TypeError('Clock, timers and onChange must be functions');
  }

  let state = 'idle';
  let elapsedMs = 0;
  let error = null;
  let preview = null; // Last successful clip; survives a failed re-record.
  let active = null;  // Object identity serves as a per-recording generation.

  function isCurrent(session) { return active === session && state !== 'disposed'; }

  function recordingElapsed(session) {
    if (!session || session.startedAt === null) return elapsedMs;
    return Math.min(maxDurationMs, Math.max(elapsedMs, Math.floor(now() - session.startedAt), 0));
  }

  function getState() {
    return {
      state,
      elapsedMs: state === 'recording' ? recordingElapsed(active) : elapsedMs,
      blob: preview ? preview.blob : null,
      url: preview ? preview.url : null,
      error: error ? Object.assign({}, error) : null
    };
  }

  function notify(snapshot = getState()) {
    // A consumer's rendering exception must never prevent microphone cleanup.
    try { onChange(snapshot); } catch (ignore) { /* Controller owns its UI errors. */ }
    return snapshot;
  }

  function clearSessionTimer(session, name) {
    if (session[name] !== null) {
      const id = session[name];
      session[name] = null;
      clearTimer(id);
    }
  }

  function clearRecordingTimers(session) {
    clearSessionTimer(session, 'deadline');
    clearSessionTimer(session, 'tick');
  }

  function releaseStream(session) {
    // Remove ended listeners BEFORE stopping tracks so self-cleanup never
    // looks like hardware failure, even with an unusual implementation.
    for (const item of session.trackListeners) {
      try { item.track.removeEventListener('ended', item.handler); } catch (ignore) {}
    }
    session.trackListeners = [];
    const tracks = session.tracks.concat(streamTracks(session.stream));
    session.tracks = [];
    session.stream = null;
    stopTracks(tracks);
  }

  function cleanup(session, abortRecorder) {
    clearRecordingTimers(session);
    clearSessionTimer(session, 'watchdog');
    const recorder = session.recorder;
    session.recorder = null;
    if (recorder) {
      recorder.ondataavailable = null;
      recorder.onstop = null;
      recorder.onerror = null;
      if (abortRecorder) {
        try { if (recorder.state !== 'inactive') recorder.stop(); } catch (ignore) {}
      }
    }
    releaseStream(session);
    session.chunks = [];
  }

  function revoke(clip) {
    if (!clip) return;
    try { urlApi.revokeObjectURL(clip.url); } catch (ignore) { /* Best effort on a broken API. */ }
  }

  function clearPreview() {
    const old = preview;
    preview = null;
    revoke(old);
  }

  function finish(session, nextState, nextElapsed, nextError, abortRecorder) {
    if (!isCurrent(session)) return getState();
    // Invalidate callbacks before releasing resources or notifying the UI.
    active = null;
    cleanup(session, abortRecorder);
    state = nextState;
    elapsedMs = nextElapsed;
    error = nextError;
    const snapshot = getState();
    session.started.resolve(snapshot);
    session.finished.resolve(snapshot);
    return notify(snapshot);
  }

  function fail(session, info) {
    if (!isCurrent(session)) return getState();
    const elapsed = state === 'recording' ? recordingElapsed(session) : elapsedMs;
    return finish(session, 'error', elapsed, info, true);
  }

  function cancelled(session) {
    return finish(session, preview ? 'ready' : 'idle', preview ? preview.elapsedMs : 0, null, true);
  }

  function completeRecording(session) {
    if (!isCurrent(session)) return;
    if (state !== 'stopping') {
      fail(session, failure('UNEXPECTED_STOP', 'Microphone hoặc bộ ghi âm đã dừng ngoài yêu cầu. Hãy thử thu lại.'));
      return;
    }
    try {
      // Native stop is preceded by the final dataavailable event. Keep all
      // nonempty chunks, including any data delivered before stop().
      const first = session.chunks[0];
      const mime = (first && first.type) || session.recorder.mimeType || session.mime || '';
      const blob = new BlobType(session.chunks, { type: mime });
      if (!blob.size) {
        fail(session, failure('EMPTY_RECORDING', 'Bản thu không có dữ liệu âm thanh. Hãy thu lại.'));
        return;
      }
      const url = urlApi.createObjectURL(blob);
      if (typeof url !== 'string' || !url) throw new Error('Invalid object URL');
      const old = preview;
      preview = { blob, url, elapsedMs };
      if (old && old.url !== url) revoke(old);
      finish(session, 'ready', elapsedMs, null, false);
    } catch (cause) {
      fail(session, failure('PREVIEW_FAILED', 'Không thể tạo bản nghe lại. Hãy thử thu âm lần nữa.', cause));
    }
  }

  function beginStop(session) {
    if (!isCurrent(session) || state !== 'recording') return;
    elapsedMs = recordingElapsed(session);
    state = 'stopping';
    clearRecordingTimers(session);
    session.watchdog = setTimer(function () {
      if (isCurrent(session) && state === 'stopping') {
        fail(session, failure('STOP_TIMEOUT', 'Bộ ghi âm không trả dữ liệu đúng hạn. Hãy thử lại.'));
      }
    }, finalizeTimeoutMs);
    // Stop capture before invoking potentially expensive controller rendering.
    // A synchronous stop event (e.g. a test double) is finalized below.
    session.issuingStop = true;
    try {
      session.recorder.stop();
    } catch (cause) {
      fail(session, failure('RECORDER_STOP_FAILED', 'Không thể dừng bộ ghi âm bình thường. Hãy thử lại.', cause));
    } finally {
      session.issuingStop = false;
      // Do not wait for a possibly delayed final event to turn off the mic.
      // The recorder's final data/stop handlers remain attached until finish.
      releaseStream(session);
    }
    if (!isCurrent(session) || state !== 'stopping') return;
    notify();
    if (isCurrent(session) && state === 'stopping' && session.stopEventReceived) {
      completeRecording(session);
    }
  }

  function scheduleTick(session) {
    const remaining = maxDurationMs - recordingElapsed(session);
    if (remaining <= 0) { beginStop(session); return; }
    session.tick = setTimer(function () {
      session.tick = null;
      if (!isCurrent(session) || state !== 'recording') return;
      elapsedMs = recordingElapsed(session);
      if (elapsedMs >= maxDurationMs) { beginStop(session); return; }
      notify();
      if (isCurrent(session) && state === 'recording') scheduleTick(session);
    }, Math.min(tickMs, remaining));
  }

  function attachRecorder(session, stream) {
    // A cancelled permission request cannot be aborted by getUserMedia.
    // Stop the returned stream even if another recording is already active.
    if (!isCurrent(session) || state !== 'requesting') {
      stopTracks(streamTracks(stream));
      return;
    }
    session.stream = stream;
    session.tracks = streamTracks(stream);
    const audio = session.tracks.filter(function (track) { return track.kind === 'audio'; });
    if (session.tracks.some(function (track) { return track.kind !== 'audio'; })) {
      fail(session, failure('MICROPHONE_ERROR', 'Luồng ghi âm có track không phải âm thanh. Đã hủy để bảo vệ quyền riêng tư.'));
      return;
    }
    if (!audio.length || audio.some(function (track) { return track.readyState === 'ended'; })) {
      fail(session, failure('DEVICE_NOT_FOUND', 'Không có track microphone đang hoạt động. Hãy kiểm tra thiết bị.'));
      return;
    }
    try {
      for (const track of session.tracks) {
        const handler = function () {
          if (isCurrent(session) && (state === 'requesting' || state === 'recording')) {
            fail(session, failure('TRACK_ENDED', 'Microphone đã bị ngắt hoặc quyền truy cập bị thu hồi. Hãy thử lại.'));
          }
        };
        session.trackListeners.push({ track, handler });
        track.addEventListener('ended', handler);
      }
      session.mime = chooseMime(Recorder);
      session.recorder = session.mime
        ? new Recorder(stream, { mimeType: session.mime })
        : new Recorder(stream); // Do not pass an unsupported mimeType.
    } catch (cause) {
      fail(session, failure('RECORDER_CONSTRUCTION_FAILED', 'Không thể khởi tạo bộ ghi âm hoặc codec. Hãy thử trình duyệt khác.', cause));
      return;
    }
    const recorder = session.recorder;
    recorder.ondataavailable = function (event) {
      if (!isCurrent(session) || (state !== 'recording' && state !== 'stopping')) return;
      if (event && event.data && event.data.size > 0) session.chunks.push(event.data);
    };
    recorder.onstop = function () {
      if (!isCurrent(session)) return;
      if (session.issuingStop) { session.stopEventReceived = true; return; }
      completeRecording(session);
    };
    recorder.onerror = function (event) {
      fail(session, failure('RECORDER_ERROR', 'Bộ ghi âm hoặc codec gặp lỗi. Hãy thử thu lại hoặc luyện thủ công.', event && event.error));
    };
    try {
      // Establish recording state before start(), guarding even synchronous
      // error callbacks from a test double. No recording notification yet.
      state = 'recording';
      session.startedAt = now();
      recorder.start();
      if (!isCurrent(session) || state !== 'recording') return;
      const remaining = maxDurationMs - recordingElapsed(session);
      session.deadline = setTimer(function () {
        session.deadline = null;
        beginStop(session);
      }, Math.max(0, remaining));
      if (remaining <= 0) { beginStop(session); return; }
      scheduleTick(session);
      if (!isCurrent(session) || state !== 'recording') return;
      const snapshot = getState();
      session.started.resolve(snapshot);
      notify(snapshot);
    } catch (cause) {
      fail(session, failure('RECORDER_START_FAILED', 'Không thể bắt đầu thu âm. Hãy kiểm tra microphone và codec.', cause));
    }
  }

  function start() {
    if (state === 'disposed' || state === 'recording' || state === 'stopping') {
      return Promise.resolve(getState());
    }
    if (state === 'requesting') return active.started.promise;
    elapsedMs = 0;
    error = null;
    if (!devices || typeof devices.getUserMedia !== 'function' || typeof Recorder !== 'function' ||
        typeof BlobType !== 'function' || !urlApi || typeof urlApi.createObjectURL !== 'function' ||
        typeof urlApi.revokeObjectURL !== 'function') {
      state = 'error';
      error = failure('UNSUPPORTED', 'Trình duyệt không hỗ trợ ghi âm trên trang này. Hãy dùng HTTPS/localhost, kiểm tra quyền hoặc luyện thủ công.');
      return Promise.resolve(notify());
    }
    const session = {
      started: deferred(), finished: deferred(), stream: null, tracks: [], trackListeners: [],
      recorder: null, mime: '', chunks: [], startedAt: null, deadline: null, tick: null, watchdog: null,
      issuingStop: false, stopEventReceived: false
    };
    active = session;
    state = 'requesting';
    notify();
    if (!isCurrent(session) || state !== 'requesting') return session.started.promise;
    try {
      const request = devices.getUserMedia({ audio: true, video: false });
      Promise.resolve(request).then(function (stream) {
        attachRecorder(session, stream);
      }, function (cause) {
        fail(session, microphoneFailure(cause));
      }).catch(function (cause) {
        // Covers unexpected setup errors without leaving an unhandled rejection.
        fail(session, failure('RECORDER_ERROR', 'Không thể chuẩn bị bộ ghi âm. Hãy thử lại.', cause));
      });
    } catch (cause) {
      fail(session, microphoneFailure(cause));
    }
    return session.started.promise;
  }

  function stop() {
    if (state === 'requesting') return Promise.resolve(cancelled(active));
    if (state === 'recording' || state === 'stopping') {
      const session = active;
      if (state === 'recording') beginStop(session);
      return session.finished.promise;
    }
    return Promise.resolve(getState());
  }

  function clear(nextState) {
    if (state === 'disposed') return getState();
    clearPreview();
    if (active) return finish(active, nextState, 0, null, true);
    state = nextState;
    elapsedMs = 0;
    error = null;
    return notify();
  }

  function reset() { return clear('idle'); }
  function dispose() { return clear('disposed'); }

  return { start, stop, reset, dispose, getState };
}
