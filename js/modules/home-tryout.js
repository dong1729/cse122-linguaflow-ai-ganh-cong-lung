import { esc, href, icon, speak } from "../ui.js";
import { VIDEO_CATALOG } from "../domain/video-catalog.js";
import { alignDictation } from "../domain/video-exercises.js";
import { evaluateWritingPractice } from "../domain/ai-mock.js";

const modes = [
  [
    "video",
    "video",
    "Học qua video",
    "Khám phá từng câu trong video",
    "Bấm vào một dòng phụ đề để nghe riêng câu đó và xem nghĩa tiếng Việt.",
    "student-video",
  ],
  [
    "flashcards",
    "cards",
    "Thẻ từ vựng",
    "Lật thẻ, nhớ từ qua ngữ cảnh",
    "Đoán nghĩa, lật thẻ để xem ví dụ rồi thử đọc theo giọng mẫu.",
    "student-flashcard",
  ],
  [
    "dictation",
    "headphones",
    "Luyện nghe",
    "Bạn nghe được bao nhiêu từ?",
    "Nghe và gõ lại một câu. Lumi sẽ chỉ ra những từ còn thiếu hoặc nghe nhầm.",
    "student-listening",
  ],
  [
    "quiz",
    "checks",
    "Trắc nghiệm",
    "Chọn đáp án và tìm hiểu lý do",
    "Thử một vài câu hỏi ngữ pháp. Mỗi đáp án đều có phản hồi để bạn biết mình cần ôn gì.",
    "student-quiz",
  ],
  [
    "writing",
    "clipboard",
    "Luyện viết",
    "Chỉnh từng câu cùng Lumi",
    "Viết một đoạn ngắn về thói quen học tập. Gợi ý mô phỏng bằng quy tắc trên máy, chỉ dùng để luyện tập.",
    "student-personal-learning",
  ],
];
const shortNames = { video: "Video", flashcards: "Thẻ từ", dictation: "Nghe", quiz: "Quiz", writing: "Viết" };
const clip = VIDEO_CATALOG[0];
const mediaPath = new URL("../../" + clip.sourceUrl, import.meta.url).href;
const get = (host, q) => host.querySelector(q);
const paging = (i, n) => `<div class="lf-paging">
  <button class="lf-round" data-back aria-label="Mục trước">${icon("arrow-left")}</button><strong>${i + 1} / ${n}</strong>
  <button class="lf-round" data-forward aria-label="Mục tiếp">${icon("arrow-right")}</button></div>`;

