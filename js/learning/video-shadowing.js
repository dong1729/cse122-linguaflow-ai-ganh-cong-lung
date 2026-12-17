import { createSentenceRecorder } from "../domain/sentence-recorder.js";
import { compareShadowingText } from "../domain/shadowing-feedback.js";
import { $, esc } from "../ui.js";

// Mỗi lần đổi câu/chế độ sẽ dispose controller này: audio chỉ tồn tại trong RAM.
export function mountVideoShadowing(host, { cue, player }) {
  let disposed = false;
  host.innerHTML = `<p lang="en">${esc(cue.text)}</p><p>${esc(cue.translation || "")}</p>
    <p>Nghe mẫu, nói theo và tự đối chiếu. Bản thu tạm tối đa 30 giây; không chấm điểm phát âm.</p>
    <div class="row"><button type="button" class="btn primary" data-record>Thu âm</button>
    <button type="button" class="btn" data-stop disabled>Dừng / Hủy</button>
    <button type="button" class="btn" data-reset disabled>Xóa bản thu</button></div>
    <p data-recorder-state role="status" aria-live="polite"></p>
    <audio data-recording controls hidden aria-label="Nghe lại bản thu của bạn"></audio>
    <div class="field"><label for="shadowing-typed">Gõ lại câu bạn vừa nói</label>
    <textarea id="shadowing-typed" data-shadowing-typed rows="3" maxlength="2000" placeholder="Nghe lại bản thu rồi gõ những gì bạn nghe được"></textarea></div>
    <button type="button" class="btn" data-shadowing-compare disabled>Đối chiếu văn bản</button>
    <p data-shadowing-feedback role="status" aria-live="polite">Phản hồi chỉ so khớp chữ bạn tự gõ, không chấm phát âm.</p>
    <details><summary>Luyện thủ công khi không có microphone</summary><p>Nghe câu mẫu, đọc theo, rồi so sánh nhịp và cách nhấn từ. Bạn vẫn có thể chuyển câu hoặc trở về phụ đề.</p></details>`;
  const audio = $("[data-recording]", host);
  const typed = $("[data-shadowing-typed]", host);
  const compare = $("[data-shadowing-compare]", host);
  const feedback = $("[data-shadowing-feedback]", host);
  typed.oninput = () => {
    compare.disabled = !typed.value.trim();
    feedback.textContent = "Phản hồi chỉ so khớp chữ bạn tự gõ, không chấm phát âm.";
  };
  compare.onclick = () => {
    try {
      const result = compareShadowingText(cue.text, typed.value);
      feedback.textContent = `Khớp văn bản ${result.textMatchPercent}% (${result.matchedWords}/${result.expectedWords} từ). `
        + `Thiếu ${result.missingWords}, khác ${result.differentWords}, thêm ${result.extraWords}. `
        + "Hãy nghe lại câu mẫu và bản thu để tự đánh giá phát âm.";
    } catch (error) {
      feedback.textContent = error.message;
    }
  };
  function clearAudio() { audio.pause(); audio.removeAttribute("src"); audio.load(); }
  function draw(snapshot) {
    if (disposed) return;
    const busy = ["requesting", "recording", "stopping"].includes(snapshot.state);
    const labels = { idle: "Sẵn sàng", requesting: "Đang xin quyền microphone", recording: "Đang thu âm", stopping: "Đang hoàn tất bản thu", ready: "Đã thu xong — nghe lại để tự đối chiếu", error: snapshot.error?.message };
    $("[data-recorder-state]", host).textContent = `${labels[snapshot.state] || ""} · ${Math.min(30, Math.floor(snapshot.elapsedMs / 1000))}/30 giây`;
    $("[data-record]", host).disabled = busy;
    $("[data-record]", host).textContent = snapshot.url ? "Thu lại" : "Thu âm";
    $("[data-stop]", host).disabled = !["requesting", "recording"].includes(snapshot.state);
    $("[data-reset]", host).disabled = busy || !snapshot.url;
    audio.hidden = busy || !snapshot.url;
    if (snapshot.url && audio.getAttribute("src") !== snapshot.url) {
      clearAudio(); audio.src = snapshot.url;
    } else if (!snapshot.url && audio.hasAttribute("src")) clearAudio();
  }
  const recorder = createSentenceRecorder({ onChange: draw });
  draw(recorder.getState());
  $("[data-record]", host).onclick = () => { player.pause(); audio.pause(); void recorder.start(); };
  $("[data-stop]", host).onclick = () => { void recorder.stop(); };
  $("[data-reset]", host).onclick = () => { clearAudio(); recorder.reset(); };
  audio.onplay = () => {
    if (["requesting", "recording", "stopping"].includes(recorder.getState().state)) audio.pause();
    player.pause();
  };
  function cancel() { player.pause(); clearAudio(); recorder.reset(); }
  const onVisibility = () => { if (document.hidden) cancel(); };
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("pagehide", cancel);
  return {
    beforeSample() { clearAudio(); recorder.reset(); },
    // Cả khi người học bấm Play trực tiếp trên YouTube/native player, tránh phát mẫu khi thu.
    onPlayerSample() {
      if (["requesting", "recording", "stopping"].includes(recorder.getState().state)) player.pause();
      if (!audio.paused && !player.video.paused) audio.pause();
    },
    dispose() {
      disposed = true; player.pause(); clearAudio(); recorder.dispose();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", cancel);
      audio.onplay = null;
      typed.oninput = null;
      compare.onclick = null;
    },
  };
}
