import { dayKey } from "../domain/week.js";
import {
  $,
  $$,
  esc,
  heading,
  toast,
  empty,
  icon,
  busy,
  celebrate,
  nudge,
} from "../ui.js";
import { gradeQuiz } from "../domain/assessment.js";
import { buildGrammarTopics } from "../domain/grammar-library.js";
import { refreshGamify } from "../components/gamify.js";

const LEVELS = ["A2", "B1", "B2", "C1"];

export function grammar({ api, user }) {
  const root = $("#content");
  const db = api.snapshot();
  const topics = buildGrammarTopics(db);
  const completedIds = new Set(
    (db.progressLogs || [])
      .filter((log) => log.studentId === user.id && log.kind === "grammar")
      .map((log) => log.resourceId),
  );
  let selected = topics[0] || null;
  let answers = [];
  let submitted = false;
  let lastResult = null;

  const storage = `lf.grammar.3.${LFSession.scope}.${user.id}`;
  let saving = false;
  function remember() {
    if (!selected) return;
    try {
      localStorage.setItem(storage, selected.id);
      localStorage.setItem(storage+"."+selected.id, JSON.stringify({answers,submitted,source:JSON.stringify(selected.questions)}));
    } catch { toast("Trình duyệt không lưu được bản nháp.", "error"); }
  }
  function restore(topic) {
    selected = topic;
    let draft;
    try { if(topic) draft=JSON.parse(localStorage.getItem(storage+"."+topic.id)); } catch {}
    const valid = topic && draft?.source===JSON.stringify(topic.questions) &&
      draft.answers?.length===topic.questions.length && topic.questions.every((q,i)=>
        draft.answers[i]===null || (Number.isInteger(draft.answers[i]) && draft.answers[i]>=0 && draft.answers[i]<q.options.length));
    answers = valid ? draft.answers : Array(topic?.questions.length || 0).fill(null);
    submitted = Boolean(valid && draft.submitted && !answers.includes(null));
    lastResult = submitted ? gradeQuiz(topic,answers) : null;
  }
  try { restore(topics.find(t=>t.id===Number(localStorage.getItem(storage))) || selected); } catch { restore(selected); }
  root.innerHTML =
    heading(
      "Ngữ pháp trong ngữ cảnh",
      "Học điểm ngữ pháp qua câu hỏi thật từ quiz, xem quy tắc rồi luyện ngay.",
      `<span class="badge gray">${topics.length} chủ điểm · ${topics.reduce((sum, topic) => sum + topic.questions.length, 0)} câu</span>`,
      "Luyện tập thêm",
    ) +
    `<a class="btn primary mb" id="lab-link" href="grammar-lab.html">Học bằng cảnh động cùng Lumi →</a>
    <div class="study-layout grammar-layout">
      <section class="card study-side">
        <div class="card-head"><h2>Chủ điểm</h2><span class="small muted">${completedIds.size}/${topics.length} đã luyện</span></div>
        <div class="study-filters">
          <label class="sr-only" for="grammar-level">Lọc cấp độ</label>
          <select id="grammar-level"><option value="">Mọi cấp độ</option>${LEVELS.map((level) => `<option value="${level}">${level}</option>`).join("")}</select>
        </div>
        <div class="study-list" id="grammar-list"></div>
      </section>
      <section class="card grammar-detail" id="grammar-detail" aria-live="polite"></section>
    </div>`;

  function visibleTopics() {
    const level = $("#grammar-level").value;
    return topics.filter((topic) => !level || topic.level === level);
  }

  function renderList() {
    const rows = visibleTopics();
    $("#grammar-list").innerHTML = rows.length
      ? rows
          .map(
            (topic) => `<button type="button" class="study-item ${selected?.id === topic.id ? "active" : ""}" data-grammar="${topic.id}" aria-pressed="${selected?.id === topic.id}">
              <span class="study-letter">${esc(topic.level)}</span>
              <span class="study-item-main"><strong>${esc(topic.title)}</strong><small>${esc(topic.focus)} · ${topic.questions.length} câu</small></span>
              <span class="study-item-tail">${completedIds.has(topic.id) ? `<span class="study-done" title="Đã luyện">${icon("checks")}</span>` : ""}</span>
            </button>`,
          )
          .join("")
      : empty("Không có chủ điểm phù hợp", "Thử chọn cấp độ khác.");
    $$("[data-grammar]", $("#grammar-list")).forEach((button) => {
      button.onclick = () => {
        if(saving) return;
        restore(topics.find((topic) => topic.id === Number(button.dataset.grammar)));
        remember();
        renderList();
        renderDetail();
      };
    });
  }

  function explanation(question, picked) {
    const correct = picked === question.answer;
    return `<div class="${correct ? "correct" : "incorrect"}"><strong>${correct ? "Chính xác" : "Cùng xem lại"}</strong><p>${esc(question.explain_correct)}</p>${correct ? "" : `<p>Đáp án đúng: <strong>${esc(question.options[question.answer])}</strong>.</p>`}</div>`;
  }

  function questionMarkup(question, index) {
    const picked = answers[index];
    return `<fieldset class="grammar-question">
      <legend><span>${index + 1}</span>${esc(question.question)}</legend>
      ${question.options
        .map(
          (option, optionIndex) => `<label class="option ${picked !== null ? "locked" : ""}"><input type="radio" name="grammar-q${index}" value="${optionIndex}" data-grammar-answer="${index}" ${picked === optionIndex ? "checked" : ""} ${picked !== null ? "disabled" : ""}> ${esc(option)}</label>`,
        )
        .join("")}
      <div data-grammar-explain="${index}" aria-live="polite">${picked !== null ? explanation(question, picked) : ""}</div>
    </fieldset>`;
  }

  function renderDetail() {
    const host = $("#grammar-detail");
    if (!selected) {
      host.innerHTML = empty("Chưa có bài phù hợp", "Chọn cấp độ khác để tiếp tục. Bài đã làm vẫn được giữ lại.");
      return;
    }
    if (!answers.length) answers = Array(selected.questions.length).fill(null);
    const answered = answers.filter((answer) => answer !== null).length;
    host.innerHTML = `<div class="grammar-head">
        <div class="reader-kicker"><span class="badge">${esc(selected.level)}</span><span class="badge gray">${selected.questions.length} câu thực hành</span>${completedIds.has(selected.id) ? '<span class="badge green">Đã luyện</span>' : ""}</div>
        <h2>${esc(selected.title)}</h2>
        <p class="grammar-focus">${esc(selected.focus)}</p>
        ${selected.summary === selected.focus ? "" : `<p>${esc(selected.summary)}</p>`}
      </div>
      <section class="grammar-rules"><h3>Quy tắc cần nhớ</h3><ul>${selected.rules.map((rule) => `<li>${esc(rule)}</li>`).join("")}</ul></section>
      <section class="grammar-examples"><h3>Ví dụ trong ngữ cảnh</h3>${selected.examples.map((example) => `<p lang="en">${esc(example)}</p>`).join("")}</section>
      <form id="grammar-form" class="grammar-practice">
        <div class="reader-question-head"><h3>Luyện ngay</h3><span class="small muted" id="grammar-answered">${answered}/${answers.length} câu đã trả lời</span></div>
        ${selected.questions.map((question, index) => questionMarkup(question, index)).join("")}
        <p id="grammar-error" class="error-note" role="alert"></p>
        <div class="row reader-submit"><button class="btn primary" type="submit">Chấm & lưu chủ điểm</button><button class="btn" type="reset">Làm lại</button></div>
      </form>
      <div id="grammar-result" aria-live="polite">${submitted ? resultMarkup() : ""}</div>`;
    $$("[data-grammar-answer]", host).forEach((input) => {
      input.onchange = () => {
        const index = Number(input.dataset.grammarAnswer);
        const picked = Number(input.value);
        answers[index] = picked; remember();
        const question = selected.questions[index];
        $(`[data-grammar-explain="${index}"]`, host).innerHTML = explanation(question, picked);
        $$(`[name="grammar-q${index}"]`, host).forEach((item) => {
          item.disabled = true;
          item.closest(".option").classList.add("locked");
        });
        updateAnswered();
      };
    });
    $("#grammar-form").onsubmit = (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      if (submitted || saving || !answers.length) return;
      if (answers.some((answer) => answer === null)) {
        $("#grammar-error").textContent = "Hãy trả lời đủ các câu trước khi chấm.";
        nudge(form);
        return;
      }
      busy($("[type=submit]", form), async () => {
        saving=true;
        $("#grammar-level").disabled=true;
        try {
        const result = gradeQuiz(selected, answers);
        const date = dayKey(Date.now());
        await api.transaction((current, put) => {
          const existing = current.progressLogs.find(
            (log) =>
              log.studentId === user.id &&
              log.kind === "grammar" &&
              log.resourceId === selected.id &&
              log.date === date,
          );
          put("progressLogs", {
            ...existing,
            studentId: user.id,
            kind: "grammar",
            resourceId: selected.id,
            minutes: Math.max(2, existing?.minutes || 0),
            date,
            status: "completed",
            correct: result.correct,
            total: result.total,
          });
        });
        submitted = true;
        lastResult = result; remember();
        completedIds.add(selected.id);
        $("#grammar-result").innerHTML = resultMarkup(result);
        $("#grammar-error").textContent = "";
        renderList();
        refreshGamify();
        toast("Đã lưu lượt luyện ngữ pháp và số câu đúng.", "success");
        celebrate(result.correct === result.total ? 16 : 8);
        } finally {saving=false; $("#grammar-level").disabled=false;}
      }).then(updateAnswered); // busy() mở lại nút, chủ điểm đã lưu thì phải khóa.
    };
    $("#grammar-form").onreset = (event) => {
      event.preventDefault(); if(saving) return;
      answers = Array(selected.questions.length).fill(null);
      submitted = false;
      lastResult = null; remember();
      renderDetail();
    };
    updateAnswered();
  }

  function updateAnswered() {
    const answered = answers.filter((answer) => answer !== null).length;
    const count = $("#grammar-answered");
    if (count) count.textContent = `${answered}/${answers.length} câu đã trả lời`;
    const submit = $("#grammar-form [type=submit]");
    if (submit) submit.disabled = submitted || answered !== answers.length;
  }

  function resultMarkup(result = lastResult) {
    if (!submitted || !result) return "";
    return `<div class="result-summary"><strong>${result.correct}/${result.total} câu đúng · ${result.score}/10</strong><p>Chủ điểm đã được ghi nhận. Đọc lại quy tắc ở trên nếu còn câu sai.</p></div>`;
  }

  $("#grammar-level").onchange = () => {
    const rows = visibleTopics();
    if (!selected || !rows.some((topic) => topic.id === selected.id)) {
      restore(rows[0] || null);
      renderDetail();
    }
    renderList();
  };
  renderList();
  renderDetail();
}
