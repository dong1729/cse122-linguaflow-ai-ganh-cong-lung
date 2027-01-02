import { dayKey } from "../domain/week.js";
import { skillArt, skillBanner, topicCover } from "../components/learning-art.js";
import {
  $,
  $$,
  esc,
  toast,
  empty,
  icon,
  speak,
  href,
  busy,
  celebrate,
  nudge,
} from "../ui.js";
import { gradeQuiz } from "../domain/assessment.js";
import { stop as stopVoice } from "../services/speech.js";
import { refreshGamify } from "../components/gamify.js";
import {
  buildReadingLibrary,
  relatedCards,
  passageText,
} from "../domain/reading-library.js";

const LEVELS = ["A2", "B1", "B2", "C1"];

export function reading({ api, user, cleanup }) {
  const root = $("#content");
  const db = api.snapshot();
  const passages = buildReadingLibrary(db);
  const completedIds = new Set(
    (db.progressLogs || [])
      .filter((log) => log.studentId === user.id && log.kind === "reading")
      .map((log) => log.resourceId),
  );
  let selected = passages[0] || null;
  let answers = [];
  let submitted = false;
  let lastResult = null;
  let scale = 1;
  let activeCard = null;

  root.innerHTML =
    skillBanner({
      skill: "reading",
      label: "Luyện đọc",
      title: "Đọc sâu, hiểu đúng",
      description: "Đọc theo cấp độ, tra từ ngay trong đoạn rồi kiểm tra mức độ hiểu.",
      detail: `${completedIds.size}/${passages.length} bài đã luyện`,
    }) +
    `<div class="study-layout reading-layout">
      <section class="card study-side">
        <div class="card-head"><h2>Bài đọc</h2><span class="small muted">${passages.length} bài</span></div>
        ${document.querySelector('meta[name="linguaflow-backend"]')?' <a class="btn" href="reader.html">Bài đọc mới từ lớp ↗</a>':""}
        <div class="study-filters">
          <label class="sr-only" for="reading-level">Lọc cấp độ</label>
          <select id="reading-level"><option value="">Mọi cấp độ</option>${LEVELS.map((level) => `<option value="${level}">${level}</option>`).join("")}</select>
        </div>
        <div class="study-list" id="reading-list"></div>
        <p class="reading-note">Bài đọc lấy từ transcript luyện nghe và quiz đọc hiểu hiện có. Câu hỏi tự soạn được đánh dấu “mẫu” để nhóm duyệt lại.</p>
      </section>
      <section class="card reader" id="reading-reader" aria-live="polite"></section>
    </div>`;

  function visiblePassages() {
    const level = $("#reading-level").value;
    return passages.filter((passage) => !level || passage.level === level);
  }

  function passageCover(passage) {
    return topicCover(passage.topicId) || skillArt("reading");
  }

  function renderList() {
    const rows = visiblePassages();
    $("#reading-list").innerHTML = rows.length
      ? rows
          .map(
            (passage) => `<button type="button" class="study-item ${selected?.id === passage.id ? "active" : ""}" data-reading="${passage.id}" aria-pressed="${selected?.id === passage.id}">
              <span class="reading-list-cover">${passageCover(passage)}</span>
              <span class="study-item-main"><strong>${esc(passage.title)}</strong><small>${esc(passage.level)} · ${passage.minutes} phút · ${passage.questions.length} câu hỏi</small></span>
              <span class="study-item-tail">${completedIds.has(passage.id) ? `<span class="study-done" title="Đã luyện">${icon("checks")}</span>` : ""}</span>
            </button>`,
          )
          .join("")
      : empty("Không có bài phù hợp", "Thử chọn cấp độ khác.");
    $$("[data-reading]", $("#reading-list")).forEach((button) => {
      button.onclick = () => {
        selected = passages.find(
          (passage) => passage.id === Number(button.dataset.reading),
        );
        answers = Array(selected.questions.length).fill(null);
        submitted = false;
        lastResult = null;
        activeCard = null;
        renderList();
        renderReader();
      };
    });
  }

  function wordMap() {
    return new Map(
      relatedCards(db, selected)
        .filter((card) => !card.word.includes(" "))
        .map((card) => [card.word.toLowerCase(), card]),
    );
  }

  function markWords(text, map) {
    return esc(text).replace(/[A-Za-z]+(?:['-][A-Za-z]+)*/g, (token) => {
      const card = map.get(token.toLowerCase());
      return card
        ? `<button type="button" class="word-tag" data-lookup="${esc(card.word)}">${token}</button>`
        : token;
    });
  }

  function questionMarkup(question, index) {
    const picked = answers[index];
    return `<fieldset class="reading-question" data-question="${index}">
      <legend><span>${index + 1}</span>${esc(question.question)}</legend>
      ${question.options
        .map(
          (option, optionIndex) => `<label class="option ${picked !== null ? "locked" : ""}"><input type="radio" name="reading-q${index}" value="${optionIndex}" data-reading-answer="${index}" ${picked === optionIndex ? "checked" : ""} ${picked !== null ? "disabled" : ""}> ${esc(option)}</label>`,
        )
        .join("")}
      <div data-reading-explain="${index}" aria-live="polite">${picked !== null ? explanation(question, picked) : ""}</div>
    </fieldset>`;
  }

  function explanation(question, picked) {
    const correct = picked === question.answer;
    return `<div class="${correct ? "correct" : "incorrect"}"><strong>${correct ? "Chính xác" : "Cùng xem lại"}</strong><p>${esc(question.explain_correct)}</p>${correct ? "" : `<p>Đáp án đúng: <strong>${esc(question.options[question.answer])}</strong>.</p>`}</div>`;
  }

  function renderReader() {
    const host = $("#reading-reader");
    stopVoice();
    if (!selected) {
      host.innerHTML = empty("Chọn một bài đọc", "Danh sách bên trái có bài theo cấp độ.");
      return;
    }
    if (!answers.length)
      answers = Array(selected.questions.length).fill(null);
    const cards = relatedCards(db, selected);
    const map = wordMap();
    const answered = answers.filter((answer) => answer !== null).length;
    host.innerHTML = `<div class="reader-head">
        <div>
        <div class="reader-kicker"><span class="badge">${esc(selected.level)}</span><span class="badge gray">${esc(selected.kind)}</span>${selected.authored ? '<span class="badge amber">Câu hỏi mẫu</span>' : ""}${completedIds.has(selected.id) ? `<span class="badge green">Đã luyện</span>` : ""}</div>
        <h2>${esc(selected.title)}</h2>
        <p class="reader-meta">${selected.wordCount} từ · khoảng ${selected.minutes} phút đọc · ${esc(selected.source)}</p>
        <div class="reader-tools">
          <button type="button" class="btn sm" data-read-aloud>${icon("headphones")} Nghe bài đọc</button>
          <div class="reader-font" role="group" aria-label="Cỡ chữ bài đọc">
            <button type="button" class="btn sm" data-font="-1" aria-label="Giảm cỡ chữ">A−</button>
            <button type="button" class="btn sm" data-font="1" aria-label="Tăng cỡ chữ">A+</button>
          </div>
        </div>
        </div>
        <div class="reading-head-cover">${passageCover(selected)}</div>
      </div>
      <div class="reading-word-slot" id="reading-word-card">${activeCard ? wordCard(activeCard) : ""}</div>
      <article class="passage" data-reader-passage>${selected.paragraphs
        .map((paragraph) =>
          paragraph.speaker
            ? `<div class="passage-line"><span class="passage-speaker">${esc(paragraph.speaker)}</span><p>${markWords(paragraph.text, map)}</p></div>`
            : `<p>${markWords(paragraph.text, map)}</p>`,
        )
        .join("")}</article>
      <div class="reading-vocab">
        <div class="row between"><h3>Từ khó trong bài</h3><span class="small muted">Bấm để xem nhanh</span></div>
        <div class="word-chips">${cards.length ? cards.map((card) => `<button type="button" class="word-chip" data-lookup="${esc(card.word)}"><strong>${esc(card.word)}</strong><span>${esc(card.phonetic)}</span></button>`).join("") : `<p class="small muted">Bài này chưa có từ khó khớp với bộ thẻ hiện tại.</p>`}</div>
      </div>
      <form id="reading-form">
        <div class="reader-question-head"><h3>Hiểu nội dung</h3><span class="small muted" id="reading-answered">${answered}/${answers.length} câu đã trả lời</span></div>
        ${selected.questions.map((question, index) => questionMarkup(question, index)).join("")}
        <p id="reading-error" class="error-note" role="alert"></p>
        <div class="row reader-submit"><button class="btn primary" type="submit">Chấm & lưu lượt đọc</button><button class="btn" type="reset">Làm lại</button></div>
      </form>
      <div id="reading-result" aria-live="polite">${submitted ? resultMarkup() : ""}</div>`;
    const passageEl = $("[data-reader-passage]", host);
    passageEl.style.fontSize = `${(1.02 * scale).toFixed(2)}rem`;
    $("[data-read-aloud]", host).onclick = () => speak(passageText(selected));
    $$("[data-font]", host).forEach(
      (button) =>
        (button.onclick = () => {
          scale = Math.min(1.3, Math.max(0.9, scale + Number(button.dataset.font) * 0.1));
          passageEl.style.fontSize = `${(1.02 * scale).toFixed(2)}rem`;
        }),
    );
    $$("[data-lookup]", host).forEach((button) => {
      button.onclick = () => {
        const card = cards.find((item) => item.word === button.dataset.lookup);
        if (!card) return;
        activeCard = card;
        const slot = $("#reading-word-card");
        slot.innerHTML = wordCard(card);
        slot.classList.add("visible");
        bindWordCard(slot);
      };
    });
    if (activeCard) bindWordCard($("#reading-word-card"));
    $$("[data-reading-answer]", host).forEach((input) => {
      input.onchange = () => {
        const index = Number(input.dataset.readingAnswer);
        const picked = Number(input.value);
        answers[index] = picked;
        const question = selected.questions[index];
        $(`[data-reading-explain="${index}"]`, host).innerHTML = explanation(question, picked);
        $$(`[name="reading-q${index}"]`, host).forEach((item) => {
          item.disabled = true;
          item.closest(".option").classList.add("locked");
        });
        updateAnswered();
      };
    });
    $("#reading-form").onsubmit = (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      if (submitted) return;
      if (answers.some((answer) => answer === null)) {
        $("#reading-error").textContent = "Hãy trả lời đủ các câu hỏi trước khi chấm.";
        nudge(form);
        return;
      }
      const passage = selected;
      busy($("[type=submit]", form), async () => {
        const result = gradeQuiz(passage, answers);
        await api.transaction((current, put) => {
          put("progressLogs", {
            studentId: user.id,
            kind: "reading",
            resourceId: passage.id,
            minutes: passage.minutes,
            date: dayKey(Date.now()),
            status: "completed",
            correct: result.correct,
            total: result.total,
          });
        });
        completedIds.add(passage.id);
        // Người học đã mở bài khác trong lúc lưu thì không gắn kết quả sang bài đó.
        if (!form.isConnected) {
          renderList();
          refreshGamify();
          toast(`Đã lưu lượt đọc “${passage.title}”.`, "success");
          return;
        }
        submitted = true;
        lastResult = result;
        $("#reading-result").innerHTML = resultMarkup(result);
        $("#reading-error").textContent = "";
        renderList();
        refreshGamify();
        toast("Đã lưu lượt luyện đọc và số câu đúng.", "success");
        celebrate(result.correct === result.total ? 16 : 8);
      }).then(updateAnswered); // busy() mở lại nút, lượt đã lưu thì phải khóa.
    };
    formReset();
    $("#reading-answered").textContent = `${answered}/${answers.length} câu đã trả lời`;
  }

  function updateAnswered() {
    const answered = answers.filter((answer) => answer !== null).length;
    const count = $("#reading-answered");
    if (count) count.textContent = `${answered}/${answers.length} câu đã trả lời`;
    const submit = $("#reading-form [type=submit]");
    if (submit) submit.disabled = submitted || answered !== answers.length;
  }

  function resultMarkup(result = lastResult) {
    if (!submitted || !result) return "";
    return `<div class="result-summary"><strong>${result.correct}/${result.total} câu đúng · ${result.score}/10</strong><p>Lượt đọc đã được lưu vào tiến độ. Đọc lại đoạn có câu sai và so sánh với giải thích.</p></div>`;
  }

  function wordCard(card) {
    return `<div class="reading-word-card card">
      <div class="row between"><div><strong lang="en">${esc(card.word)}</strong><p class="studio-ipa">${esc(card.phonetic)}</p></div><button type="button" class="icon-btn" data-close-word aria-label="Đóng thẻ từ">×</button></div>
      <p>${esc(card.meaning || card.meaning_vi)}</p>
      <p class="small muted" lang="en">${esc(card.example || card.example_en)}</p>
      <div class="row"><button type="button" class="btn sm" data-say-word>${icon("volume")} Nghe</button><a class="btn sm" href="${href("student-dictionary")}?word=${encodeURIComponent(card.word)}">Tra từ điển</a></div>
    </div>`;
  }

  function bindWordCard(slot) {
    $("[data-close-word]", slot).onclick = () => {
      slot.innerHTML = "";
      slot.classList.remove("visible");
      activeCard = null;
    };
    $("[data-say-word]", slot).onclick = () => speak(activeCard.word);
  }

  function formReset() {
    const form = $("#reading-form");
    if (!form) return;
    form.onreset = () => {
      answers = Array(selected.questions.length).fill(null);
      submitted = false;
      lastResult = null;
      activeCard = null;
      renderReader();
    };
    updateAnswered();
  }

  $("#reading-level").onchange = () => {
    const rows = visiblePassages();
    if (selected && !rows.some((passage) => passage.id === selected.id)) {
      selected = rows[0] || null;
      answers = selected ? Array(selected.questions.length).fill(null) : [];
      submitted = false;
      lastResult = null;
      activeCard = null;
      renderReader();
    }
    renderList();
  };
  cleanup(stopVoice);
  renderList();
  renderReader();
}
