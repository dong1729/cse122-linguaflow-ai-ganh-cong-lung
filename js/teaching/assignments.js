import {
  $,
  $$,
  esc,
  href,
  heading,
  field,
  select,
  textarea,
  options,
  showEmpty,
  searchable,
  badge,
  toast,
  showModal,
} from "../ui.js";
import { sharedBackend } from "../services/shared-backend.js";
import { SKILLS, studentName } from "../domain/analytics.js";
import { keywordsFrom, isLate } from "../domain/assessment.js";
// The editor labels the fields in Vietnam time, including for teachers abroad.
const vietnamTime = {timeZone:"Asia/Ho_Chi_Minh"};
function localDateField(value) {
  if (!value) return "";
  const d = new Date(value);
  return d.toLocaleDateString("sv-SE",vietnamTime)+"T"+
    d.toLocaleTimeString("en-GB",{...vietnamTime,hour:"2-digit",minute:"2-digit"});
}
export function teacherAssignments({ api, user }) {
  const root = $("#content");
  root.innerHTML =
    heading(
      "Giao bài theo kỹ năng, theo dõi từng sinh viên",
      "Mục tiêu, từ khóa, học liệu và hạn nộp được đồng bộ sang bài tập sinh viên.",
      `<button class="btn primary" id="create-assignment">+ Giao bài mới</button>`,
    ) +
    `<div class="toolbar"><input id="assignment-search" aria-label="Tìm bài giao" placeholder="Tìm bài giao…"><select id="assignment-skill" aria-label="Kỹ năng bài giao"><option value="">Tất cả kỹ năng</option>${options(Object.entries(SKILLS).map(([id, name]) => ({ id, name })))}</select><select id="assignment-state" aria-label="Lọc tiến độ nộp"><option value="">Tất cả trạng thái nộp</option><option value="missing">Có sinh viên chưa nộp</option><option value="late">Có sinh viên nộp muộn</option></select></div><div class="stack" id="assignments"></div>`;
  function edit(row = {}) {
    const db = api.snapshot(),
      students = db.users.filter(
        (u) => u.role === "student" && u.status === "active",
      ),
      lockedIds = (row.studentIds || []).filter(
        (id) => !students.some((s) => s.id === id),
      );
    showModal(
      row.id ? "Sửa bài giao" : "Giao bài theo kỹ năng",
      field(
        "title",
        "Tên bài tập",
        row.title,
        "text",
        'required maxlength="120"',
      ) +
        `<div class="grid two">${select(
          "type",
          "Kỹ năng",
          Object.entries(SKILLS).map(([id, name]) => ({ id, name })),
          row.type || "writing",
        )}${select("level", "Cấp độ mục tiêu", ["A2", "B1", "B2", "C1"], row.level || "B1")}</div>` +
        textarea(
          "description",
          "Yêu cầu & tiêu chí đánh giá",
          row.description,
          'required maxlength="3000"',
        ) +
        field("opensAt","Mở bài từ (giờ Việt Nam, để trống nếu giao ngay)",localDateField(row.opensAt),"datetime-local","")+
        field(
          "dueAt",
          "Hạn nộp (giờ Việt Nam)",
          localDateField(row.dueAt),
          "datetime-local",
          "required",
        ) +
        `<div class="grid two">${field("targetWords", "Số từ mục tiêu", row.targetWords || 80, "number", 'required min="10" max="1500"')}${field("keywords", "Từ khóa bắt buộc (phân cách dấu phẩy)", (row.keywords || []).join(", "), "text", 'maxlength="300"')}</div><label class="inline-check"><input name="allowLate" type="checkbox" ${row.allowLate ? "checked" : ""}>Cho phép nộp muộn (vẫn gắn nhãn cảnh báo)</label><div id="assignment-resource"></div><fieldset><legend>Giao cho sinh viên</legend>${students.map((s) => `<label class="option"><input name="student-${s.id}" type="checkbox" ${(row.studentIds || []).includes(s.id) ? "checked" : ""}>${esc(s.name)} · ${esc(s.level)}${s.classId?" · "+esc(s.classId):""}</label>`).join("")}${lockedIds.map((id) => `<label class="option"><input name="student-${id}" type="checkbox" checked>${esc(studentName(db, id))} · không còn hoạt động</label>`).join("")}</fieldset>` +
        select(
          "status",
          "Trạng thái",
          [
            { id: "active", name: "Đang giao" },
            { id: "archived", name: "Lưu trữ" },
          ],
          row.status || "active",
        ),
      async (data, form) => {
        const studentIds = $$('input[name^="student-"]:checked', form).map(
          (el) => Number(el.name.split("-")[1]),
        );
        if (!studentIds.length) throw Error("Chọn ít nhất một sinh viên.");
        if (!data.title.trim() || !data.description.trim())
          throw Error("Tên và yêu cầu không được trống.");
        const due=data.dueAt+":00+07:00",opens=data.opensAt?data.opensAt+":00+07:00":null;
        if(opens&&!(Date.parse(opens)<Date.parse(due)))throw Error("Giờ mở phải sớm hơn hạn nộp.");
        if (!Number.isFinite(+new Date(due)))
          throw Error("Hạn nộp không hợp lệ.");
        if (!sharedBackend && !row.id && new Date(due) <= new Date())
          throw Error("Bài mới cần hạn nộp trong tương lai.");
        if (
          !Number.isInteger(Number(data.targetWords)) ||
          Number(data.targetWords) < 10 ||
          Number(data.targetWords) > 1500
        )
          throw Error("Mục tiêu từ 10–1500 từ.");
        if (["vocabulary", "listening"].includes(data.type) && !data.resourceId)
          throw Error("Chọn học liệu phù hợp kỹ năng.");
        await api.transaction((current, put) => {
          const existing = current.assignments.find((a) => a.id === row.id);
          if((existing?.revision||0)!==(row.revision||0))throw Error("Bài đã được sửa ở tab khác.");
          if(!existing&&current.assignments.some(r=>r.teacherId===user.id&&r.title===data.title.trim()&&r.dueAt===due&&r.status==="active"&&r.studentIds.some(i=>studentIds.includes(i))))throw Error("Đã giao cùng bài và thời hạn.");
          if (existing && existing.teacherId !== user.id)
            throw Error("Bạn không sở hữu bài giao này.");
          const subs = current.submissions.filter(
            (s) => s.assignmentId === row.id,
          );
          if (subs.some((s) => !studentIds.includes(s.studentId)))
            throw Error("Không bỏ sinh viên đã nộp khỏi danh sách.");
          if (subs.length && data.type !== row.type)
            throw Error("Không đổi kỹ năng sau khi có bài nộp.");
          put("assignments", {
            id: row.id,
            title: data.title.trim(),
            description: data.description.trim(),
            type: data.type,
            level: data.level,
            dueAt: due, opensAt:opens, expectedRevision:row.revision||0, revision:(row.revision||0)+1,
            targetWords: Number(data.targetWords),
            keywords: keywordsFrom(data.keywords),
            allowLate: data.allowLate === "on",
            studentIds,
            teacherId: user.id,
            resourceId: data.resourceId ? Number(data.resourceId) : null,
            resourceType:
              data.type === "listening" ? "listeningLessons" : "vocabSets",
            status: data.status,
          });
        });
        toast("Đã đồng bộ bài giao đến sinh viên.");
        list();
      },
    );
    function resource() {
      const type = $("[name=type]", $("#editor")).value,
        table = type === "listening" ? "listeningLessons" : "vocabSets",
        // Giữ học liệu đang gắn dù đã lưu trữ, nếu không lưu lại sẽ gỡ mất nó.
        currentId = row.resourceId && row.resourceType === table ? row.resourceId : "",
        active = db[table].filter((r) => r.status === "active"),
        archived = currentId && !active.some((r) => r.id === currentId)
          ? [{ id: currentId, name: `${db[table].find((r) => r.id === currentId)?.title || "Học liệu hiện tại"} (đã lưu trữ)` }]
          : [];
      $("#assignment-resource").innerHTML = select(
        "resourceId",
        type === "listening" ? "Bài nghe đính kèm" : "Bộ từ đính kèm",
        [
          { id: "", name: "Không đính kèm" },
          ...archived,
          ...active,
        ],
        currentId,
      );
    }
    $("[name=type]", $("#editor")).onchange = resource;
    resource();
  }
  function list() {
    const db = api.snapshot(),
      rows = db.assignments
        .filter(
          (a) =>
            a.teacherId === user.id &&
            searchable(a.title).includes(
              searchable($("#assignment-search").value),
            ) &&
            (!$("#assignment-skill").value ||
              a.type === $("#assignment-skill").value),
        )
        .filter((a) => {
          const state = $("#assignment-state").value,
            subs = db.submissions.filter((s) => s.assignmentId === a.id);
          return (
            !state ||
            (state === "missing" && subs.length < a.studentIds.length) ||
            (state === "late" && subs.some((s) => isLate(s, s?.brief || a)))
          );
        });
    if (rows.length)
      $("#assignments").innerHTML = rows
          .map((a) => {
            const subs = db.submissions.filter((s) => s.assignmentId === a.id);
            return `<section class="card"><div class="card-head"><div><span class="badge">${SKILLS[a.type]} · ${esc(a.level)}</span> ${badge(a.status)}<h2 class="mt">${esc(a.title)}</h2></div><button class="btn" data-edit="${a.id}" ${a.restrictedRoster?"disabled":""}>${a.restrictedRoster?"Danh sách đã đổi lớp · chỉ xem":"Sửa bài giao"}</button></div><p>${esc(a.description)}</p><div class="row between small"><span>Hạn ${new Date(a.dueAt).toLocaleString("vi-VN",vietnamTime)}</span><strong>${subs.length}/${a.studentIds.length} đã nộp</strong></div><p class="small muted">Từ khóa: ${esc((a.keywords||[]).join(", ") || "Không bắt buộc")} · ${a.targetWords} từ · ${a.allowLate ? "Cho phép nộp muộn" : "Đóng khi hết hạn"}</p><details><summary>Trạng thái từng sinh viên</summary><div class="table-wrap"><table><thead><tr><th>Sinh viên</th><th>Trạng thái</th><th>Điểm</th><th>Xem bài</th></tr></thead><tbody>${a.studentIds
              .map((id) => {
                const sub = subs.find((s) => s.studentId === id);
                return `<tr><td>${esc(studentName(db, id))}</td><td>${sub ? badge(sub.status) : badge("notSubmitted")} ${isLate(sub, sub?.brief || a) ? '<span class="badge amber">Nộp muộn</span>' : ""}</td><td>${sub?.score ?? "—"}</td><td>${sub ? `<a class="btn sm" href="${href("teacher-grading")}?submission=${sub.id}">Chấm / xem</a>` : "—"}</td></tr>`;
              })
              .join("")}</tbody></table></div></details></section>`;
          })
          .join("");
    else
      showEmpty(
        $("#assignments"),
        ["#assignment-search", "#assignment-skill", "#assignment-state"],
        {
          noMatch: "Không có bài giao phù hợp",
          title: "Chưa có bài giao",
          text: "Bấm “Giao bài mới” để tạo bài đầu tiên cho sinh viên.",
        },
        list,
      );
    $$("[data-edit]").forEach(
      (b) =>
        (b.onclick = () =>
          edit(db.assignments.find((a) => a.id === Number(b.dataset.edit)))),
    );
  }
  $("#create-assignment").onclick = () => edit();
  $("#assignment-search").oninput = list;
  $("#assignment-skill").onchange = list;
  $("#assignment-state").onchange = list;
  list();
  if(new URL(location.href).searchParams.get("draft")==="review"){
    const key="lf.teach.2."+LFSession.scope+"."+user.id;
    try{
      const draft=JSON.parse(sessionStorage.getItem(key));
      if(draft?.description&&draft?.title){
        edit({title:draft.title,description:draft.description,type:"writing",targetWords:30});
        history.replaceState(null,"",location.pathname);
        sessionStorage.removeItem(key);
      }
    }catch{toast("Không mở được bản nháp. Hãy trở lại báo cáo.","error")}
  }
}
