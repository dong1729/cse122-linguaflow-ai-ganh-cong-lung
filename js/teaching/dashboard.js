import {
  $,
  $$,
  esc, searchable,
  href,
  heading,
  stat,
  options,
  empty,
  showEmpty,
  chart,
} from "../ui.js";
import { classOverview, SKILLS } from "../domain/analytics.js";
import { isLate } from "../domain/assessment.js";
import {reteach} from "./reteach.js";
import { skillBars } from "../components/charts.js";
export function teacherDashboard({ api, user }) {
  const data = api.snapshot();
  const optionsByClass = data.assignments.filter(a=>a.teacherId===user.id && a.status==="active");
  const selected=Number(new URL(location.href).searchParams.get("assignment"));
  const scoped=optionsByClass.find(a=>a.id===selected);
  const db = scoped ? {...data, assignments:[scoped], submissions:data.submissions.filter(s=>s.assignmentId===selected)} : data,
    summary = classOverview(db, user.id),
    root = $("#content");
  const pendingSubmissions = db.submissions
    .filter((sub) => {
      const assignment = db.assignments.find((a) => a.id === sub.assignmentId);
      return assignment?.teacherId === user.id && assignment.status==="active" && sub.status === "pending" &&
         assignment.studentIds.includes(sub.studentId) && summary.rows.some(r=>r.student.id===sub.studentId);
    })
    .sort((a, b) => String(a.submittedAt).localeCompare(String(b.submittedAt)));
  const pendingQueue = pendingSubmissions.slice(0, 4).map((sub) => ({
    sub,
    assignment: db.assignments.find((a) => a.id === sub.assignmentId),
    student: db.users.find((u) => u.id === sub.studentId),
  }));
  root.innerHTML =
    heading(
      "Nhìn rõ tiến độ, hỗ trợ đúng lúc",
      "Theo dõi bài được giao và cảnh báo theo kỹ năng dựa trên kết quả đã ghi nhận.",
      `<div class="row"><a class="btn" href="${href("teacher-grading")}">Chấm bài${pendingSubmissions.length ? ` (${pendingSubmissions.length})` : ""}</a><a class="btn primary" href="${href("teacher-assignment")}">+ Giao bài mới</a></div>`,
    ) +
    `<label class="mb">Phạm vi báo cáo <select id="report-assignment"><option value="">Tất cả bài đang giao</option>${optionsByClass.map(a=>`<option value="${a.id}" ${scoped===a?"selected":""}>${esc(a.title)}</option>`).join("")}</select></label>
    <div class="grid four mb">${stat("Sinh viên được giao", summary.rows.length, "Trong bài đang giao của bạn", "users")}${stat("Tỷ lệ hoàn thành", `${summary.completion}%`, `${summary.completed}/${summary.total} lượt nộp / lượt giao`, "checks")}${stat("Điểm bài tập TB", summary.average ?? "—", "Chỉ bài đã chấm, thang 10", "target")}${stat("Cần hỗ trợ", summary.rows.filter((r) => r.weak.length || r.overdue).length, "Điểm <5 hoặc bài quá hạn", "alert")}</div><div class="dashboard-grid"><section class="card"><div class="card-head"><h2>Theo dõi lớp</h2><span class="badge">Dữ liệu trực tiếp</span></div><div class="toolbar"><input id="class-search" aria-label="Tìm sinh viên" placeholder="Tên hoặc email…"><select id="class-state" aria-label="Tình trạng sinh viên"><option value="">Tất cả sinh viên</option><option value="missing">Chưa nộp</option><option value="late">Có bài nộp muộn</option><option value="weak">Có kỹ năng cần hỗ trợ</option><option value="overdue">Chưa nộp, đã quá hạn</option></select><select id="class-skill" aria-label="Kỹ năng cần hỗ trợ"><option value="">Tất cả kỹ năng</option>${options(Object.entries(SKILLS).map(([id, name]) => ({ id, name })))}</select></div><div class="table-wrap" id="class-table"></div></section><aside class="stack"><section class="card"><h2>Nhịp học của lớp</h2>${chart(db.progressLogs.filter((l) => summary.rows.some((r) => r.student.id === l.studentId)))}</section><section class="card"><div class="card-head"><h2>Bài chờ chấm</h2><span class="badge amber">${pendingSubmissions.length}</span></div>${
        pendingQueue.length
          ? pendingQueue
              .map(
                ({ sub, assignment, student }) =>
                  `<a class="task" href="${href("teacher-grading")}?submission=${sub.id}"><div class="task-main"><div class="row between"><h3>${esc(student.name)}</h3>${isLate(sub, sub.brief || assignment) ? '<span class="badge amber">Nộp muộn</span>' : ""}</div><p>${esc(assignment.title)} · ${SKILLS[assignment.type]}</p><small>Nộp ${new Date(sub.submittedAt).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"})}</small></div></a>`,
              )
              .join("")
          : empty(
              "Không có bài chờ chấm",
              "Bài sinh viên nộp mới sẽ xuất hiện tại đây.",
            )
      }</section><section class="card" id="student-skill">${empty("Chọn sinh viên", "Xem chi tiết kết quả theo kỹ năng.")}</section><section class="card"><h2>Cách đọc cảnh báo</h2><p class="small">Cảnh báo khi điểm trung bình kỹ năng dưới 5/10 hoặc còn bài chưa nộp quá hạn. Không có kết quả được ghi “Chưa đủ dữ liệu”, không suy diễn là yếu.</p><p class="small">Từ vựng gồm quiz và bài từ vựng; nghe gồm bài luyện có điểm và bài nghe đã chấm; nói/viết lấy từ điểm chính thức.</p></section></aside></div>`;
  if(!scoped)reteach(root,data,user);
  $("#report-assignment").onchange = e=>{
    const url=new URL(location.href);
    if(e.target.value) url.searchParams.set("assignment",e.target.value);
    else url.searchParams.delete("assignment");
    history.replaceState(null,"",url);
    teacherDashboard({api,user});
  };
  function list() {
    const term = $("#class-search").value.toLowerCase(),
      state = $("#class-state").value,
      skill = $("#class-skill").value;
    const rows = summary.rows.filter(
      (r) =>
        searchable(r.student.name+" "+r.student.email).includes(searchable(term)) &&
        (!state ||
          (state === "missing" && r.missing > 0) ||
          (state === "late" && r.late > 0) ||
          (state === "weak" && r.weak.length > 0) ||
          (state === "overdue" && r.overdue > 0)) &&
        (!skill || r.weak.some((s) => s.key === skill)),
    );
    if (rows.length)
      $("#class-table").innerHTML = `<table><thead><tr><th>Sinh viên</th><th>Hoàn thành</th><th>Chưa nộp / muộn</th><th>Điểm TB</th><th>Cảnh báo sớm</th></tr></thead><tbody>${rows.map((r) => `<tr><td><button class="text-button" data-student="${r.student.id}">${esc(r.student.name)}</button><small>${esc(r.student.level)}</small></td><td>${r.submitted}/${r.assigned} · ${r.completion}%</td><td>${r.missing} / ${r.late}<small>${r.overdue} bài đã quá hạn</small></td><td>${r.average ?? "—"}</td><td>${r.weak.length ? r.weak.map((s) => `<span class="badge amber">${s.label} ${s.score}/10</span>`).join(" ") : '<span class="small muted">Chưa có cảnh báo điểm</span>'}</td></tr>`).join("")}</tbody></table>`;
    else
      showEmpty(
        $("#class-table"),
        ["#class-search", "#class-state", "#class-skill"],
        {
          noMatch: "Không có sinh viên phù hợp",
          title: "Chưa có sinh viên được giao bài",
          text: "Giao bài đầu tiên để theo dõi tiến độ của lớp.",
        },
        list,
      );
    $$("[data-student]").forEach(
      (b) =>
        (b.onclick = () => {
          const r = summary.rows.find(
            (r) => r.student.id === Number(b.dataset.student),
          );
          $("#student-skill").innerHTML =
            `<h2>${esc(r.student.name)}</h2>${skillBars(r.skills)}<a class="btn mt" href="${href("teacher-grading")}?student=${r.student.id}">Xem bài nộp</a>`;
        }),
    );
  }
  $("#class-search").oninput = list;
  $("#class-state").onchange = list;
  $("#class-skill").onchange = list;
  list();
}
