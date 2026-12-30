import {sharedBackend} from "../services/shared-backend.js";
import {byOrder} from "../domain/taxonomy.js";
import {fillExplanations,writtenExplanations} from "../domain/quiz-explanations.js";
import { teacherVideos } from "../teaching/video.js";
import { teacherDashboard } from "../teaching/dashboard.js";
import { teacherAssignments } from "../teaching/assignments.js";
import { teacherGrading } from "../teaching/grading.js";
import { enhanceAuthorEditor } from "../teaching/author-assist.js";
import { contentSources } from "./content-sources.js";
import {
  $,
  $$,
  esc,
  href,
  date,
  badge,
  showEmpty,
  heading,
  options,
  field,
  select,
  topicChoices,
  textarea,
  toast,
  toolbar,
  bindFilters,
  matches,
  showModal,
  confirmAction,
} from "../ui.js";
const levels = ["A2", "B1", "B2", "C1"];
const types = [
  { id: "writing", name: "Bài viết" },
  { id: "speaking", name: "Bài nói" },
  { id: "vocabulary", name: "Từ vựng" },
];
export async function renderTeacher(page, ctx) {
  const routes = {
    "teacher-dashboard": teacherDashboard,
    "teacher-assignment": teacherAssignments,
    "teacher-grading": teacherGrading,
    "content-sources": contentSources,
  };
  if (
    page === "teacher-content-build" &&
    new URLSearchParams(location.search).get("tab") === "videoLessons"
  )
    return teacherVideos(ctx);
  if (routes[page]) return routes[page](ctx);
  const { api, user, db, refresh } = ctx,
    root = $("#content");
  const mine = (table) => db[table].filter((x) => x.ownerId === user.id);
  const myAssignments = db.assignments.filter((a) => a.teacherId === user.id);
  const mySubs = db.submissions.filter((s) =>
    myAssignments.some((a) => a.id === s.assignmentId),
  );
  async function changeStatus(table, id, status) {
    await api.save(table, { id, status, ...table==="topics"?{expectedRevision:db.topics.find(t=>t.id===id)?.revision||0}:{} });
    toast("Đã cập nhật trạng thái.");
    await refresh();
  }
  function manageActions(table, rows, edit) {
    $$("[data-edit]").forEach(
      (b) =>
        (b.onclick = () =>
          edit(rows.find((r) => r.id === Number(b.dataset.edit)))),
    );
    $$("[data-archive]").forEach(
      (b) =>
        (b.onclick = () =>
          confirmAction(
            "Đổi trạng thái học liệu?",
            "Học liệu lưu trữ được giữ trong lịch sử và không xuất hiện ở bài luyện mới.",
            () =>
              changeStatus(table, Number(b.dataset.archive), b.dataset.status),
          )),
    );
    $$("[data-delete]").forEach(
      (b) =>
        (b.onclick = () =>
          confirmAction(
            "Xóa học liệu?",
            "Thao tác này chỉ thành công nếu bản ghi không còn được sử dụng.",
            async () => {
              await api.remove(table, Number(b.dataset.delete));
              toast("Đã xóa học liệu.");
              await refresh();
            },
          )),
    );
  }
  const actions = (r) =>
    `<div class="row"><button class="btn sm" data-edit="${r.id}">Sửa</button><button class="btn sm" data-archive="${r.id}" data-status="${r.status === "archived" ? "active" : "archived"}">${r.status === "archived" ? "Khôi phục" : "Lưu trữ"}</button><button class="btn sm danger" data-delete="${r.id}">Xóa</button></div>`;
  if (page === "teacher-vocab-manage") {
    const tab = new URLSearchParams(location.search).get("tab") || "flashcards",
      valid = ["topics", "vocabSets", "flashcards"].includes(tab)
        ? tab
        : "flashcards";
    const labels = {
      topics: "Chủ đề",
      vocabSets: "Bộ từ",
      flashcards: "Flashcard",
    };
    root.innerHTML =
      heading(
        "Từ vựng có ngữ cảnh, học tập có chiều sâu",
        "Tổ chức chủ đề, bộ từ và thẻ học cho sinh viên.",
        `<button class="btn primary" id="create">+ Thêm ${labels[valid].toLowerCase()}</button>`,
      ) +
      `<div class="tabs">${Object.entries(labels)
        .map(
          ([key, label]) =>
            `<a class="${key === valid ? "active" : ""}" href="?tab=${key}">${label}</a>`,
        )
        .join("")}</div>` +
      toolbar(
        `<select id="status-filter" aria-label="Lọc trạng thái"><option value="">Mọi trạng thái</option><option value="active">Hoạt động</option><option value="archived">Lưu trữ</option></select>`,
      ) +
      `<section class="card"><div id="vocab-table" class="table-wrap"></div></section>`;
    // Flashcard kế thừa quyền sở hữu của bộ từ. Chủ đề là danh mục dùng chung.
    const rows = db[valid].filter(
      (r) =>
        valid === "topics" ||
        (valid === "vocabSets"
          ? r.ownerId === user.id
          : mine("vocabSets").some((s) => s.id === r.setId)),
    );
    // Flashcard phải nằm trong một bộ từ đang dùng.
    const needsSet = valid === "flashcards" && !mine("vocabSets").some((s) => s.status === "active");
    function edit(row = {}) {
      let body;
      if (valid === "topics")
        body =
          field(
            "name",
            "Tên chủ đề",
            row.name,
            "text",
            'required maxlength="80"',
          ) + select("level", "Cấp độ", levels, row.level);
      else if (valid === "vocabSets")
        body =
          field(
            "title",
            "Tên bộ từ",
            row.title,
            "text",
            'required maxlength="100"',
          ) +
          select(
            "topicId",
            "Chủ đề",
            topicChoices([...db.topics].sort(byOrder), row.topicId),
            row.topicId,
            "required",
          ) +
          select("level", "Cấp độ", levels, row.level);
      else
        body =
          select(
            "setId",
            "Bộ từ",
            // Giữ bộ hiện tại dù đã lưu trữ, nếu không thẻ sẽ tự chuyển sang bộ đầu danh sách.
            mine("vocabSets").filter((s) => s.status === "active" || s.id === row.setId),
            row.setId,
            "required",
          ) +
          `<div class="grid two">${field("word", "Từ tiếng Anh", row.word, "text", 'required maxlength="80"')}${field("meaning", "Nghĩa tiếng Việt", row.meaning, "text", 'required maxlength="160"')}${field("phonetic", "Phiên âm IPA", row.phonetic, "text", 'required maxlength="100"')}${select("type", "Loại từ", ["noun", "verb", "adjective", "adverb", "phrase"], row.type)}</div>` +
          textarea(
            "example",
            "Ví dụ theo ngữ cảnh",
            row.example,
            'required maxlength="500"',
          );
      showModal(
        `${row.id ? "Chỉnh sửa" : "Thêm"} ${labels[valid].toLowerCase()}`,
        body,
        async (data) => {
          const keys =
            valid === "topics"
              ? ["name", "level"]
              : valid === "vocabSets"
                ? ["title", "topicId", "level"]
                : ["setId", "word", "meaning", "phonetic", "type", "example"];
          data = Object.fromEntries(keys.map((k) => [k, data[k] || ""]));
          Object.keys(data).forEach((k) => (data[k] = data[k].trim()));
          if (Object.values(data).some((v) => !v))
            throw Error("Vui lòng điền đủ nội dung, không chỉ khoảng trắng.");
          if (
            valid === "topics" &&
            db.topics.some(
              (t) =>
                t.id !== row.id &&
                t.name.toLowerCase() === data.name.toLowerCase(),
            )
          )
            throw Error("Chủ đề này đã tồn tại.");
          if (data.topicId) data.topicId = Number(data.topicId);
          if (data.setId) data.setId = Number(data.setId);
          await api.save(valid, {
            ...data,
            id: row.id,
            ...(valid === "topics" ? { expectedRevision:row.revision||0 } : {}),
            ...(valid === "vocabSets" ? { ownerId: user.id } : {}),
          });
          toast("Đã lưu học liệu.");
          await refresh();
        },
      );
      if (valid === "flashcards")
        enhanceAuthorEditor({ kind: valid, api, cleanup: ctx.cleanup });
    }
    function list() {
      const filtered = rows
        .map((r) => ({
          ...r,
          level: r.level || db.vocabSets.find((s) => s.id === r.setId)?.level,
        }))
        .filter((r) =>
          matches(r, `${r.title || r.name || r.word} ${r.meaning || ""}`),
        );
      if (filtered.length)
        $("#vocab-table").innerHTML = `<table><thead><tr><th>${labels[valid]}</th><th>Chi tiết</th><th>Cấp độ</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>${filtered.map((r) => `<tr><td><strong>${esc(r.title || r.name || r.word)}</strong>${r.phonetic ? `<small>${esc(r.phonetic)} · ${esc(r.type)}</small>` : ""}</td><td>${esc(r.meaning || (valid === "vocabSets" ? db.topics.find((t) => t.id === r.topicId)?.name : `${db.vocabSets.filter((s) => s.topicId === r.id).length} bộ từ`))}${r.example ? `<small>${esc(r.example)}</small>` : ""}</td><td>${esc(r.level)}</td><td>${badge(r.status)}</td><td>${valid==="topics" && sharedBackend && r.ownerId!==user.id ? "Chủ đề chung":actions(r)}</td></tr>`).join("")}</tbody></table>`;
      else
        showEmpty(
          $("#vocab-table"),
          ["#search", "#level-filter", "#status-filter"],
          {
            noMatch: "Không có học liệu phù hợp",
            title: `Chưa có ${labels[valid].toLowerCase()}`,
            text: needsSet ? "Mở mục Bộ từ và tạo một bộ trước, rồi quay lại thêm flashcard." : "Bấm nút Thêm ở đầu trang để tạo mục đầu tiên.",
          },
          list,
        );
      manageActions(valid, rows, edit);
    }
    $("#create").onclick = () => needsSet ? toast("Hãy tạo một bộ từ trước khi thêm flashcard.") : edit();
    bindFilters(list);
    list();
  } else if (page === "teacher-content-build") {
    const tab =
      new URLSearchParams(location.search).get("tab") === "listeningLessons"
        ? "listeningLessons"
        : "quizzes";
    root.innerHTML =
      heading(
        "Xây dựng bài học đáng nhớ",
        "Tạo bài nghe và quiz, gắn cấp độ và giải thích rõ từng đáp án.",
        `<button class="btn primary" id="create">+ Tạo ${tab === "quizzes" ? "quiz" : "bài nghe"}</button>`,
      ) +
      `<div class="tabs"><a href="?tab=quizzes" class="${tab === "quizzes" ? "active" : ""}">Quiz</a><a href="?tab=listeningLessons" class="${tab === "listeningLessons" ? "active" : ""}">Bài nghe</a><a href="?tab=videoLessons">Video</a></div>` +
      toolbar(
        `<select id="status-filter" aria-label="Lọc trạng thái"><option value="">Mọi trạng thái</option><option value="active">Hoạt động</option><option value="draft">Bản nháp</option><option value="archived">Lưu trữ</option></select>`,
      ) +
      `<section class="card table-wrap" id="content-table"></section>`;
    const rows = mine(tab);
    function edit(row = {}) {
      const body =
        field(
          "title",
          "Tên bài học",
          row.title,
          "text",
          'required maxlength="120"',
        ) +
        `<div class="grid two">${select("level", "Cấp độ", levels, row.level)}${select(
          "status",
          "Trạng thái",
          [
            { id: "active", name: "Hoạt động" },
            { id: "draft", name: "Bản nháp" },
            { id: "archived", name: "Lưu trữ" },
          ],
          row.status || "draft",
        )}</div>` +
        (tab === "listeningLessons"
          ? textarea(
              "transcript",
              "Transcript tiếng Anh",
              row.transcript,
              'required maxlength="4000"',
            ) +
            '<p class="note">Mỗi câu hỏi điền từ có câu chứa _____ và một đáp án. Từ đáp án phải xuất hiện trong transcript.</p>'
          : '<p class="note">Mỗi câu hỏi có 4 lựa chọn, một đáp án đúng và giải thích. Thêm tối đa 10 câu.</p>') +
        '<div id="question-editors"></div><button type="button" class="btn" id="add-question">+ Thêm câu hỏi</button>';
      showModal(
        row.id ? "Chỉnh sửa học liệu" : "Tạo học liệu",
        body,
        async (data, form) => {
          const questionEls = $$("[data-question]", form);
          if (!questionEls.length) throw Error("Cần ít nhất một câu hỏi.");
          const questions = questionEls.map((el, i) => {
            if (tab === "quizzes") {
              const question = $("[data-qtext]", el).value.trim(),
                opts = $$("[data-option]", el).map((x) => x.value.trim()),
                answer = Number($("[data-answer]", el).value),
                explain = $("[data-explain]", el).value.trim();
              if (!question || opts.some((x) => !x) || !explain)
                throw Error("Điền đủ câu hỏi, lựa chọn và giải thích.");
              if (
                new Set(opts.map((o) => o.toLowerCase())).size !== opts.length
              )
                throw Error("Các lựa chọn phải khác nhau.");
              return {
                id: i + 1,
                question,
                options: opts,
                answer,
                explain,
                skill_tag: el.dataset.skill || "vocabulary",
                optionExplanations: fillExplanations(
                  { options: opts, answer, explain },
                  opts.map((_, index) => $(`[data-option-explain="${index}"]`, el)?.value),
                ),
              };
            }
            const prompt = $("[data-qtext]", el).value.trim(),
              answer = $("[data-answer-text]", el).value.trim();
            if ((prompt.match(/_____/g) || []).length !== 1 || !answer)
              throw Error(
                "Mỗi câu điền từ cần đúng một chỗ trống _____ và một đáp án.",
              );
            if (!data.transcript.toLowerCase().includes(answer.toLowerCase()))
              throw Error("Đáp án phải xuất hiện trong transcript.");
            return { id: i + 1, prompt, answer };
          });
          if (!data.title.trim()) throw Error("Tên bài không được để trống.");
          if (tab === "listeningLessons" && !data.transcript.trim())
            throw Error("Cần transcript.");
          const extra =
            tab === "listeningLessons"
              ? {
                  transcript: data.transcript.trim(),
                  audioMode: "speech-synthesis",
                }
              : {};
          await api.save(tab, {
            id: row.id,
            title: data.title.trim(),
            level: data.level,
            status: data.status,
            ownerId: user.id,
            questions,
            ...extra,
          });
          toast("Đã lưu học liệu.");
          await refresh();
        },
      );
      function addQuestion(q = {}) {
        const container = $("#question-editors");
        if (container.children.length >= 10) {
          toast("Tối đa 10 câu hỏi cho mỗi bài.");
          return;
        }
        const box = document.createElement("fieldset");
        box.dataset.question = "";
        // Gắn kỹ năng theo từng câu, vì xóa một câu làm số thứ tự các câu sau thay đổi.
        box.dataset.skill = q.skill_tag || "";
        const written = writtenExplanations(q);
        box.innerHTML = `<legend>Câu hỏi</legend><label>${tab === "quizzes" ? "Nội dung câu hỏi" : "Câu điền từ (dùng _____)"}<input data-qtext required maxlength="500" value="${esc(q.question || q.prompt || "")}"></label>${tab === "quizzes" ? `${[0, 1, 2, 3].map((i) => `<label>Lựa chọn ${i + 1}<input data-option required maxlength="180" value="${esc(q.options?.[i] || "")}"></label><label>Giải thích lựa chọn ${i + 1}<textarea data-option-explain="${i}" maxlength="1000">${esc(written[i] || "")}</textarea></label>`).join("")}<label>Đáp án đúng<select data-answer>${[0, 1, 2, 3].map((i) => `<option value="${i}" ${q.answer === i ? "selected" : ""}>Lựa chọn ${i + 1}</option>`).join("")}</select></label><label>Giải thích<textarea data-explain required maxlength="1000">${esc(q.explain || "")}</textarea></label>` : `<label>Từ còn thiếu<input data-answer-text required maxlength="100" value="${esc(q.answer || "")}"></label>`}<button type="button" class="btn sm danger" data-remove-question>Xóa câu hỏi</button>`;
        container.append(box);
        $("[data-remove-question]", box).onclick = () => {
          box.remove();
          // Bản xem trước vẽ lại theo số câu còn lại.
          container.dispatchEvent(new Event("change", { bubbles: true }));
        };
      }
      (row.questions || [{}]).forEach(addQuestion);
      $("#add-question").onclick = () => addQuestion();
      enhanceAuthorEditor({
        kind: tab,
        api,
        addQuestion,
        cleanup: ctx.cleanup,
      });
    }
    function list() {
      const filtered = rows.filter((r) => matches(r, r.title));
      if (filtered.length)
        $("#content-table").innerHTML = `<table><thead><tr><th>Tên bài học</th><th>Cấp độ</th><th>Câu hỏi</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>${filtered.map((r) => `<tr><td><strong>${esc(r.title)}</strong><small>Cập nhật ${date(r.updatedAt)}</small></td><td>${esc(r.level)}</td><td>${r.questions.length}</td><td>${badge(r.status)}</td><td>${actions(r)}</td></tr>`).join("")}</tbody></table>`;
      else
        showEmpty(
          $("#content-table"),
          ["#search", "#level-filter", "#status-filter"],
          {
            noMatch: "Không có học liệu phù hợp",
            title: tab === "quizzes" ? "Chưa có quiz" : "Chưa có bài nghe",
            text: "Bấm nút Tạo ở đầu trang để soạn bài đầu tiên.",
          },
          list,
        );
      manageActions(tab, rows, edit);
    }
    $("#create").onclick = () => edit();
    bindFilters(list);
    list();
  }
}
