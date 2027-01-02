import { libraryView } from "./student/library.js";
import { esc, toast } from "../../ui.js";
import {
  curriculum,
  copyGroup,
  download,
  importGroups,
} from "../../services/grammarService.js";
import { editable, grade, validate } from "../../types/grammar.js";
import { view, feedback } from "./student/view.js";
import { editor, button } from "./instructor/editor.js";

export async function mountGrammar({ user, api, cleanup }) {
  const root = document.getElementById("content");
  const staff = user.role !== "student";
  let { groups, notes, rev, viewOnly } = await curriculum();
  let g = groups[0],
    l = g?.lessons[0],
    editing = staff,
    dirty = false,
    tab = 0,
    noteDirty = false,
    busy = false;
  const params=new URLSearchParams(location.search);
  const library=!staff && params.get("view")==="library";
  const resumeKey="lf.grammar.last."+user.id;
  if(!staff){
    const requested=params.get("lesson");
    const group=groups.find(x=>x.lessons.some(y=>y.id===requested));
    if(group) select(group,group.lessons.find(y=>y.id===requested));
  }
  const uid = () => crypto.randomUUID();
  const warn = (e) => toast(e.message, "error");
  const pending = () => dirty || noteDirty;
  const leave = (e) => {
    if (pending()) {
      e.preventDefault();
      e.returnValue = true;
    }
  };
  window.addEventListener("beforeunload", leave);
  cleanup(() => window.removeEventListener("beforeunload", leave));
  function tree() {
    return groups
      .map((group, i) => {
        const done = group.lessons.filter((x) => notes[x.id]?.completed).length;
        return `<details ${g === group ? "open" : ""}><summary>${esc(group.title)} <small>${group.status === "draft" ? "Nháp" : staff ? group.lessons.length : done + "/" + group.lessons.length}</small></summary>
 ${editing ? button("group", "Quản lý nhóm", i) : ""}
 ${group.lessons.map((x, j) => `<button class="gc-leaf" aria-pressed="${x === l}" data-do="pick" data-i="${i}" data-j="${j}">${notes[x.id]?.star ? "★ " : ""}${notes[x.id]?.completed ? "✓ " : ""}${esc(x.title)} <small>${x.status === "draft" ? "Nháp" : x.level}</small></button>`).join("")}</details>`;
      })
      .join("");
  }
  function render() {
    if(library) return libraryView(root, groups, notes, resumeKey, viewOnly);
    if(!staff && l) {
      try{localStorage.setItem(resumeKey,l.id)}catch{}
    }
    const mobile = matchMedia("(max-width:760px)").matches;
    root.innerHTML = `<section class="gc"><div class="gc-top"><div><small>LINGUAFLOW / GRAMMAR</small><h1>Ngữ pháp</h1></div>
 <div class="row">${staff ? button("mode", editing ? "Xem trước như học viên" : "Trở lại chỉnh sửa") + (editing ? button("addGroup", "+ Nhóm") + button("export", "Xuất JSON") + button("import", "Nhập JSON") + '<input hidden type="file" id="gc-import" accept=".json">' : "") + button("save", "Lưu giáo trình") : '<a class="btn primary sm" href="?view=library">Tất cả bài học</a><a class="btn sm" href="student-personal-learning.html#/grammar">Ôn nhanh & sổ lỗi</a><a class="btn sm" href="?classic=1">Bài tập bổ sung</a><a class="btn sm" id="lab-link" href="grammar-lab.html">Phòng thực hành ↗</a>'}</div></div>
 <p id="gc-info" role="status">${staff ? (editing ? "Chỉ bài và nhóm cùng xuất bản mới hiển thị với học viên." : "Xem trước gồm cả bản nháp. Điểm thử không được lưu.") + (dirty ? " • Chưa lưu" : "") : viewOnly ? "Đang ở chế độ chỉ đọc." : ""}</p>
 <div class="gc-grid"><details class="gc-tree" ${mobile && l ? "" : "open"}><summary>Mục lục · ${groups.length} nhóm</summary><div id="gc-list">${tree()}</div></details>
 <article>${editing ? editor(g, l, user) : l ? view(l, tab, notes[l.id] || {}, staff, viewOnly) : "Chưa có bài học. Chọn nhóm khác."}</article></div></section>`;
  }
  function select(group, lesson = group?.lessons[0]) {
    g = group;
    l = lesson;
    tab = 0;
    noteDirty = false;
  }
  function changed() {
    dirty = true;
    render();
  }
  function mutate(action, i) {
    if (action === "addGroup") {
      const group = {
        id: uid(),
        owner: user.id,
        title: "Nhóm mới",
        status: "draft",
        lessons: [],
      };
      groups.push(group);
      select(group);
      return changed();
    }
    if (action === "cloneGroup") {
      const copy = copyGroup(g, user);
      copy.title = (copy.title + " (bản sao)").slice(0, 140);
      groups.push(copy);
      select(copy);
      return changed();
    }
    if (!editable(user, g)) return;
    if (action === "addLesson" || action === "cloneLesson") {
      l =
        action === "addLesson"
          ? {
              title: "Bài mới",
              minutes: 10,
              level: "A2",
              goal: "",
              sections: [],
              exercises: [],
            }
          : structuredClone(l);
      l.id = uid();
      l.status = "draft";
      g.lessons.push(l);
    } else if (action === "addSection")
      l.sections.push({ type: "Công thức", text: "" });
    else if (action === "addExercise")
      l.exercises.push({
        type: "choice",
        options: [],
        prompt: "",
        hint: "",
        reason: "",
        answer: "",
      });
    else {
      const [, type, op] =
        action.match(/^(group|lesson|section|exercise)(Up|Down|Delete)$/) || [];
      if (!type) return;
      const items =
        type === "group"
          ? groups
          : type === "lesson"
            ? g.lessons
            : l[type + "s"];
      const idx =
        type === "group"
          ? groups.indexOf(g)
          : type === "lesson"
            ? g.lessons.indexOf(l)
            : i;
      if (op === "Delete") {
        if (!confirm("Xóa mục này và toàn bộ nội dung bên trong?")) return;
        items.splice(idx, 1);
        if (type === "group") select(groups[idx] || groups[0]);
        if (type === "lesson") select(g, items[idx] || items[0]);
      } else {
        const dest = idx + (op === "Up" ? -1 : 1);
        if (!items[dest]) return;
        [items[idx], items[dest]] = [items[dest], items[idx]];
      }
    }
    changed();
  }
  root.oninput = (e) => {
    const el = /** @type {HTMLInputElement} */ (e.target);
    if (el.closest("#gc-notes")) noteDirty = true;
    if (el.closest("#gc-practice")) {
      root.querySelector("#gc-score").textContent = "";
      const panel = root.querySelector("#gc-mark" + el.name.slice(1));
      if (panel) panel.replaceChildren();
    }
    if (!editing || !el.dataset.field || !editable(user, g)) return;
    const [prefix, index, key] = el.dataset.field.split(".");
    const obj = prefix === "g" ? g : prefix === "l" ? l : l[prefix][index];
    const name = key || index;
    obj[name] =
      name === "minutes"
        ? Number(el.value)
        : name === "options"
          ? el.value
              .split("\n")
              .map((s) => s.trim())
              .filter(Boolean)
          : el.value;
    dirty = true;
    root.querySelector("#gc-info").textContent = "Chưa lưu thay đổi";
    if (name === "type") {
      if (el.value === "choice") obj.options ??= [];
      render();
    }
  };
  root.onchange = async (e) => {
    const input = /** @type {HTMLInputElement} */ (e.target);
    if (input.id !== "gc-import" || !editing) return;
    try {
      const copies = await importGroups(input.files[0], user);
      if (!copies.length) return;
      validate([...groups, ...copies]);
      groups.push(...copies);
      select(copies[0]);
      changed();
    } catch (err) {
      warn(err);
    } finally {
      // Bỏ tệp đã chọn, nếu không sửa tệp rồi chọn lại cùng tên sẽ không có gì xảy ra.
      input.value = "";
    }
  };
  async function task(fn) {
    if (busy) return;
    busy = true;
    root.inert = true;
    try {
      await fn();
    } catch (err) {
      warn(err);
    } finally {
      busy = false;
      root.inert = false;
    }
  }
  root.onclick = async (e) => {
    const b = /** @type {HTMLElement} */ (e.target).closest("[data-do]");
    if (!(b instanceof HTMLElement) || busy) return;
    const a = b.dataset.do,
      i = Number(b.dataset.i);
    if (noteDirty && ["pick", "tab"].includes(a)) {
      if (!confirm("Rời mục này và bỏ ghi chú chưa lưu?")) return;
      noteDirty = false;
    }
    try {
      if (a === "tab") {
        tab = i;
        return render();
      }
      if (a === "pick" || a === "group") {
        select(groups[i], groups[i].lessons[Number(b.dataset.j)]);
        if(!staff && l) history.replaceState(null,"","?lesson="+encodeURIComponent(l.id));
        return render();
      }
      if (a === "card" && !staff && !viewOnly)
        return task(async () => {
          const word = l.title.trim();
          if (
            api
              .snapshot()
              .personalWords.some(
                (r) =>
                  r.studentId === user.id &&
                  r.word.toLowerCase() === word.toLowerCase(),
              )
          )
            throw Error("Thẻ này đã có trong sổ từ.");
          const meaning = (
            l.sections.find((b) => b.type === "Công thức")?.text || l.goal
          ).slice(0, 500);
          await api.save("personalWords", {
            studentId: user.id,
            word,
            meaning,
            status: "review",
            phonetic: "",
            nextReviewAt: new Date().toISOString(),
          });
          toast("Đã thêm vào thẻ cá nhân.");
        });
      if (!staff) return;
      if (a === "mode") {
        if (editing) validate(groups);
        editing = !editing;
        tab = 0;
        return render();
      }
      if (a === "save")
        return task(async () => {
          const result = await curriculum({
            action: "save",
            groups: validate(groups),
            rev,
          });
          rev = result.rev;
          dirty = false;
          render();
          toast("Đã lưu giáo trình.");
        });
      if (a === "export") return download(groups);
      if (a === "import") return document.getElementById("gc-import").click();
      if (editing) mutate(a, i);
    } catch (err) {
      warn(err);
    }
  };
  root.onsubmit = (e) => {
    e.preventDefault();
    const form = /** @type {HTMLFormElement} */ (e.target);
    const fields = new FormData(form);
    task(async () => {
      if (form.id === "gc-notes" && !staff && !viewOnly) {
        const { data } = await curriculum({
          action: "note",
          noteVersion: notes[l.id]?.noteVersion || 0,
          lesson: l.id,
          rev,
          note: fields.get("note"),
          star: fields.has("star"),
        });
        notes[l.id] = data;
        noteDirty = false;
        render();
        toast("Đã lưu ghi chú.");
        return;
      }
      if (form.id !== "gc-practice" || viewOnly) return;
      const answers = l.exercises.map((_, i) => fields.get("a" + i));
      if (staff) return feedback(l, grade(l, answers));
      const { data, result } = await curriculum({
        action: "attempt",
        lesson: l.id,
        rev,
        answers,
      });
      notes[l.id] = data;
      render();
      feedback(l, result);
      answers.forEach((v, i) => {
        const item = /** @type {HTMLFormElement} */ (
          document.getElementById("gc-practice")
        ).elements.namedItem("a" + i);
        if (item instanceof RadioNodeList || item instanceof HTMLInputElement)
          item.value = v;
      });
      root.querySelector("#gc-score").textContent += " · Đã lưu";
    });
  };
  render();
  cleanup(() => {
    root.onclick = null;
    root.onsubmit = null;
    root.oninput = null;
    root.onchange = null;
  });
  if (!staff) {
    let loading = false;
    async function sync() {
      if (loading || busy || document.hidden || !root.isConnected) return;
      loading = true;
      try {
        const fresh = await curriculum(undefined, rev);
        if (busy) return;
        if (fresh.rev === rev) {
          if (fresh.viewOnly !== viewOnly) {
            viewOnly = fresh.viewOnly;
            if (!noteDirty) render();
            else
              root.querySelector("#gc-info").textContent =
                "Quyền ghi đã thay đổi. Hãy sao chép ghi chú trước khi tải lại.";
          }
          return;
        }
        if (
          noteDirty ||
          root.querySelector(
            "#gc-practice:focus-within, #gc-practice input:checked, #gc-practice input:not([type=radio]):valid",
          )
        ) {
          root.querySelector("#gc-info").innerHTML =
            'Giáo trình vừa thay đổi. <a href="?">Tải lại bản mới</a>';
          return;
        }
        groups = fresh.groups;
        notes = fresh.notes;
        rev = fresh.rev;
        viewOnly = fresh.viewOnly;
        const group = groups.find((x) => x.id === g?.id) || groups[0];
        select(
          group,
          group?.lessons.find((x) => x.id === l?.id),
        );
        render();
      } catch (err) {
        root.querySelector("#gc-info").textContent = err.message;
      } finally {
        loading = false;
      }
    }
    const timer = setInterval(sync, 5000);
    window.addEventListener("focus", sync);
    cleanup(() => {
      clearInterval(timer);
      window.removeEventListener("focus", sync);
    });
  }
}
