import {
  $,
  $$,
  esc,
  heading,
  options,
  field,
  textarea,
  empty,
  showEmpty,
  searchable,
  badge,
  toast,
  busy,
  isWide,
  showDetail,
  dateTime,
} from "../ui.js";
import { SKILLS, studentName } from "../domain/analytics.js";
import { preliminaryGrade } from "../domain/ai-mock.js";
import { isLate } from "../domain/assessment.js";
import { mountAI } from "../components/ai-panel.js";
import { mountRubric } from "./rubric.js";
import { sharedBackend } from "../services/shared-backend.js";
import {recordingBox} from "../components/recording.js";
import { mountPlayer } from "../components/player.js";
export function teacherGrading({ api, user, cleanup }) {
  const root = $("#content");
  let player, selectedId;
  root.innerHTML =
    heading(
      "Phản hồi có căn cứ, điểm do bạn quyết định",
      "AI chỉ phân tích bản viết/kịch bản. Chấp nhận gợi ý chưa công bố điểm.",
    ) +
    `<div class="toolbar"><input id="grade-search" aria-label="Tìm bài nộp" placeholder="Tên, email sinh viên hoặc bài tập…"><select id="grade-state" aria-label="Trạng thái bài nộp"><option value="">Tất cả bài</option><option value="pending" selected>Chờ chấm</option><option value="graded">Đã chấm</option><option value="late">Nộp muộn</option></select><select id="grade-skill" aria-label="Kỹ năng chấm"><option value="">Tất cả kỹ năng</option>${options(Object.entries(SKILLS).map(([id, name]) => ({ id, name })))}</select></div><div class="grid two"><section id="grade-list" class="stack"></section><section class="card" id="grade-detail">${empty("Chọn bài cần chấm", "Bấm một bài trong danh sách để đọc, cho điểm và phản hồi.")}</section></div>`;
  function list() {
    const db = api.snapshot(),
      term = searchable($("#grade-search").value),
      state = $("#grade-state").value,
      skill = $("#grade-skill").value;
    const rows = db.submissions.filter((s) => {
      const a = db.assignments.find((a) => a.id === s.assignmentId),
        u = db.users.find((u) => u.id === s.studentId);
      return (
        a?.teacherId === user.id &&
        searchable(`${a.title} ${studentName(db, s.studentId)} ${u?.email || ""}`).includes(term) &&
        (!state || state === "late"
          ? !state || isLate(s, s.brief || a)
          : s.status === state) &&
        (!skill || a.type === skill)
      );
    });
    if (rows.length)
      $("#grade-list").innerHTML = rows
          .map((s) => {
            const a = db.assignments.find((a) => a.id === s.assignmentId);
            return `<button class="card lesson-choice ${selectedId === s.id ? "selected" : ""}" data-submission="${s.id}"><div class="row between"><strong>${esc(studentName(db, s.studentId))}</strong>${badge(s.status)}</div><h3 class="mt">${esc(a.title)}</h3><p class="small">${SKILLS[a.type]} · ${dateTime(s.submittedAt)} ${s.score != null ? `· ${s.score}/10` : ""}</p>${isLate(s, s.brief || a) ? '<span class="badge amber">Nộp muộn</span>' : ""}</button>`;
          })
          .join("");
    else {
      // Bộ lọc mặc định là "Chờ chấm": giảng viên chưa có bài nào thì không phải do bộ lọc.
      const received = db.submissions.some((s) =>
        db.assignments.some((a) => a.id === s.assignmentId && a.teacherId === user.id));
      showEmpty(
        $("#grade-list"),
        received ? ["#grade-search", "#grade-state", "#grade-skill"] : [],
        {
          noMatch: "Không có bài phù hợp",
          title: "Chưa có bài nộp",
          text: "Bài sinh viên nộp sẽ xuất hiện tại đây.",
        },
        list,
      );
    }
    $$("[data-submission]").forEach(
      (b) => (b.onclick = () => {
        open(Number(b.dataset.submission));
        showDetail($("#grade-detail"));
      }),
    );
  }
  function open(id) {
    player?.dispose();
    selectedId = id;
    $$("[data-submission]").forEach((b) =>
      b.classList.toggle("selected", Number(b.dataset.submission) === id));
    const db = api.snapshot(),
      sub = db.submissions.find((s) => s.id === id),
      current = db.assignments.find((a) => a.id === sub?.assignmentId);
    if (!sub || current?.teacherId !== user.id) {
      $("#grade-detail").innerHTML=empty("Không tìm thấy bài trong hàng chờ của bạn", "Bài có thể đã được thu hồi hoặc thuộc lớp của giảng viên khác.")+'<a class="btn" href="?">Trở về hàng chờ</a>';
      return;
    }
    const a={keywords:[],targetWords:80,...current,...sub.brief};
    const when=value=>dateTime(value);
    $("#grade-detail").innerHTML =
      `<span class="badge">${SKILLS[a.type]} · ${esc(a.level)}</span><h2 class="mt">${esc(a.title)}</h2><p>${esc(studentName(db, sub.studentId))}</p><details><summary>Đề bài lúc nộp · phiên bản ${Number(a.revision)||1}</summary><p>${esc(a.description||a.title)}</p>
      <p>Hạn ${when(a.dueAt)} · ${isLate(sub,a)?"Nộp muộn":"Đúng hạn"}</p>
      ${(sub.earlier||[]).map(x=>`<p>Lần ${Number(x.attempt)} · ${when(x.submittedAt)} · ${Number(x.chars)} ký tự</p>`).join("")}</details>
      <p class="small">Lần nộp ${Number(sub.attempt)||1} · ${when(sub.submittedAt)}</p>
      <div class="reader-box" id="grade-passage">${esc(sub.text) || "Không có nội dung văn bản/kịch bản."}</div><button id="grade-quote" type="button" class="btn">Trích đoạn đã chọn để nhận xét</button>
      ${a.type === "speaking" ? sub.audioMeta?.fileId ? recordingBox(sub.audioMeta,true) : `<p class="note">${esc(sub.audioMeta?.name || sub.fileName || "Chưa có audio metadata")} · Bản phát dưới đây đọc kịch bản bằng giọng máy, không phải bản thu của sinh viên.</p><div id="grading-player"></div>` : ""}<p class="small muted mt">Từ khóa: ${esc(a.keywords.join(", ") || "Không bắt buộc")} · Mục tiêu ${a.targetWords} từ</p><div id="rubric-ai"></div><div id="grading-ai"></div><hr class="divider"><form id="grading-form">${field("score", "Điểm chính thức (0–10)", sub.score ?? "", "number", 'required min="0" max="10" step="0.1"')}${textarea("feedback", "Phản hồi công bố cho sinh viên", sub.feedback, 'required minlength="10" maxlength="3000"')}${sub.status==="graded"?textarea("reason","Lý do chỉnh sửa (người học sẽ thấy)","","required maxlength=500"):""}<p class="form-error" role="alert"></p><button class="btn primary" type="submit">Công bố điểm & phản hồi</button></form>`;
    if (a.type === "speaking"&&!sub.audioMeta?.fileId)
      player = mountPlayer($("#grading-player"), {
        text: sub.text || "No transcript available.",
        label: "Bản đọc mô phỏng từ kịch bản",
      });
    history.replaceState(null,"","?submission="+id);
    const form = $("#grading-form");
    const keyFor=revision=>`lf.grade.2.${LFSession.scope}.${user.id}.${id}.${revision}`;
    const key=keyFor(sub.revision||0);
    let draft;
    try{
      draft=JSON.parse(sessionStorage.getItem(key));
      // Sinh viên nộp bản mới khi đang chấm: giữ lại nhận xét đã viết, còn điểm thì phải chấm lại.
      for(let old=(sub.revision||0)-1;!draft&&old>=0;old--){
        const saved=JSON.parse(sessionStorage.getItem(keyFor(old)));
        if(!saved)continue;
        sessionStorage.removeItem(keyFor(old));
        if(sub.status==="graded"||!saved.feedback)continue;
        draft={...saved,score:"",moved:true};
        sessionStorage.setItem(key,JSON.stringify(draft));
      }
    }catch{}
    if(draft){form.elements.score.value=draft.score;form.elements.feedback.value=draft.feedback;if(form.elements.reason)form.elements.reason.value=draft.reason||"";}
    const notes=document.createElement("section");
    notes.innerHTML=`<details><summary>Tiêu chí và lịch sử công bố (${sub.gradeHistory?.length||0})</summary>
      <p>Đáp ứng đề 3 · tổ chức 2 · ngữ pháp 3 · từ vựng 2. Ghi rõ minh chứng và một việc có thể sửa.</p>
      ${(sub.gradeHistory||[]).map(g=>`<p>${esc(g.score)}/10 · ${when(g.gradedAt)} · ${esc(g.feedback)} ${g.reason?" · "+esc(g.reason):""}</p>`).join("")}</details>
      <small role="status">${draft?.moved?"Sinh viên đã nộp bản mới. Nhận xét cũ được giữ lại, hãy đọc bài và chấm lại điểm.":draft?"Đã khôi phục nhận xét riêng":"Nháp trong tab này, sinh viên chưa thấy."}</small>`;
    form.prepend(notes);
    form.oninput=()=>{
      try{sessionStorage.setItem(key,JSON.stringify(Object.fromEntries(new FormData(form))));
        notes.querySelector("small").textContent="Đã lưu nháp trong tab, chưa công bố.";
      }catch{notes.querySelector("small").textContent="Không lưu được nháp."}
    };
    const passage=$("#grade-passage");
    let quote="";
    const select=()=>{
      const selected=getSelection();
      quote=selected&&passage.contains(selected.anchorNode)&&passage.contains(selected.focusNode)?selected.toString().trim().slice(0,500):"";
    };
    passage.onpointerup=passage.onkeyup=select;
    $("#grade-quote").onpointerdown=e=>{select();e.preventDefault()};
    $("#grade-quote").onclick=()=>{
      if(!quote)return toast("Hãy bôi chọn câu cần nhận xét trong bài nộp.");
      const f=form.elements.feedback;
      const patch=`${f.value?"\n":""}“${quote}” — `;
      if(f.value.length+patch.length>3000)return toast("Phản hồi tối đa 3.000 ký tự.");
      f.value+=patch;f.focus();form.oninput();quote="";
    };
    if(sharedBackend&&sub.text?.trim())mountRubric($("#rubric-ai"),{submissionId:id,apply:({score,feedback})=>{
      if((form.elements.score.value||form.elements.feedback.value)&&!confirm("Thay điểm và phản hồi đang có trong phiếu chấm?"))return;
      form.elements.score.value=score;form.elements.feedback.value=feedback;form.oninput();
      form.elements.score.focus();
      toast("Đã đưa gợi ý vào phiếu chấm. Chưa công bố.");
    }});
    mountAI($("#grading-ai"), {
      remote:input=>({name:"review",text:JSON.stringify({instructions:a.description,text:input.text}),
        apply:r=>({feedback:r.feedback})}),
      title: "AI-2 · Phân tích và khung điểm tham khảo",
      getInput: () => ({
        submissionId: id,
        text: sub.text,
        keywords: a.keywords,
        targetWords: a.targetWords,
      }),
      validate: () => preliminaryGrade(sub.text, a),
      generate: () => preliminaryGrade(sub.text, a),
      renderResult: (r) =>
        `<div class="draft-stats"><span><strong>${r.wordCount}</strong> từ</span><span>Từ khóa: ${r.found.length}/${a.keywords.length}</span><span>Khung ${r.suggestedRange.join("–")}/10</span></div><p class="small">Lỗi mẫu tìm thấy: ${r.errors.length ? esc(r.errors.join(" ")) : "Không phát hiện trong tập quy tắc, không có nghĩa là không có lỗi."}</p>${field("aiScore", "Điểm theo quy tắc, có thể sửa", r.score, "number", 'min="0" max="10" step="0.1"')}${textarea("aiFeedback", "Nhận xét đề xuất", r.feedback, 'maxlength="3000"')}`,
      acceptLabel: "Chấp nhận vào form chấm",
      onAccept: async (_r, state) => {
        // Ô trống đổi sang số sẽ thành 0, nên phải chặn trước khi điền vào form chấm.
        const typedScore = $("[name=aiScore]", state).value.trim(),
          score = Number(typedScore),
          feedback = $("[name=aiFeedback]", state).value.trim();
        if (
          !typedScore ||
          !Number.isFinite(score) ||
          score < 0 ||
          score > 10 ||
          feedback.length < 10
        )
          throw Error("Điểm phải từ 0–10; nhận xét cần 10 ký tự.");
        $("[name=score]", form).value = score;
        $("[name=feedback]", form).value = feedback;
        form.oninput();
        toast("Đã điền gợi ý. Chưa công bố cho sinh viên.");
      },
      manual: () => $("[name=score]", form).focus(),
    });
    form.onsubmit = (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form)),
        score = Number(data.score),
        feedback = data.feedback.trim();
      if (
        data.score === "" ||
        !Number.isFinite(score) ||
        score < 0 ||
        score > 10 ||
        feedback.length < 10
      ) {
        $(".form-error", form).textContent =
          "Điểm 0–10, phản hồi ít nhất 10 ký tự.";
        return;
      }
      const reason=data.reason?.trim()||"";
      if(sub.status==="graded"&&!reason){
        $(".form-error",form).textContent="Hãy nêu lý do chỉnh sửa.";return;
      }
      if(!confirm(`Công bố ${score}/10 và nhận xét cho người học?`))return;
      busy($("[type=submit]", form), async () => {
        await api.transaction((current, put) => {
          const latest = current.submissions.find((s) => s.id === id),
            assignment = current.assignments.find(
              (x) => x.id === latest?.assignmentId,
            );
          if (assignment?.teacherId !== user.id)
            throw Error("Không có quyền chấm bài này.");
          if (latest.updatedAt !== sub.updatedAt)
            throw Error(
              "Bài nộp đã được cập nhật ở tab khác. Mở lại bài trước khi chấm.",
            );
          put("submissions", {
            ...latest,expectedRevision:sub.revision||0,revision:(sub.revision||0)+1,
            reason,gradeHistory:[...(latest.gradeHistory||[]),{score,feedback,reason,gradedAt:new Date().toISOString(),graderId:user.id}],
            score,
            feedback,
            status: "graded",
            gradedAt: new Date().toISOString(),
            graderId: user.id,
          });
        });
        try{sessionStorage.removeItem(key)}catch{}
        toast("Đã công bố điểm chính thức cho sinh viên.");
        $("#grade-state").value = "";
        list();
        open(id);
      });
    };
  }
  $("#grade-search").oninput = list;
  $("#grade-state").onchange = list;
  $("#grade-skill").onchange = list;
  cleanup(() => player?.dispose());
  // Mở từ trang Tổng quan (?student=ID): điền email vào ô tìm để giảng viên thấy
  // đang lọc theo ai, và bỏ mặc định "Chờ chấm" để hiện cả bài đã chấm.
  const studentId = Number(new URLSearchParams(location.search).get("student")),
    student = api.snapshot().users.find((u) => u.id === studentId);
  if (student) {
    $("#grade-search").value = student.email || student.name;
    $("#grade-state").value = "";
  }
  list();
  const id = Number(new URLSearchParams(location.search).get("submission"));
  if (id) open(id);
  else if (isWide()) {
    const first = $("[data-submission]");
    if (first) open(Number(first.dataset.submission));
  }
}
