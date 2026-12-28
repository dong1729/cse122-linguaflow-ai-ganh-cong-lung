import { $, esc } from "../ui.js";
import { activeSegment } from "../domain/video.js";

let apiRequest;
function loadYouTubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (apiRequest) return apiRequest;
  apiRequest = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    const fail = () => {
      clearTimeout(timeout);
      script.remove();
      reject(new Error("Không kết nối được với YouTube."));
    };
    const timeout = setTimeout(fail, 12000);
    script.onerror = fail;
    window.onYouTubeIframeAPIReady = () => {
      clearTimeout(timeout);
      resolve(window.YT);
    };
    document.head.append(script);
  }).catch(error => {
    apiRequest = undefined;
    throw error;
  });
  return apiRequest;
}

export function mountYouTubePlayer(
  host, lesson, id, { position = 0, onSample = () => {}, onPause = () => {} } = {},
) {
  host.innerHTML = `<div data-embed></div>
    <p class="video-media-state" role="status">Đang tải YouTube…</p>
    <div class="row video-controls">
      <fieldset data-controls disabled>
        <legend>Điều khiển theo câu</legend>
        <button class="btn sm" data-previous>Câu trước</button><button class="btn sm" data-next>Câu tiếp</button><label>Tốc độ<select data-rate aria-label="Tốc độ video"></select></label><button class="btn sm" data-back>−5 giây</button>
        <button class="btn sm" data-replay>Nghe lại câu</button>
        <label><input type="checkbox" data-loop> Lặp câu</label>
      </fieldset>
      <button class="btn sm" data-retry hidden>Thử tải lại</button>
      <a href="https://www.youtube.com/watch?v=${esc(id)}" target="_blank" rel="noopener noreferrer">Mở trên YouTube</a>
    </div>`;
  const status = $(".video-media-state", host);
  const retry = $("[data-retry]", host);
  const controls = $("[data-controls]", host);
  let player, timer, readyTimeout, pendingSeek;
  let ready = false;
  let disposed = false;
  let selected = -1;
  let previousCue = -1;
  let durationChecked = false;
  // Cùng giao diện mẫu phát như video MP4 để dùng lại cách tính tiến độ.
  const video = { currentTime: position, playbackRate: 1, paused: true, seeking: false, ended: false };

  function jump(time, play) {
    if (!ready) return;
    previousCue = -1;
    pendingSeek = { from: video.currentTime, time, until: performance.now() + 2000 };
    video.seeking = true;
    onSample(video);
    player.seekTo(time, true);
    if (play) player.playVideo();
  }

  function sample() {
    if (!ready) return;
    const time = player.getCurrentTime();
    if (!Number.isFinite(time)) return;
    if (pendingSeek) {
      if (performance.now() < pendingSeek.until &&
          Math.abs(time - pendingSeek.from) < 0.05 &&
          Math.abs(time - pendingSeek.time) >= 0.5) return;
      pendingSeek = undefined;
    }
    const state = player.getPlayerState();
    Object.assign(video, {
      currentTime: time,
      paused: state !== 1,
      ended: state === 0,
      playbackRate: player.getPlaybackRate() || 1,
    });
    onSample(video);
    video.seeking = false;
    const cue = activeSegment(lesson.segments, time);
    if (cue >= 0) selected = cue;
    host.dispatchEvent(new CustomEvent("videocue", { detail: cue }));
    if ($("[data-loop]", host).checked && previousCue >= 0 &&
        time >= lesson.segments[previousCue].end && (!video.paused || video.ended)) {
      jump(lesson.segments[previousCue].start, true);
      return;
    }
    previousCue = cue;
  }

  function stop() {
    clearTimeout(readyTimeout);
    clearInterval(timer);
    const previous = player;
    player = undefined;
    ready = false;
    previous?.destroy();
    pendingSeek = undefined;
    controls.disabled = true;
  }

  function fail(message) {
    stop();
    status.textContent = `${message} Bạn vẫn có thể học bằng transcript và bài tập.`;
    retry.hidden = false;
  }

  async function start() {
    retry.hidden = true;
    status.textContent = "Đang tải YouTube…";
    try {
      const api = await loadYouTubeApi();
      if (disposed) return;
      const target = document.createElement("div");
      $("[data-embed]", host).replaceChildren(target);
      readyTimeout = setTimeout(() => fail("YouTube mất quá nhiều thời gian để tải."), 12000);
      player = new api.Player(target, {
        videoId: id,
        playerVars: { playsinline: 1, origin: location.origin, start: Math.floor(video.currentTime) },
        events: {
          onReady(event) {
            clearTimeout(readyTimeout);
            const iframe = event.target.getIframe();
            iframe.title = lesson.title;
            iframe.classList.add("lesson-video");
            ready = true;
            controls.disabled = !lesson.segments.length;
            const rate = $("[data-rate]", host);
            rate.replaceChildren(...(event.target.getAvailablePlaybackRates?.() || [1]).map(value => {
              const option = document.createElement("option");
              option.value = value;
              option.textContent = value + "×";
              option.selected = value === 1;
              return option;
            }));
            status.textContent = lesson.segments.length
              ? "Video sẵn sàng. Bấm Phát để bắt đầu."
              : "Video sẵn sàng. Thêm transcript để bật điều khiển theo câu.";
            timer = setInterval(sample, 250);
          },
          onStateChange(event) {
            if (!ready || event.target !== player) return;
            sample();
            if (event.data === 2 || event.data === 0) onPause();
            const duration = player.getDuration();
            if (!durationChecked && duration > 0 && lesson.duration_sec > 0) {
              durationChecked = true;
              // Imported lessons end at the last caption. Closing music can last several more seconds.
              const mismatch = lesson.studio
                ? (lesson.segments.at(-1)?.end ?? 0) > duration + 1.5
                : Math.abs(duration - lesson.duration_sec) > 1.5;
              if (mismatch)
                status.textContent = "Thời lượng YouTube khác thời lượng khai báo. Hãy kiểm tra mốc transcript.";
              else status.textContent = "Có thể đổi tốc độ trong cài đặt của trình phát YouTube.";
            }
          },
          onError(event) {
            if (!disposed && event.target === player)
              fail(`YouTube không phát được video này (mã ${event.data}).`);
          },
        },
      });
    } catch (error) {
      if (!disposed) fail(error.message);
    }
  }

  const seek = (index, autoplay = true) => {
    if (!ready || !lesson.segments[index]) return;
    selected = index;
    jump(lesson.segments[index].start, autoplay);
  };
  $("[data-back]", host).onclick = () => jump(Math.max(0, video.currentTime - 5), false);
  $("[data-replay]", host).onclick = () => seek(Math.max(0, selected));
  $("[data-previous]", host).onclick = () => seek(Math.max(0, selected - 1));
  $("[data-next]", host).onclick = () => seek(Math.min(lesson.segments.length - 1, selected + 1));
  $("[data-rate]", host).onchange = event => {
    if (ready) player.setPlaybackRate(Number(event.target.value));
  };
  retry.onclick = start;
  start();
  return { video, seek, pause() { if (ready) player.pauseVideo(); }, dispose() { disposed = true; stop(); } };
}
