import {coachPanel} from "../services/coach.js";
import { $, $$, esc, toast } from "../ui.js";
import { draftVocabulary, draftFromTranscript } from "../domain/ai-mock.js";
import { normalizeTokens } from "../domain/video-exercises.js";
import { mountAI } from "../components/ai-panel.js";
import { mountQuestionSet } from "./question-set.js";
import { mountPlayer } from "../components/player.js";
import { flashcardFace, gapInputs } from "../components/learning-views.js";
/** Bổ sung vào editor CRUD hiện có; không tạo form lồng nhau.
 * Gợi ý chỉ thay các ô của editor sau Accept, không gọi API save. */
export function enhanceAuthorEditor({ kind, api, addQuestion, cleanup }) {
  const form = $("#editor");
  if (!form) return;
  let player,
    back = false;
  const section = document.createElement("section");
  section.className = "author-extension";
  section.innerHTML = `<hr class="divider"><h3>Không gian soạn học liệu</h3>${kind === "quizzes" ? '<label>Đoạn văn nguồn cho AI<textarea data-source maxlength="4000" placeholder="Dán đoạn văn tiếng Anh tối thiểu 5 từ…"></textarea></label>' : ""}<div data-question-set></div><div data-author-ai></div><details class="mt" open><summary>Live Preview · góc nhìn sinh viên</summary><div class="live-preview" data-live-preview></div></details>`;
  form.insertBefore(section, $(".form-error", form));
  if(kind==="quizzes"){
    const host=document.createElement("div"),src=$("[data-source]",section);
    src.closest("label").after(host);
    coachPanel(host,{task:"author",read:()=>src.value,
      format:r=>r.question+" · "+r.options.join(" / ")+" · "+r.options[r.answer]+" · "+r.evidence+" · "+r.explain,
      accept:r=>{addQuestion({...r,explain:r.explain+" · "+r.evidence});form.dispatchEvent(new Event("input",{bubbles:true}))}});
  }
  function cardData() {
    return Object.fromEntries(
      ["word", "meaning", "phonetic", "type", "example"].map((k) => [
        k,
        $(`[name="${k}"]`, form)?.value || "",
      ]),
    );
  }
  function getQuestions() {
    return $$("[data-question]", form).map((el, i) =>
      kind === "quizzes"
        ? {
            id: i + 1,
            question: $("[data-qtext]", el)?.value || "",
            options: $$("[data-option]", el).map((x) => x.value),
            answer: Number($("[data-answer]", el)?.value || 0),
            explain: $("[data-explain]", el)?.value || "",
          }
        : {
            id: i + 1,
            prompt: $("[data-qtext]", el)?.value || "",
            answer: $("[data-answer-text]", el)?.value || "",
          },
    );
  }
  function preview() {
    player?.dispose();
    const target = $("[data-live-preview]", section);
    if (kind === "flashcards") {
      target.innerHTML = `<button type="button" class="flashcard preview-flashcard" style="width:100%" aria-label="Lật thẻ xem trước">${flashcardFace(cardData(), back)}</button>`;
      $("button", target).onclick = () => {
        back = !back;
        preview();
      };
    } else if (kind === "listeningLessons") {
      const transcript = $("[name=transcript]", form)?.value || "",
        questions = getQuestions();
      target.innerHTML = `<h3>${esc($("[name=title]", form)?.value || "Tên bài nghe")}</h3><div data-preview-player></div>${gapInputs(questions, { preview: true })}<button class="btn" type="button" data-preview-check>Kiểm tra đáp án mẫu</button><div data-preview-result aria-live="polite"></div>`;
      player = mountPlayer($("[data-preview-player]", target), {
        text: transcript,
        label: "Nghe & đối chiếu",
      });
      // So như màn luyện nghe của sinh viên: bỏ qua hoa thường, dấu câu và kiểu dấu nháy.
      const plain = (text) => normalizeTokens(text).join(" ");
      $("[data-preview-check]", target).onclick = () => {
        $("[data-preview-result]", target).innerHTML = questions
          .map(
            (q, i) =>
              `<div class="${plain($$("[data-preview-answer]", target)[i].value) === plain(q.answer) ? "correct" : "incorrect"}">Đáp án: ${esc(q.answer)}</div>`,
          )
          .join("");
      };
    } else {
      target.innerHTML = getQuestions()
        .map(
          (q, i) =>
            `<fieldset><legend>${i + 1}. ${esc(q.question)}</legend>${q.options.map((option, j) => `<button type="button" class="option" data-preview-option="${i}:${j}">${esc(option)}</button>`).join("")}<p data-preview-explain="${i}" class="small"></p></fieldset>`,
        )
        .join("");
      $$("[data-preview-option]", target).forEach(
        (b) =>
          (b.onclick = () => {
            const [i, j] = b.dataset.previewOption.split(":").map(Number),
              q = getQuestions()[i];
            $(`[data-preview-explain="${i}"]`, target).textContent =
              `${j === q.answer ? "Đúng" : "Chưa đúng"} · ${q.explain}`;
          }),
      );
    }
  }
  const level = () =>
    kind === "flashcards"
      ? api
          .snapshot()
          .vocabSets.find((s) => s.id === Number($("[name=setId]", form).value))
          ?.level || "B1"
      : $("[name=level]", form).value;
  if (kind !== "flashcards")
    mountQuestionSet($("[data-question-set]", section), {
      kind, level,
      read: () => (kind === "quizzes" ? $("[data-source]", section) : $("[name=transcript]", form)).value,
      existing: () => getQuestions().map((q) => q.question || q.prompt).filter(Boolean),
      room: () => 10 - getQuestions().filter((q) => q.question || q.prompt).length,
      add(questions) {
        // The editor opens with one blank question. Drop blanks so they do not block saving.
        const filled = $$("[data-question]", form).filter((el) =>
          $$("input,textarea", el).some((x) => x.value.trim()));
        $("#question-editors", form).replaceChildren(...filled);
        questions.forEach((q) => addQuestion(kind === "quizzes" ? { ...q, explain: `${q.explain} Dẫn chứng: “${q.evidence}”` } : q));
        form.dispatchEvent(new Event("input", { bubbles: true }));
      },
    });
  mountAI($("[data-author-ai]", section), {
    title:
      kind === "flashcards"
        ? "Trợ lý IPA & ví dụ theo cấp độ"
        : "Trợ lý tạo câu hỏi từ transcript",
    getInput: () =>
      kind === "flashcards"
        ? {
            word: $("[name=word]", form).value,
            level: level(),
            context: "study",
          }
        : {
            text:
              kind === "quizzes"
                ? $("[data-source]", section).value
                : $("[name=transcript]", form).value,
            kind,
          },
    validate: (input) => {
      // Hàm thuần kiểm tra đầu vào trước khi chuyển sang trạng thái Processing.
      if (kind === "flashcards")
        draftVocabulary(input.word, input.level, input.context, api.snapshot());
      else draftFromTranscript(input.text, kind);
    },
    generate: (input) =>
      kind === "flashcards"
        ? draftVocabulary(
            input.word,
            input.level,
            input.context,
            api.snapshot(),
          )
        : { ...draftFromTranscript(input.text, kind), level: level() },
    renderResult: (r) =>
      kind === "flashcards"
        ? `<p><strong>${esc(r.word)}</strong> · ${esc(r.meaning)}</p><p>IPA: ${esc(r.phonetic || "Chưa có dữ liệu, cần nhập thủ công")}</p><p>Ví dụ: ${esc(r.example || "Chưa có ví dụ đáng tin cậy.")}</p>`
        : `<ol>${r.questions.map((q) => `<li>${esc(q.prompt || q.question)}<br><strong>Đáp án:</strong> ${esc(kind === "quizzes" ? q.options[q.answer] : q.answer)}</li>`).join("")}</ol>`,
    acceptLabel: "Chấp nhận vào editor để sửa",
    onAccept: async (r) => {
      if (kind === "flashcards") {
        for (const key of ["meaning", "phonetic", "type", "example"]) {
          const input = $(`[name=${key}]`, form);
          if (input && r[key]) input.value = r[key];
        }
      } else {
        const questions = $("#question-editors", form);
        questions.innerHTML = "";
        r.questions.forEach(addQuestion);
        if (!$("[name=title]", form).value.trim())
          $("[name=title]", form).value = r.title;
      }
      preview();
      toast("Đã chuyển gợi ý vào editor. Có thể chỉnh trước khi lưu.");
    },
    manual: () => {
      const el = $(
        kind === "flashcards" ? "[name=meaning]" : "[data-qtext]",
        form,
      );
      el?.focus();
    },
  });
  // Chỉ làm mới preview từ ô soạn gốc, không từ input đáp án trong preview.
  form.addEventListener("input", (event) => {
    if (!section.contains(event.target)) preview();
  });
  form.addEventListener("change", (event) => {
    if (!section.contains(event.target)) preview();
  });
  $("#add-question", form)?.addEventListener("click", preview);
  const dialog = $("#modal");
  const close = () => player?.dispose();
  dialog.addEventListener("close", close, { once: true });
  cleanup(() => {
    player?.dispose();
    dialog.removeEventListener("close", close);
  });
  preview();
}
