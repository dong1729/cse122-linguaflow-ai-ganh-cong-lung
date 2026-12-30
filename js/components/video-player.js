import { $, $$, esc } from "../ui.js";
import { activeSegment, mediaUrl, youtubeVideoId } from "../domain/video.js";
import { mountYouTubePlayer } from "./youtube-player.js";
import { transcriptWords } from "../domain/video-word-timing.js";
/** Native video currentTime is the only clock; no simulated playback timer. */
export function mountVideoPlayer(
  host,
  lesson,
  options = {},
) {
  const { onSample = () => {}, onPause = () => {}, position = 0 } = options;
  const source = mediaUrl(lesson.sourceUrl);
  const youtubeId = youtubeVideoId(source);
  if (youtubeId) return mountYouTubePlayer(host, lesson, youtubeId, options);
  const url = source.startsWith("assets/")
    ? new URL(`../../${source}`, import.meta.url).href
    : source;
  host.innerHTML = `<video class="lesson-video" controls playsinline preload="metadata" aria-label="${esc(lesson.title)}"><source src="${esc(url)}"></video><p class="video-media-state" role="status">Đang tải video…</p><div class="row video-controls"><button class="btn sm" data-previous>Câu trước</button><button class="btn sm" data-next>Câu tiếp</button><button class="btn sm" data-back>−5 giây</button><button class="btn sm" data-replay>Nghe lại câu</button><label>Tốc độ<select data-rate aria-label="Tốc độ video"><option value="0.5">0.5×</option><option value="0.75">0.75×</option><option value="1" selected>1×</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option></select></label><label><input type="checkbox" data-loop> Lặp câu</label><button class="btn sm" data-retry hidden>Thử tải lại</button></div>`;
  // Tệp mẫu được tải thành Blob để tua được cả trên máy chủ HTTP đơn giản.
  const controller = new AbortController();
  let objectUrl;
  if (source.startsWith("assets/")) {
    fetch(url, { signal: controller.signal }).then(response => {
      if (!response.ok) throw Error("Không tải được video");
      return response.blob();
    }).then(blob => {
      if (disposed) return;
      objectUrl = URL.createObjectURL(blob);
      $("source", host).src = objectUrl;
      video.load();
    }).catch(error => { if (error.name !== "AbortError" && !disposed) fail(); });
  }
  const video = $("video", host),
    status = $(".video-media-state", host);
  let selected = 0,
    last = -1,
    disposed = false;
  const emit = () => {
    if (!disposed) onSample(video);
  };
  video.onloadedmetadata = () => {
    status.textContent =
      Math.abs(video.duration - lesson.duration_sec) > 1.5
        ? "Video đã tải. Thời lượng thực khác khai báo; giảng viên cần kiểm tra lại mốc transcript."
        : "Video sẵn sàng. Bấm Phát để bắt đầu.";
    if (position > 0) video.currentTime = Math.min(position, video.duration);
  };
  video.onwaiting = () => {
    status.textContent = "Đang đệm video…";
  };
  video.onplaying = () => {
    status.textContent = "Đang phát";
    emit();
  };
  video.onpause = () => {
    status.textContent = "Đã tạm dừng";
    emit();
    onPause();
  };
  video.onseeking = () => {
    last = -1;
    emit();
  };
  video.ontimeupdate = () => {
    emit();
    const index = activeSegment(lesson.segments, video.currentTime);
    if (index >= 0) selected = index;
    if (
      $("[data-loop]", host).checked &&
      last >= 0 &&
      video.currentTime >= lesson.segments[last].end &&
      !video.seeking
    )
      { seek(last); return; }
    last = index;
    host.dispatchEvent(new CustomEvent("videocue", { detail: index }));
  };
  video.onended = () => {
    emit();
    onPause();
  };
  const fail = () => {
    status.textContent =
      "Không tải được video. Thử lại hoặc học thủ công bằng transcript/bài tập; không cộng thời gian xem giả.";
    $("[data-retry]", host).hidden = false;
  };
  video.onerror = fail;
  $("source", video).onerror = fail;
  const play = () =>
    video.play().catch(() => {
      status.textContent =
        "Chưa phát được. Bấm nút Phát trên video hoặc học bằng transcript.";
    });
  const seek = (index, autoplay = true) => {
    if (!lesson.segments[index]) return;
    selected = index;
    last = index;
    video.currentTime = lesson.segments[index].start;
    emit();
    if (autoplay) play();
  };
  $("[data-rate]", host).onchange = (e) =>
    (video.playbackRate = Number(e.target.value));
  $("[data-back]", host).onclick = () => {
    last = -1;
    video.currentTime = Math.max(0, video.currentTime - 5);
  };
  $("[data-previous]", host).onclick = () => seek(Math.max(0, selected - 1));
  $("[data-next]", host).onclick = () => seek(Math.min(lesson.segments.length - 1, selected + 1));
  $("[data-replay]", host).onclick = () => seek(selected);
  $("[data-retry]", host).onclick = () => {
    status.textContent = "Đang tải lại…";
    video.load();
  };
  return {
    video,
    seek,
    pause: () => video.pause(),
    dispose() {
      disposed = true;
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      video.onpause = null;
      video.ontimeupdate = null;
      video.onplaying = null;
      video.pause();
      video.removeAttribute("src");
      $("source", video)?.remove();
      video.load();
    },
  };
}
export function transcriptMarkup(lesson) {
  return lesson.segments
    .map(
      (s, i) => {
        let wordIndex = 0;
        return (
        `<article class="video-cue" data-cue="${i}"><button type="button" class="cue-time" data-seek="${i}" aria-label="Nghe câu ${i + 1}">${Math.floor(s.start / 60)}:${String(Math.floor(s.start % 60)).padStart(2, "0")}</button><div><p lang="en">${s.text
          .split(/([A-Za-z]+(?:['’-][A-Za-z]+)*)/g)
          .map((w) =>
            transcriptWords(w).length && w === transcriptWords(w)[0]
              ? `<button type="button" class="transcript-word" data-video-word="${esc(w)}" data-word-index="${wordIndex++}">${esc(w)}</button>`
              : esc(w),
          )
          .join(
            "",
          )}</p><p class="muted" lang="vi" data-translation>${esc(s.translation||"")}</p></div></article>`
        );
      },
    )
    .join("");
}
