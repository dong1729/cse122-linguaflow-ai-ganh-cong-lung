import { mountVietnamese, vietnameseStatus } from "./video-vietnamese.js";
import { transcriptMarkup } from "../components/video-player.js";
import { approximateWordIndex } from "../domain/video-word-timing.js";
import { mountTranscriptSearch } from "./video-transcript-search.js";
import { $, $$, icon, toast } from "../ui.js";

// Chỉ cuộn danh sách câu. Tiêu đề, tìm kiếm và các thẻ luyện tập luôn nằm ngoài vùng này.
export function transcriptView(lesson) {
  return `<div class="video-transcript" id="video-transcript">
    <div class="transcript-head">
      <div class="row between"><strong>Phụ đề <small data-line-count></small></strong>
        <div class="row transcript-tools">
        <label class="inline-check"><input type="checkbox" id="video-autoscroll" checked> Tự cuộn</label>
        <button type="button" class="btn sm" data-follow-playing hidden>Về câu đang phát</button>
        <button type="button" class="btn sm" id="toggle-video-translation" aria-pressed="true" ${lesson.segments.some((s) => s.translation) ? "" : "hidden"}>Ẩn bản dịch</button>
        <button type="button" class="icon-btn" data-find aria-label="Tìm câu trong phụ đề" aria-expanded="false" aria-controls="cue-search">${icon("search")}</button></div>
      </div>
      ${vietnameseStatus}
      <div class="video-transcript-search" id="cue-search" hidden>
        <input aria-label="Tìm câu trong phụ đề" data-transcript-search type="search" maxlength="80" placeholder="Tìm câu trong bài">
        <button type="button" class="btn sm" data-search-previous aria-label="Câu khớp trước" disabled>↑</button>
        <button type="button" class="btn sm" data-search-next aria-label="Câu khớp tiếp" disabled>↓</button>
        <span class="small muted" data-search-status role="status"></span>
      </div>
    </div>
    <div class="cue-window" tabindex="0" role="region" aria-label="Các câu phụ đề">${transcriptMarkup(lesson)}</div>
  </div>`;
}
export function revealCue(box, cue) {
  if (!box?.clientHeight || !cue) return;
  const offset = cue.getBoundingClientRect().top - box.getBoundingClientRect().top;
  const free = box.clientHeight - cue.offsetHeight;
  box.scrollTop += offset - Math.max(0, free * 0.4);
}
export function bindTranscript({ root, lesson, player, wordCard, onSelect, cueTime }) {
  const transcript = $("#video-transcript", root),
    box = $(".cue-window", transcript);
  const follow = $("#video-autoscroll", transcript),
    count = $("[data-line-count]", transcript);
  const lines = $$("[data-cue]", box),
    videoHost = $("#video-player", root);
  const finder = $("[data-find]", transcript),
    form = $("#cue-search", transcript);
  let current = -1,
    spoken;
  const center = () => {
    if (follow.checked && !transcript.hidden) revealCue(box, lines[current]);
  };
  function show(n) {
    if (current !== n) {
      lines[current]?.classList.remove("current");
      lines[current]?.removeAttribute("aria-current");
      current = n;
      lines[n]?.classList.add("current");
      lines[n]?.setAttribute("aria-current", "true");
      count.textContent = `${n < 0 ? "–" : n + 1} / ${lines.length}`;
      center();
    }
    const index = approximateWordIndex(lesson.segments[n], player.video.currentTime);
    const word = index >= 0 && lines[n] ? $('[data-word-index="' + index + '"]', lines[n]) : null;
    if (word !== spoken) {
      spoken?.classList.remove("speaking-word");
      word?.classList.add("speaking-word");
      spoken = word;
    }
  }
  count.textContent = `${lines.length} câu`;
  const selected = lesson.segments.findIndex(s => s.start === cueTime);
  if (selected !== -1) show(selected);
  const onCue = e => show(e.detail);
  videoHost.addEventListener("videocue", onCue);
  const resume = $("[data-follow-playing]", transcript);
  function changeFollow(enabled) {
    follow.checked = enabled;
    follow.closest("label").hidden = !enabled;
    resume.hidden = enabled;
    if (enabled) center();
  }
  function pauseFollow() {
    if (follow.checked && box.scrollHeight > box.clientHeight) changeFollow(false);
  }
  follow.onchange = () => changeFollow(follow.checked);
  resume.onclick = () => {
    changeFollow(true);
    follow.focus({ preventScroll: true });
  };
  box.onwheel = e => { if (e.deltaY) pauseFollow(); };
  box.ontouchmove = pauseFollow;
  box.onkeydown = e => {
    if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End"].includes(e.key)) pauseFollow();
  };
  const resize = new ResizeObserver(center);
  resize.observe(box);
  mountTranscriptSearch(transcript, lesson, player, line => {
    onSelect?.(Number(line.dataset.cue));
    revealCue(box, line);
  });
  finder.onclick = () => {
    form.hidden = !form.hidden;
    finder.setAttribute("aria-expanded", String(!form.hidden));
    if (!form.hidden) $("input", form).focus();
    else {
      const input = $("input", form);
      input.value = "";
      input.dispatchEvent(new Event("input"));
      finder.focus();
    }
    center();
  };
  form.onkeydown = (e) => {
    if (e.key === "Escape") finder.click();
  };
  box.onclick = (e) => {
    const line = e.target.closest("[data-cue]");
    if (!line || window.getSelection()?.toString().trim()) return;
    const button = e.target.closest("[data-video-word]");
    const index = Number(line.dataset.cue);
    if (!button) {
      onSelect?.(index);
      player.seek(index);
    }
    if (button) {
      try {
        onSelect?.(index);
        player.pause();
        wordCard.open(button.dataset.videoWord, button.closest("p").textContent,
          lesson.segments[index]?.start);
      } catch (error) {
        toast(error.message);
      }
    }
  };
  const toggle=$("#toggle-video-translation",transcript);
  const translations=mountVietnamese($(".vi-caption-status",transcript),()=>lesson.segments.map((segment,i)=>({
    get text(){return segment.text},
    get translation(){return segment.translation},
    apply(vi){
      segment.translation=vi;
      const line=$("[data-translation]",lines[i]);
      line.textContent=vi;
      line.hidden=toggle.getAttribute("aria-pressed")!=="true";
      line.title="Bản dịch tự động";
      toggle.hidden=false;
    }
  })),()=>{
    const query=$("[data-transcript-search]",form);
    if(query.value)query.dispatchEvent(new Event("input"));
    center();
  });
  toggle.onclick = (e) => {
    const b = e.currentTarget,
      visible = b.getAttribute("aria-pressed") !== "true";
    b.setAttribute("aria-pressed", String(visible));
    b.textContent = visible ? "Ẩn bản dịch" : "Hiện bản dịch";
    $$("[data-translation]", box).forEach((p) => (p.hidden = !visible));
    center();
  };
  return () => {
    translations.stop();
    resize.disconnect();
    videoHost.removeEventListener("videocue", onCue);
  };
}