// Chỉ giới thiệu thẻ đang công bố, thuộc bộ từ đã xuất bản.
export function publicCards(db) {
  const visible = (item) => ["active", "published"].includes(item.status);
  const sets = new Set((db?.vocabSets || []).filter(visible).map((s) => s.id));
  return (db?.flashcards || []).filter((c) => visible(c) && sets.has(c.setId) && c.word && c.meaning);
}
export function mountTryout(host, db) {
  // Dùng chung một tệp 187 KB cho nghe chép và video. Blob cho phép tua trên máy chủ không hỗ trợ Range.
  const source = fetch(mediaPath)
    .then((r) => (r.ok ? r.blob() : Promise.reject()))
    .then((b) => URL.createObjectURL(b))
    .catch(() => mediaPath);
  function attach(media) {
    source.then((url) => {
      if (pane.contains(media)) media.src = url;
    });
  }
  const cards = publicCards(db).slice(0, 6);
  const quiz =
    (db.quizzes || [])
      .find((q) => ["active", "published"].includes(q.status) && q.questions?.length)
      ?.questions.slice(0, 5) || [];
  const indices = { flashcards: 0, dictation: 0, quiz: 0 };
  const inputs = [],
    answers = [];
  let mode,
    writing = "",
    playingUntil = 0;
  host.innerHTML = `<div class="lf-try-inner">
      <div class="lf-preview-copy">
        <span class="lf-tag">${icon("sparkles")} Học thử cùng Lumi</span>
        <h2></h2><p></p>
        <div class="lf-topic-choices" role="group" aria-label="Hoạt động học thử">${modes.map(([key, ic, name]) => `<button data-try="${key}">${icon(ic)}<span>${name}</span><span class="lf-mini-name">${shortNames[key]}</span></button>`).join("")}</div>
        <a class="lf-more" href="${href("register")}" data-start="student-video">Vào không gian học ${icon("arrow-right")}</a>
      </div>
      <div class="lf-demo"></div>
    </div>`;
  const pane = get(host, ".lf-demo");
  const buttons = host.querySelectorAll("[data-try]");
  function stop() {
    pane.querySelectorAll("audio,video").forEach((m) => m.pause());
    if (window.speechSynthesis?.speaking) window.speechSynthesis.cancel();
    playingUntil = 0;
    pane.classList.remove("lf-hearing");
  }
  function draw(kind) {
    stop();
    const selected = modes.find((m) => m[0] === kind) || modes[0];
    mode = selected[0];
    host.dataset.kind = mode;
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.try === mode)));
    get(host, "h2").textContent = selected[3];
    get(host, ".lf-preview-copy p").textContent = selected[4];
    const link = get(host, ".lf-more");
    if (link.href.includes("student-")) link.href = href(selected[5]) + (mode === "writing" ? "#/write" : "");
    else link.href=href("trial")+"?skill="+({flashcards:"cards",dictation:"listening"}[mode]||mode);
    link.dataset.start = selected[5];
    link.dataset.fragment = mode === "writing" ? "#/write" : "";
    const i = indices[mode];
    let total;
    if (mode === "video") {
      pane.innerHTML = `<div class="lf-window-title">${icon("video")} Video Studio <span>A2 · 00:14</span></div>
        <video playsinline preload="metadata" controls aria-label="Campus study routine"></video>
        <div class="lf-lines">${clip.segments
          .map(
            (s, j) => `<button data-cue="${j}"><time>00:${String(Math.floor(s.start)).padStart(2, "0")}</time>
          <span lang="en">${esc(s.text)}</span>${icon("play")}</button>`,
          )
          .join("")}</div>
        <p class="lf-viet" aria-live="polite">Chọn một câu để nghe và xem nghĩa.</p>`;
      const v = get(pane, "video");
      const lines = pane.querySelectorAll("[data-cue]");
      attach(v);
      let active = -1;
      function highlight(j) {
        if (j < 0 || active === j) return;
        active = j;
        lines.forEach((b, n) => b.classList.toggle("current", n === j));
        get(pane, ".lf-viet").textContent = clip.segments[j].translation;
      }
      lines.forEach(
        (b, j) =>
          (b.onclick = async () => {
            const cue = clip.segments[j];
            await source;
            if (!pane.contains(v)) return;
            playingUntil = cue.end;
            v.currentTime = cue.start;
            active = -1;
            highlight(j);
            v.play().catch((error) => {
              if (error.name === "AbortError") return;
              get(pane, ".lf-viet").textContent = "Bấm Phát trên trình phát để nghe video.";
            });
          }),
      );
      v.ontimeupdate = () => {
        if (playingUntil && v.currentTime >= playingUntil) {
          v.pause();
          playingUntil = 0;
          return;
        }
        highlight(clip.segments.findIndex((s) => v.currentTime >= s.start && v.currentTime < s.end));
      };
      v.onpause = () => {
        playingUntil = 0;
      };
      return;
    }
    if (mode === "flashcards") {
      const c = cards[i];
      if (!c) {
        pane.textContent = "Chưa có thẻ mẫu. Hãy thử kỹ năng khác.";
        return;
      }
      total = cards.length;
      pane.innerHTML = `<div class="lf-window-title">${icon("cards")} Thẻ từ vựng <span>${esc(c.level)} · ${esc(c.type)}</span></div>
        <button class="lf-turn" aria-pressed="false" aria-label="Lật thẻ ${esc(c.word)}"><span>
          <span class="lf-face" lang="en"><i class="lf-sculpt sculpt-0"></i><strong>${esc(c.word)}</strong><small>${esc(c.phonetic)}</small></span>
          <span class="lf-face lf-reverse"><b>${esc(c.meaning)}</b><span lang="en">${esc(c.example)}</span><small>${esc(c.example_vi)}</small></span></span></button>
        <div class="lf-between"><button class="lf-pill" data-read>${icon("volume")} Nghe từ</button><button data-flip class="lf-pill">Lật thẻ ↻</button></div>${paging(i, total)}`;
      const flip = get(pane, ".lf-turn");
      flip.onclick = () => {
        const turned = flip.getAttribute("aria-pressed") === "false";
        flip.setAttribute("aria-pressed", String(turned));
        flip.setAttribute(
          "aria-label",
          turned ? c.meaning + ". " + c.example + ". Lật về mặt trước" : "Lật thẻ " + c.word,
        );
        get(pane, "[data-flip]").textContent = turned ? "Xem từ ↻" : "Lật thẻ ↻";
      };
      get(pane, "[data-flip]").onclick = () => flip.click();
      get(pane, "[data-read]").onclick = () => speak(c.word);
    }
    if (mode === "dictation") {
      total = clip.segments.length;
      const cue = clip.segments[i];
      pane.innerHTML = `<div class="lf-window-title">${icon("headphones")} Chép chính tả <span>A2</span></div>
        <audio preload="metadata"></audio>
        <button class="lf-audio" type="button"><span>${icon("play")} Phát câu</span><i>${Array.from({ length: 28 }, (_, j) => `<b style="height:${10 + Math.round(27 * Math.abs(Math.sin(j * 2.2)))}px"></b>`).join("")}</i></button>
        <form><label>Nhập câu bạn nghe được<textarea required maxlength="240" rows="3" lang="en" placeholder="Type what you hear…">${esc(inputs[i] || "")}</textarea></label>
        <div class="lf-between"><button class="lf-pill" type="button" data-hint>Gợi ý</button><button class="lf-button lf-primary">Kiểm tra</button></div>
        <div role="status" class="lf-feedback"></div></form>${paging(i, total)}`;
      const a = get(pane, "audio"),
        t = get(pane, "textarea"),
        note = get(pane, "[role=status]");
      attach(a);
      get(pane, ".lf-audio").onclick = async () => {
        // Chờ tệp gắn xong, nếu không lần bấm đầu bị hủy và phát nhầm giọng máy.
        await source;
        if (!pane.contains(a)) return;
        a.currentTime = cue.start;
        a.play().catch((error) => {
          if (error.name !== "AbortError" && pane.contains(a)) speak(cue.text);
        });
      };
      a.ontimeupdate = () => {
        if (a.currentTime >= cue.end) a.pause();
      };
      a.onplay = () => pane.classList.add("lf-hearing");
      a.onpause = () => pane.classList.remove("lf-hearing");
      t.oninput = () => {
        inputs[i] = t.value;
        note.textContent = "";
      };
      get(pane, "[data-hint]").onclick = () => {
        note.textContent = cue.text.replace(/\b(\w)\w*/g, (word) => word[0] + "_".repeat(word.length - 1));
      };
      get(pane, "form").onsubmit = (e) => {
        e.preventDefault();
        const result = alignDictation(cue.text, t.value);
        note.innerHTML = `<b>${Math.round(result.accuracy)}% khớp</b><p lang="en">${result.operations
          .map((op) =>
            op.type === "match"
              ? esc(op.expected)
              : `${op.actual ? `<del>${esc(op.actual)}</del> ` : ""}${op.expected ? `<ins>${esc(op.expected)}</ins>` : ""}`,
          )
          .join(" ")}</p>`;
      };
    }
    if (mode === "quiz") {
      const q = quiz[i];
      if (!q) {
        pane.textContent = "Chưa có câu hỏi mẫu. Hãy thử kỹ năng khác.";
        return;
      }
      total = quiz.length;
      pane.innerHTML = `<div class="lf-window-title">${icon("checks")} Câu hỏi nhanh <span>${answers.filter((v, n) => v === quiz[n]?.answer).length} / ${total} đúng</span></div>
        <strong class="lf-question" lang="en">${esc(q.question)}</strong>
        <div class="lf-answers">${q.options.map((o, j) => `<button lang="en" data-choice="${j}"><span>${String.fromCharCode(65 + j)}</span>${esc(o)}</button>`).join("")}</div>
        <div role="status" class="lf-feedback"></div>${paging(i, total)}`;
      const options = pane.querySelectorAll("[data-choice]");
      function select(j) {
        answers[i] = j;
        options.forEach((o, n) => {
          o.classList.toggle("lf-good", n === q.answer);
          o.classList.toggle("lf-wrong", j !== q.answer && j === n);
        });
        get(pane, ".lf-window-title span").textContent =
          answers.filter((v, n) => v === quiz[n]?.answer).length + " / " + total + " đúng";
        get(pane, "[role=status]").textContent =
          (j === q.answer ? "Chính xác! " : "Thử lại nhé. ") + (q.optionExplanations?.[j] || q.explain || "");
      }
      options.forEach((b, j) => (b.onclick = () => select(j)));
      if (answers[i] != null) select(answers[i]);
    }
    if (mode === "writing") {
      pane.innerHTML = `<div class="lf-window-title">${icon("clipboard")} Viết ngắn <span>10 – 40 từ</span></div>
        <form><label>How do you study English every day?<textarea lang="en" required maxlength="700" rows="5" placeholder="I usually study English…">${esc(writing)}</textarea></label>
        <div class="lf-between"><span data-count></span><button class="lf-button lf-primary">Xem gợi ý</button></div>
        <div role="status" class="lf-feedback"></div></form>`;
      const t = get(pane, "textarea"),
        note = get(pane, "[role=status]");
      t.oninput = () => {
        writing = t.value;
        note.textContent = "";
        get(pane, "[data-count]").textContent = (writing.match(/[a-z]+(?:'[a-z]+)*/gi) || []).length + " từ";
      };
      t.oninput();
      get(pane, "form").onsubmit = (e) => {
        e.preventDefault();
        try {
          const result = evaluateWritingPractice(writing, {
            targetMin: 10,
            targetMax: 40,
            keywords: ["English", "study", "every day"],
          });
          note.innerHTML = `<b>Phản hồi mô phỏng</b><p>${esc(result.strengths[0])}</p><p>${esc(result.errors[0] || result.improvements[0] || "Hãy thử thêm một ví dụ cụ thể.")}</p>`;
        } catch (error) {
          note.textContent = error.message;
        }
      };
      return;
    }
    function turn(by) {
      indices[mode] = (indices[mode] + by + total) % total;
      draw(mode);
      get(pane, by > 0 ? "[data-forward]" : "[data-back]").focus({ preventScroll: true });
    }
    get(pane, "[data-back]").onclick = () => turn(-1);
    get(pane, "[data-forward]").onclick = () => turn(1);
  }
  buttons.forEach(
    (b) =>
      (b.onclick = () => {
        draw(b.dataset.try);
        history.replaceState(null, "", "#try-" + mode);
      }),
  );
  draw("video");
  return draw;
}
