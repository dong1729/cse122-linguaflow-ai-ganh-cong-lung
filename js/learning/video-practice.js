import { mountVideoShadowing } from "./video-shadowing.js";
import { mergePractice, practiceKey } from "../domain/practice-state.js";
import { $, $$, esc, toast } from "../ui.js";
import { normalizeTokens, alignDictation, makeCloze, gradeCloze, hintCloze } from "../domain/video-exercises.js";

// Mỗi bài tập có khóa theo ID và nội dung câu để kết quả cũ không gắn nhầm câu đã sửa.
export function mountVideoPractice(host, { api, user, lesson, player, transcript, cueTime, wordCard, onSaved }) {
  let pending = null;
  const unsaved = new Map();
  let saveError = "";
  let sampleEnd = null, shadowing = null;
  let mode = "transcript", index = 0, disposed = false;
  const records = api.snapshot().videoProgress.find(p => p.studentId === user.id && p.lessonId === lesson.id);
  mode = ["transcript", "dictation", "cloze", "shadowing"].includes(records?.practiceMode) ? records.practiceMode : mode;
  index = Math.max(0, lesson.segments.findIndex(s => String(s.id) === records?.practiceCue));
  const requested = lesson.segments.findIndex(s => s.start === cueTime);
  if (requested !== -1) index = requested;
  const drafts = structuredClone(records?.practice || {});
  // Dữ liệu P3 ban đầu dùng khóa ba thành phần, giữ lại khi câu chưa có targetWords.
  for (const cue of lesson.segments) {
    if (cue.targetWords?.length) continue;
    for (const savedMode of ["dictation", "cloze", "transcript"]) {
      const legacy = JSON.stringify([String(cue.id), cue.text, savedMode]);
      const upgraded = practiceKey(cue, savedMode);
      if (!drafts[upgraded] && drafts[legacy]) drafts[upgraded] = structuredClone(drafts[legacy]);
    }
  }
  const key = () => practiceKey(lesson.segments[index], mode);
  function state() {
    return drafts[key()] ||= { draft: "", answers: {}, attempts: 0, best: 0 };
  }
  // Gộp thao tác gõ và chuyển câu đang chờ. Giữ bản mới nhất của từng ô,
  // lấy câu/chế độ từ thao tác cuối cùng, cả khi quay lại ô cũ.
  function write() {
    if (pending || !unsaved.size) return;
    let batch = [];
    pending = api.transaction((db, put) => {
      batch = [...unsaved.values()];
      const cursor = batch.at(-1);
      const old = db.videoProgress.find(p => p.studentId === user.id && p.lessonId === lesson.id);
      const practice = { ...old?.practice };
      for (const job of batch) {
        practice[job.key] = mergePractice(practice[job.key] || practice[job.legacyKey], job.value);
      }
      put("videoProgress", { ...old, studentId: user.id, lessonId: lesson.id,
        watchedSeconds: old?.watchedSeconds || [], position: old?.position || 0,
        status: old?.status || "in_progress", practiceMode: cursor.mode, practiceCue: cursor.cue,
        practice });
    }).then(() => {
      for (const job of batch) if (unsaved.get(job.key) === job) unsaved.delete(job.key);
      saveError = "";
      onSaved?.();
    }).catch(error => {
      saveError = error.message || "Không ghi được bài luyện.";
    }).finally(() => {
      pending = null;
      if (!saveError && unsaved.size) write();
      if (disposed) return;
      $(".practice-sync", host).classList.toggle("needs-save", unsaved.size > 0 && !pending);
      $("[data-practice-save]", host).textContent = pending ? "Đang lưu…" :
        unsaved.size ? "Chưa lưu: " + saveError + " Bấm Lưu lại để thử lại." : "Đã lưu bài luyện";
    });
  }
  function enqueue(job) {
    unsaved.delete(job.key);
    unsaved.set(job.key, job);
    if (!disposed) $("[data-practice-save]", host).textContent = "Đang lưu…";
    write();
  }
  async function flush() {
    write();
    while (pending) await pending;
    return !unsaved.size;
  }
  function persist(increment = false) {
    if (increment) {
      const s = state();
      s.attemptIds ||= [];
      s.attemptIds.push(crypto.randomUUID());
    }
    enqueue({ key: key(), value: structuredClone(state()), mode,
      cue: String(lesson.segments[index].id),
      legacyKey: lesson.segments[index].targetWords?.length ? null :
        JSON.stringify([String(lesson.segments[index].id), lesson.segments[index].text, mode]) });
  }
  function cloze(cue, s) {
    const tokens = normalizeTokens(cue.text);
    // Ưu tiên từ mục tiêu do GV cung cấp, sau đó dùng quy tắc cố định theo vị trí.
    s.indices ||= tokens.map((word, i) => ({ word, i })).filter(({ word, i }) =>
      cue.targetWords?.length ? cue.targetWords.some(target => target.toLowerCase() === word) :
        word.length >= (lesson.level === "A2" ? 4 : 5) && i % 2 === 0).slice(0, 3).map(x => x.i);
    if (!s.indices.length && tokens.length) s.indices = [tokens.length - 1];
    return makeCloze(cue.text, s.indices);
  }
  function capture() {
    const s = state();
    if (mode === "dictation" && $("[data-dictation]", host))
      s.draft = $("[data-dictation]", host).value;
    if (mode === "cloze")
      $$("[data-answer]", host).forEach(el => s.answers[el.dataset.answer] = el.value);
  }
  function render() {
    shadowing?.dispose(); shadowing = null; sampleEnd = null;
    const cue = lesson.segments[index], s = state();
    transcript.hidden = mode !== "transcript";
    host.innerHTML = `<div class="row" role="group" aria-label="Chế độ học">
      ${[["transcript", "Phụ đề"], ["shadowing", "Shadowing"], ["dictation", "Chính tả"], ["cloze", "Điền từ"]].map(([id, label]) =>
        `<button type="button" class="btn" data-mode="${id}" aria-pressed="${mode === id}">${label}</button>`).join("")}
    </div>
      <div class="practice-sync"><p data-practice-save role="status">Bài luyện lưu riêng theo tài khoản.</p>
      <button type="button" class="btn sm" data-flush>Lưu lại</button></div>
      <div data-practice-panel ${mode === "transcript" ? "hidden" : ""}>
      <h3>Câu ${index + 1}/${lesson.segments.length}</h3>
      <div class="row"><button type="button" class="btn" data-prev ${index === 0 ? "disabled" : ""}>Câu trước</button>
      <button type="button" class="btn" data-listen>Nghe câu mẫu</button>
      <button type="button" class="btn" data-next ${index === lesson.segments.length - 1 ? "disabled" : ""}>Câu tiếp</button></div>
      <div data-practice-input></div>
      <div class="row" ${mode === "shadowing" ? "hidden" : ""}><button type="button" class="btn primary" data-check>Kiểm tra</button>
      <button type="button" class="btn" data-hint>${mode === "dictation" ? "Hiện đáp án" : "Gợi ý"}</button>
      <button type="button" class="btn" data-retry>Làm lại</button>
      <button type="button" class="btn" data-skip>Bỏ qua</button></div>
      <p data-practice-result role="status"></p></div>`;
    if (mode === "shadowing") {
      shadowing = mountVideoShadowing($("[data-practice-input]", host), { cue, player });
    } else if (mode !== "transcript") {
      const input = $("[data-practice-input]", host);
      const exercise = cloze(cue, s);
      input.innerHTML = mode === "dictation"
        ? `<label>Nhập câu đã nghe<textarea data-dictation maxlength="1500">${esc(s.draft)}</textarea></label>`
        : exercise.parts.map(part => part.type === "blank"
          ? `<label class="cloze-blank"><span class="sr-only">Từ ở vị trí ${part.tokenIndex + 1}</span><input data-answer="${part.tokenIndex}" maxlength="80" value="${esc(s.answers[part.tokenIndex] || "")}" placeholder="${s.hinted ? esc(hintCloze(exercise, part.tokenIndex).prefix) + "…" : ""}"></label>`
          : esc(part.text)).join("");
      const ready = () => {
        $("[data-check]", host).disabled = Boolean(s.result) || (mode === "dictation"
          ? !normalizeTokens(s.draft).length : !gradeCloze(exercise, s.answers).canCheck);
      };
      input.oninput = () => {
        if (mode === "dictation") s.draft = $("[data-dictation]", host).value;
        else $$("[data-answer]", host).forEach(el => s.answers[el.dataset.answer] = el.value);
        s.result = null; s.status = "learning";
        $("[data-practice-result]", host).textContent = "";
        ready(); persist();
      };
      const feedback = () => {
        const result = $("[data-practice-result]", host);
        result.replaceChildren();
        if (mode === "dictation" && s.revealed) {
          const answer = document.createElement("span");
          answer.lang = "en";
          for (const token of cue.text.split(/([A-Za-z]+(?:['’-][A-Za-z]+)*)/g)) {
            if (!wordCard || !/^[A-Za-z]/.test(token)) { answer.append(token); continue; }
            const button = document.createElement("button");
            button.type = "button";
            button.className = "transcript-word";
            button.dataset.practiceWord = button.textContent = token;
            button.onclick = () => {
              player.pause();
              try { wordCard.open(token, cue.text, cue.start); }
              catch (error) { toast(error.message); }
            };
            answer.append(button);
          }
          result.append(answer, document.createElement("br"));
        }
        if (!s.result) return;
        const score = document.createElement("span");
        result.append(score);
        score.innerHTML = `Điểm ${Math.round(s.result.accuracy || 0)}% · Tốt nhất ${Math.round(s.best)}%<br>` +
          (mode === "dictation" ? s.result.operations.map(op =>
            `<span class="${op.type === "match" ? "correct" : "incorrect"}">${esc(({match:"Đúng", substitute:"Sai", insert:"Thừa", delete:"Thiếu"})[op.type])}: ${esc(op.actual || "∅")} ${op.type === "match" ? "" : "→ " + esc(op.expected || "∅")}</span>`).join(" · ")
            : s.result.results.map(item => `Vị trí ${item.tokenIndex + 1}: ${item.status === "correct" ? "Đúng" : "Chưa đúng"} (${esc(item.expected)})`).join(" · "));
      };
      $("[data-check]", host).onclick = () => {
        try {
          s.result = mode === "dictation" ? alignDictation(cue.text, s.draft) : gradeCloze(exercise, s.answers);
        } catch (error) {
          $("[data-practice-result]", host).textContent = error.message;
          return;
        }
        s.best = Math.max(s.best, s.result.accuracy || 0);
        s.status = (s.result.accuracy || 0) >= (mode === "dictation" ? 80 : 100) && !s.revealed ? "completed" : "learning";
        feedback(); ready(); persist(true);
      };
      $("[data-hint]", host).onclick = () => {
        if (mode === "dictation") { s.revealed = true; s.status = "assisted"; feedback(); }
        else {
          s.hinted = true;
          $$("[data-answer]", host).forEach(el => el.placeholder = hintCloze(exercise, Number(el.dataset.answer)).prefix + "…");
        }
        persist();
      };
      $("[data-retry]", host).onclick = () => {
        s.draft = ""; s.answers = {}; s.result = null; s.revealed = false; s.hinted = false; s.skipped = false; s.status = "learning";
        render(); persist();
      };
      feedback(); ready();
    }
    $$("[data-mode]", host).forEach(button => button.onclick = () => {
      capture(); persist(); mode = button.dataset.mode; render(); persist();
    });
    function navigate(next) { capture(); persist(); index = Math.max(0, Math.min(lesson.segments.length - 1, next)); render(); persist(); }
    $("[data-prev]", host).onclick = () => navigate(index - 1);
    $("[data-next]", host).onclick = () => navigate(index + 1);
    $("[data-skip]", host).onclick = () => { state().skipped = true; state().status = "skipped"; persist(); navigate(index + 1); };
    $("[data-listen]", host).onclick = () => { shadowing?.beforeSample(); sampleEnd = lesson.segments[index].end; player.seek(index); };
    $("[data-flush]", host).onclick = () => {
      capture();
      persist();
    };
  }
  const playerHost = host.closest(".video-lesson").querySelector("#video-player");
  const stopSample = () => {
    shadowing?.onPlayerSample();
    if (sampleEnd !== null && player.video.currentTime >= sampleEnd) {
      sampleEnd = null;
      player.pause();
    }
  };
  playerHost.addEventListener("videocue", stopSample);
  render();
  if (requested !== -1 && String(lesson.segments[index].id) !== records?.practiceCue) persist();
  return { flush, selectCue(n) {
    if (mode === "transcript" && lesson.segments[n]) {
      index = n;
      persist();
    }
  }, dispose() { disposed = true; shadowing?.dispose(); playerHost.removeEventListener("videocue", stopSample); } };
}
