import {configure,settings,stop as stopVoice} from "../services/speech.js";
import { $, esc, toast } from "../ui.js";

/** Timestamps for recorded audio are real. Web Speech advances by utterance,
 * and its clock is only an estimate because the browser controls the voice. */
export function mountPlayer(host, {
  text,
  audioUrl = "",
  fallbackUrl = "",
  label = "Bản đọc mô phỏng",
  lang = "en-US",
  speechParts,
  initialRate = audioUrl?1:settings().rate,
  initialLoop = false,
  allowLoop = false,
  onPart = () => {},
  onTime = () => {},
  onRateChange = () => {},
  onLoopChange = () => {},
} = {}) {
  const parts = (speechParts?.length ? speechParts : [text]).map((part) => String(part || ""));
  const fallbackPath = fallbackUrl || new URL("../../assets/audio/simulation.wav", import.meta.url).href;
  let rate = initialRate, looping = initialLoop && allowLoop;
  let mode = audioUrl ? "audio" : "speech";
  let part = 0, offset = 0, spokenOffset = 0, elapsed = 0;
  let interval, playing = false, disposed = false, speechToken = 0;

  host.innerHTML = `<div class="audio-panel">
    <div class="row between"><strong>${esc(label)}</strong><span class="badge">${audioUrl ? "Bản thu" : "Giọng tổng hợp"}</span></div>
    ${audioUrl ? `<audio data-audio preload="metadata" src="${esc(audioUrl)}"></audio>` : ""}
    <audio data-fallback preload="none" src="${esc(fallbackPath)}"></audio>
    <div class="audio-wave" aria-hidden="true">${Array.from({ length: 22 }, (_, i) =>
      `<i style="height:${12 + ((i * 13) % 34)}px;--wave-index:${i}"></i>`).join("")}</div>
    <div class="row">
      <button class="btn primary" type="button" data-play>Phát</button>
      <button class="btn" type="button" data-pause>Tạm dừng</button>
      <button class="btn" type="button" data-rewind>Lùi 5 giây</button>
      <label class="inline-select">Tốc độ<select data-rate aria-label="Tốc độ phát"><option value="0.75">0.75x</option><option value="1">1.0x</option><option value="1.25">1.25x</option></select></label>
      ${allowLoop ? '<button class="btn" type="button" data-loop aria-pressed="false">Lặp câu</button>' : ""}
      <button class="btn sm" type="button" data-fallback-play>Audio dự phòng</button>
    </div>
    <p class="small muted lf:tabular-nums" data-time></p><p class="small muted" data-player-note></p>
  </div>`;
  const panel = $(".audio-panel", host);
  const audio = $("[data-audio]", host);
  const fallback = $("[data-fallback]", host);
  const note = $("[data-player-note]", host);
  const speed = $("[data-rate]", host);
  const loopButton = $("[data-loop]", host);
  const playButton = $("[data-play]", host);
  const pauseButton = $("[data-pause]", host);
  const media = () => mode === "fallback" ? fallback : mode === "audio" ? audio : null;
  if(![...speed.options].some(o=>o.value===String(rate)))speed.add(new Option(rate+"x",String(rate)));
  speed.value = String(rate);
  const mainNote = audio ? "Điều khiển bản thu của bài." : "Thời gian và nút lùi của giọng tổng hợp là ước lượng.";
  note.textContent = mainNote;

  function setPlaying(next) {
    playing = next;
    panel.classList.toggle("is-playing", next);
    playButton.disabled = next;
    pauseButton.disabled = !next;
  }
  function time() {
    if (disposed) return;
    const active = media();
    $("[data-time]", host).textContent = active
      ? `${Math.floor(active.currentTime || 0)} / ${Number.isFinite(active.duration) ? Math.ceil(active.duration) : "…"} giây`
      : `Giọng tổng hợp · ${Math.floor(elapsed)} giây`;
    if (active === audio && audio) onTime(audio.currentTime);
  }
  function pause() {
    speechToken++;
    clearInterval(interval);
    audio?.pause();
    fallback.pause();
    if (mode === "speech" && playing) window.speechSynthesis?.cancel();
    if (mode === "speech") offset = spokenOffset;
    setPlaying(false);
  }
  function applyLoop() {
    loopButton?.setAttribute("aria-pressed", String(looping));
    if (audio) audio.loop = looping;
  }
  function playMedia(active) {
    active.playbackRate = rate;
    const token = ++speechToken;
    active.play().catch(() => {
      if (disposed || token !== speechToken) return;
      setPlaying(false);
      toast("Không phát được audio. Hãy thử lại hoặc xem transcript.", "error");
    });
  }
  function playFallback() {
    pause();
    mode = "fallback";
    note.textContent = fallbackUrl
      ? "Bản dự phòng chỉ đọc từ vựng."
      : "Bản dự phòng là âm không lời để thử điều khiển.";
    playMedia(fallback);
  }
  function playSpeech() {
    if (disposed) return;
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
      toast("Thiết bị chưa hỗ trợ đọc tiếng Anh. Bạn có thể xem transcript.", "error");
      return;
    }
    const source = parts[part];
    if (!source?.trim()) return;
    if (offset >= source.length) offset = 0;
    spokenOffset = offset;
    const token = ++speechToken;
    const base = offset;
    const utterance = new SpeechSynthesisUtterance(source.slice(base));
    if(lang.startsWith("en"))configure(utterance);
    else utterance.lang=lang;
    utterance.rate = rate;
    utterance.onstart = () => { if (token === speechToken) onPart(part); };
    utterance.onboundary = (event) => { if (token === speechToken) spokenOffset = base + event.charIndex; };
    utterance.onend = () => {
      if (token !== speechToken || disposed) return;
      clearInterval(interval);
      offset = spokenOffset = 0;
      if (!looping) part++;
      if (part < parts.length) {
        playSpeech();
      } else {
        part = 0;
        elapsed = 0;
        setPlaying(false);
        time();
      }
    };
    utterance.onerror = (event) => {
      if (token !== speechToken || disposed) return;
      clearInterval(interval);
      setPlaying(false);
      if (!["canceled", "interrupted"].includes(event.error))
        toast("Giọng tổng hợp chưa sẵn sàng. Hãy thử lại hoặc mở transcript.", "error");
    };
    setPlaying(true);
    const startedAt = performance.now() - elapsed * 1000;
    interval = setInterval(() => {
      elapsed = (performance.now() - startedAt) / 1000;
      time();
    }, 200);
    window.speechSynthesis.speak(utterance);
  }
  function play() {
    if (disposed || playing) return;
    stopVoice();
    if (mode === "fallback") {
      // Nút Phát luôn trở về bản chính, bản dự phòng có nút riêng.
      fallback.pause();
      mode = audio ? "audio" : "speech";
      note.textContent = mainNote;
      time();
    }
    const active = media();
    if (active) playMedia(active);
    else playSpeech();
  }
  playButton.onclick = play;
  pauseButton.onclick = pause;
  $("[data-fallback-play]", host).onclick = playFallback;
  $("[data-rewind]", host).onclick = () => {
    const active = media();
    if (active) active.currentTime = Math.max(0, active.currentTime - 5);
    else {
      const resume = playing;
      pause();
      offset = Math.max(0, offset - 55);
      elapsed = Math.max(0, elapsed - 5);
      if (resume) play();
    }
    time();
  };
  speed.onchange = () => {
    rate = Number(speed.value);
    onRateChange(rate);
    const active = media();
    if (active) active.playbackRate = rate;
    else if (playing) { pause(); play(); }
  };
  if (loopButton) loopButton.onclick = () => {
    looping = !looping;
    applyLoop();
    onLoopChange(looping);
  };
  for (const active of [audio, fallback].filter(Boolean)) {
    active.ontimeupdate = time;
    active.onplaying = () => { if (media() === active) setPlaying(true); };
    active.onpause = active.onended = () => { if (media() === active) setPlaying(false); };
    active.onerror = () => {
      if (disposed || media() !== active) return;
      setPlaying(false);
      note.textContent = "Không tải được audio. Bạn vẫn có thể mở transcript.";
    };
  }
  setPlaying(false);
  applyLoop();
  time();
  window.addEventListener("lf-stop-media",pause);
  return { play, stop: pause, dispose() { window.removeEventListener("lf-stop-media",pause); pause(); disposed = true; } };
}
