import { dayKey } from "../domain/week.js";
import {coachPanel} from "../services/coach.js";
import {sharedBackend} from "../services/shared-backend.js";
import {mountMistakePractice} from "./mistake-practice.js";
import {
  $,
  $$,
  esc,
  options,
  empty,
  toast,
  busy,
  href,
  celebrate,
  nudge,
  searchable,
} from "../ui.js";
import { skillArt, skillBanner, topicCover } from "../components/learning-art.js";
import { gradeQuiz, studyMinutes } from "../domain/assessment.js";
import { refreshGamify } from "../components/gamify.js";

const CATEGORY_LABELS = {
  grammar: "Ngữ pháp",
  vocabulary: "Từ vựng",
  reading_comprehension: "Đọc hiểu",
  listening: "Nghe hiểu",
};
const LEVELS = ["A2", "B1", "B2", "C1"];

export function quizzes({ api, user, cleanup }) {
  const root = $("#content");
  const planId = Number(new URLSearchParams(location.search).get("plan"));
  let current,
    answers = [],
    saved = false,
    started,
    timerId = null;

  const estimateMinutes = (quiz) =>
    Math.max(5, Math.round(quiz.questions.length * 1.5));

  function lastResult(quiz) {
    return (
      api
        .snapshot()
        .quizResults.filter(
          (row) =>
            row.studentId === user.id &&
            row.quizId === quiz.id &&
            row.status === "completed",
        )
        .sort((a, b) => String(b.completedAt).localeCompare(String(a.completedAt)))[0] ||
      null
    );
  }

  function stopTimer() {
    if (timerId) clearInterval(timerId);
    timerId = null;
  }

  function beginTimer(minutes) {
    stopTimer();
    const el = $("#quiz-timer");
    if (!el) return;
    const end = started + minutes * 60000;
    const tick = () => {
      if (!el.isConnected) return stopTimer();
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      el.textContent =
        left > 0
          ? `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")} còn lại · ước tính`
          : "Đã hết thời gian ước tính";
      el.classList.toggle("is-done", left === 0);
      if (left === 0) {
        stopTimer();
        toast("Đã hết thời gian ước tính. Bạn vẫn có thể nộp bài.");
      }
    };
    tick();
    timerId = setInterval(tick, 1000);
  }

  root.innerHTML =
    skillBanner({
      skill: "quiz",
      label: "Quiz và kiến thức",
      title: "Luyện đề ngắn, phản hồi ngay",
      description: "Chọn theo cấp độ, trả lời từng câu và đọc giải thích ngay sau khi chọn.",
      detail: `${api.snapshot().quizzes.filter((quiz) => quiz.status === "active").length} đề luyện · Điểm tham khảo`,
    }) +
    `<div id="quiz-catalog"><div class="toolbar"><select id="quiz-school" aria-label="Lọc đề theo trường">
      <option value="">Tất cả đề luyện</option>
      <option value="grammar">Luyện ngữ pháp</option>
      <option value="ULIS – ĐHQGHN">ĐH Ngoại ngữ · ĐHQGHN</option>
      <option value="USSH – ĐHQGHN">ĐH KHXH và Nhân văn · ĐHQGHN</option>
    </select><input id="quiz-search" aria-label="Tìm đề" placeholder="Tìm đề…"><select id="quiz-level" aria-label="Cấp độ đề"><option value="">Tất cả cấp độ</option>${options(LEVELS)}</select></div>
    <p class="exam-note small muted">Đề theo trường là bài đọc VSTEP rút gọn do LinguaFlow soạn, mỗi đề 5 câu. Điểm /10 chỉ dùng để luyện tập. Tham khảo định dạng của <a href="https://daotao.ulis.vnu.edu.vn/files/uploads/2023/08/Q%C4%90-1748-ban-h%C3%A0nh-H%C6%B0%E1%BB%9Bng-d%E1%BA%ABn-h%E1%BB%8Dc-ngo%E1%BA%A1i-ng%E1%BB%AF-kh%C3%B4ng-chuy%C3%AAn-t%E1%BA%A1i-%C4%90HNN-%C4%90HQGHN-2082023.pdf#page=12" target="_blank" rel="noopener">ULIS</a> và <a href="https://ussh.vnu.edu.vn/uploads/ussh/dao-tao/2023_03/1011.pdf#page=10" target="_blank" rel="noopener">USSH</a>.</p>
    <div id="quiz-mistakes" class="mb"></div><div class="exam-grid" id="quiz-list"></div></div>
    <section class="card mt" id="quiz-work" hidden></section>`;

  const draftKeyOf = (quiz) =>
    `lf.quiz.2.${LFSession.scope}.${user.id}.${quiz.fromPlan ? "plan" + planId : quiz.id}`;
  function hasDraft(quiz) {
    try {
      return Boolean(JSON.parse(localStorage.getItem(draftKeyOf(quiz)))?.answers?.some(Number.isInteger));
    } catch {
      return false;
    }
  }
  // Chỉ hiện một việc tại một thời điểm: danh sách đề hoặc bài đang làm.
  function showWork(active) {
    $("#quiz-work").hidden = !active;
    $("#quiz-catalog").hidden = active;
    $(".skill-banner", root).hidden = active;
  }
  function closeQuiz() {
    stopTimer();
    track(null);
    showWork(false);
    list();
    void refreshPractice?.();
    scrollTo(0, 0);
  }

  function list() {
    const school = $("#quiz-school").value;
    const rows = api
      .snapshot()
      .quizzes.filter(
        (q) =>
          q.status === "active" &&
          (!school || (school === "grammar" ? q.category === school : q.school === school)) &&
          searchable(q.title).includes(searchable($("#quiz-search").value)) &&
          (!$("#quiz-level").value || q.level === $("#quiz-level").value),
      );
    $("#quiz-list").innerHTML = rows.length
      ? rows
          .map((q) => {
            const last = lastResult(q);
            return `<article class="exam-card">
              <div class="quiz-cover">${topicCover(q.topicId || ({ grammar: 106, vocabulary: 101, reading_comprehension: 102, listening: 103 })[q.category]) || skillArt("quiz")}</div>
              <div class="row between"><span class="badge">${esc(q.level)}</span><span class="small muted">${esc(CATEGORY_LABELS[q.category] || "Tổng hợp")}</span></div>
              <h3>${esc(q.title)}</h3>
              <p class="small muted">${q.questions.length} câu · ~${estimateMinutes(q)} phút ước tính</p>
              <div class="exam-last">${last ? `Lần gần nhất <strong>${last.score}/10</strong> <span class="badge gray">Ước tính</span>` : '<span class="muted">Chưa có lượt làm</span>'}</div>
              <button class="btn primary" type="button" data-quiz="${q.id}">${hasDraft(q) ? "Làm tiếp" : last ? "Làm lại" : "Làm bài"}</button>
            </article>`;
          })
          .join("")
      : empty("Không có đề phù hợp", "Thử bỏ bộ lọc hoặc chọn cấp độ khác.");
    $$("[data-quiz]").forEach(
      (b) =>
        (b.onclick = () =>
          open(
            api.snapshot().quizzes.find((q) => q.id === Number(b.dataset.quiz)),
          )),
    );
  }

  function explanation(q, index) {
    return (
      q.optionExplanations?.[index] ||
      (index === q.answer
        ? `Đúng: ${q.explain}`
        : `Sai: “${q.options[index]}” không phù hợp. Đáp án đúng là “${q.options[q.answer]}”. ${q.explain}`)
    );
  }

  let attemptId, submitting=false, draftKey;
  function track(id){
    const url=new URL(location.href);
    // Đang mở đề thường thì bỏ gói ôn khỏi địa chỉ, để tải lại trang vẫn đúng bài.
    if (id) { url.searchParams.set("quiz",id); url.searchParams.delete("plan"); }
    else url.searchParams.delete("quiz");
    history.replaceState(null,"",url);
  }
  function submitQuiz(form) {
    if (saved||submitting) return;
    if (answers.some((answer) => answer === null)) {
      toast("Hãy trả lời đủ các câu hỏi trước khi nộp.", "error");
      nudge($("#quiz-form"));
      return;
    }
    busy($("[type=submit]", form), async () => {
      submitting=true;
      try {
      const result = gradeQuiz(current, answers);
      await api.transaction((db, put) => {
        if (current.id)
          put("quizResults", {
            studentId: user.id,
            quizId: current.id, attemptId,
            answers,
            ...result,
            questionSnapshot: current.questions,
            completedAt: new Date().toISOString(),
            status: "completed",
          });
        else {
          const plan = db.reviewPlans.find(
            (p) => p.id === planId && p.studentId === user.id,
          );
          if (!plan) throw Error("Gói ôn không còn tồn tại.");
          put("reviewPlans", {
            ...plan,
            lastPractice: {
              answers,
              ...result,
              completedAt: new Date().toISOString(),
            },
          });
        }
        put("progressLogs", {
          studentId: user.id,
          kind: "quiz", attemptId,eventId:"quiz:"+attemptId,
          resourceId: current.id,
          // Nháp giữ được 7 ngày, tính nguyên khoảng đó thì máy chủ từ chối vì quá 1.440 phút.
          minutes: studyMinutes(started, estimateMinutes(current) * 3),
          date: dayKey(Date.now()),
          status: "completed",
        });
      });
      saved = true;
      try { localStorage.removeItem(draftKey); } catch {}
      track(null);
      refreshGamify();
      stopTimer();
      const timer = $("#quiz-timer");
      if (timer) {
        timer.textContent = "Đã nộp · ước tính";
        timer.classList.add("is-done");
      }
      $("#quiz-result").innerHTML = `<div class="center mt"><div class="result-score">${result.score}<small>/10</small></div><h3>Đúng ${result.correct}/${result.total} câu · Đã lưu</h3><p>Điểm luyện tập ước tính từ bộ câu hỏi mẫu. Câu sai được đưa vào dữ liệu gợi ý lộ trình hôm nay.</p><button class="btn" id="retry-quiz">Làm lượt mới</button> <a class="btn primary" href="${href("student-dashboard")}">Xem lộ trình cá nhân</a></div>`;
      $("#retry-quiz").onclick = () => open(current);
      setTimeout(() => {
        if (form.isConnected) $("[type=submit]", form).disabled = true;
      }, 0);
      list();
      celebrate(Math.min(24, 6 + result.correct * 3));
      toast(
        current.id
          ? "Đã lưu điểm luyện tập và câu cần ôn."
          : "Đã lưu lượt luyện trong gói ôn, không thay điểm quiz gốc.",
        "success",
      );
      } finally { submitting=false; }
    });
  }

  function open(quiz) {
    if(submitting) return;
    draftKey=draftKeyOf(quiz);
    const revision=JSON.stringify(quiz.questions);
    let draft;
    try { draft=JSON.parse(localStorage.getItem(draftKey)); } catch {}
    if(draft&&(draft.revision!==revision || !Array.isArray(draft.answers) || Date.now()-draft.started>7*86400000)){
      toast("Nội dung đã đổi hoặc nháp quá 7 ngày. Bắt đầu lượt mới.");
      draft=null;
    }
    if(!quiz.fromPlan) track(quiz.id);
    attemptId=draft?.attemptId||crypto.randomUUID();
    const flags=new Set(draft?.flags||[]);
    stopTimer();
    current = structuredClone(quiz);
    answers = Array(current.questions.length).fill(null);
    saved = false;
    started = draft?.started||Date.now();
    const work = $("#quiz-work");
    showWork(true);
    work.innerHTML = `<div class="card-head exam-work-head">
        <div><p class="eyebrow">${esc(current.level)} · ${esc(CATEGORY_LABELS[current.category] || "Gói ôn")}</p><h2>${esc(current.title)}</h2></div>
        <div class="row"><span class="exam-timer" id="quiz-timer" role="timer" aria-live="off">--:--</span><button class="btn sm" type="button" id="close-quiz">← Danh sách đề</button></div>
      </div><p class="small muted">${current.questions.length} câu · Chọn đáp án để xem giải thích ngay, lựa chọn đầu tiên được giữ. Đồng hồ chỉ để tham khảo.</p>${current.reading_text ? `<div class="reader-box mb"><strong>Reading passage</strong><p style="color:inherit">${esc(current.reading_text)}</p></div>` : ""}${current.listeningLessonId ? `<p class="note">Nghe bài trước khi làm quiz: <a href="${href("student-listening")}?lesson=${current.listeningLessonId}" target="_blank" rel="noopener">Mở bài nghe liên quan</a></p>` : ""}<form id="quiz-form" novalidate><div class="row mb"><button type="button" class="btn sm" id="next-blank">Câu chưa làm</button><button type="button" class="btn sm" id="next-flag">Đã đánh dấu</button><small id="draft-state" role="status"></small></div>${current.questions.map((x, i) => `<fieldset><legend>${i + 1}. ${esc(x.question)}</legend><button type="button" class="btn sm" data-flag="${i}" aria-pressed="false">☆ Đánh dấu</button>${x.options.map((o, j) => `<label class="option"><input type="radio" name="q${i}" value="${j}" data-qi="${i}" required>${esc(o)}</label>`).join("")}<div data-explanation="${i}" aria-live="polite"></div></fieldset>`).join("")}<p id="quiz-answer-count" class="small muted">Chưa trả lời câu nào.</p><button class="btn primary" type="submit">Nộp bài & lưu kết quả</button></form><div id="quiz-result" aria-live="polite"></div>`;
    $("#close-quiz").onclick = closeQuiz;
    function checkpoint(){
      try {
        localStorage.setItem(draftKey,JSON.stringify({attemptId,started,answers,flags:[...flags],revision}));
        $("#draft-state").textContent="Đã lưu nháp trên máy";
      } catch { $("#draft-state").textContent="Không lưu được nháp"; }
    }
    let cursor=-1;
    function jump(test){
      for(let n=1;n<=answers.length;n++){
        const i=(cursor+n)%answers.length;
        if(test(i)){
          cursor=i;
          const dest=answers[i]===null?$(`[data-qi="${i}"]`):$(`[data-flag="${i}"]`);
          dest.focus({preventScroll:true});
          dest.closest("fieldset").scrollIntoView({block:"center"});
          return;
        }
      }
      toast("Không còn câu phù hợp.");
    }
    $("#next-blank").onclick=()=>jump(i=>answers[i]===null);
    $("#next-flag").onclick=()=>jump(i=>flags.has(i));
    $$("[data-flag]").forEach((btn,i)=>{
      function draw(){
        btn.setAttribute("aria-pressed",String(flags.has(i)));
        btn.textContent=flags.has(i)?"★ Bỏ dấu":"☆ Đánh dấu";
      }
      draw();
      btn.onclick=()=>{ if(saved)return; flags.has(i)?flags.delete(i):flags.add(i);draw();checkpoint(); };
    });
    let restoring=true;
    $$("[data-qi]").forEach(
      (input) =>
        (input.onchange = () => {
          const i = Number(input.dataset.qi),
            answer = Number(input.value);
          if(answers[i]!==null||saved) return;
          answers[i] = answer;
          if(!restoring)checkpoint();
          const question = current.questions[i];
          $(`[data-explanation="${i}"]`).innerHTML =
            `<div class="${answer === question.answer ? "correct" : "incorrect"}"><strong>${answer === question.answer ? "Chính xác" : "Cùng xem lại"}</strong><ul>${question.options.map((o, j) => `<li><strong>${esc(o)}:</strong> ${esc(explanation(question, j))}</li>`).join("")}</ul></div>`;
          $$(`[name="q${i}"]`).forEach((el) => (el.disabled = true));
          if(answer!==question.answer){
            const box=document.createElement("div");
            $(`[data-explanation="${i}"]`).append(box);
            coachPanel(box,{task:"explain",read:()=>JSON.stringify({question:question.question,
              selected:question.options[answer],solution:question.options[question.answer],
              reason:explanation(question,question.answer)}),format:r=>[r.reason,r.example,r.retry].join(" · ")});
          }
          $("#quiz-answer-count").textContent = `Đã trả lời ${answers.filter((a) => a !== null).length}/${answers.length} câu. Mỗi câu ghi nhận lựa chọn đầu tiên.`;
        }),
    );
    draft?.answers.slice(0,answers.length).forEach((choice,i)=>{
      if(Number.isInteger(choice)) $(`[data-qi="${i}"][value="${choice}"]`)?.click();
    });
    restoring=false;
    if(draft)$("#draft-state").textContent="Đã khôi phục nháp";
    $("#quiz-form").onsubmit = (event) => {
      event.preventDefault();
      if(answers.includes(null)){cursor=-1;jump(i=>answers[i]===null);}
      submitQuiz(event.currentTarget);
    };
    beginTimer(estimateMinutes(current));
    scrollTo(0, 0);
  }

  const refreshPractice=sharedBackend?mountMistakePractice($("#quiz-mistakes")):null;
  $("#quiz-school").onchange = list;
  $("#quiz-search").oninput = list;
  $("#quiz-level").onchange = list;
  cleanup(stopTimer);
  list();
  const requested=Number(new URLSearchParams(location.search).get("quiz"));
  const active=requested&&api.snapshot().quizzes.find(q=>q.id===requested&&q.status==="active");
  if(!planId && active)open(active);
  else if(!planId && requested)toast("Đề này không còn mở. Hãy chọn đề khác trong danh sách.");
  if (planId) {
    const plan = api
      .snapshot()
      .reviewPlans.find((p) => p.id === planId && p.studentId === user.id);
    if (plan?.questions?.length)
      open({
        fromPlan: true,
        id: plan.sourceQuizId || null,
        title: "Sửa câu sai · Gói ôn hôm nay",
        questions: plan.questions,
        level: user.level,
      });
  }
}
