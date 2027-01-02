import { sharedBackend, hasWallet, request, managementApi, courseApi } from "./services/shared-backend.js";
import { api } from "./api.js";
import { $, $$, esc, href, toast, empty, confirmAction, icon } from "./ui.js";
let computeGamification, gamifyChips, accountXp, initGamify, mountWordPopover, mountStudyTools;
const page = document.body.dataset.page,
  // data-role có thể khai báo nhiều vai trò cách nhau một dấu cách cho màn dùng chung.
  declaredRoles = (document.body.dataset.role || "").split(" ").filter(Boolean),
  role = declaredRoles[0];
const navigation = {
  student:LFSession.studyGroups,
  teacher: [
    {
      label: "Lớp học",
      items: [["teacher-dashboard", "Tổng quan lớp học", "chart"]],
    },
    {
      label: "Học liệu",
      items: [
        ["teacher-vocab-manage", "Quản lý từ vựng", "book"],
        ["teacher-content-build", "Xây dựng học liệu", "layers"],
        ["content-sources", "Nguồn học liệu", "video"],
      ],
    },
    {
      label: "Đánh giá",
      items: [
        ["teacher-assignment", "Giao bài tập", "clipboard"],
        ["teacher-grading", "Chấm bài & phản hồi", "checks"],
      ],
    },
  ],
  admin: [
    {
      label: "Hệ thống",
      items: [
        ["admin-dashboard", "Tổng quan hệ thống", "chart"],
        ["admin-user-management", "Người dùng", "users"],
      ],
    },
    {
      label: "Cấu hình",
      items: [
        ["admin-config", "Cấu hình học tập", "settings"],
        ["content-sources", "Nguồn học liệu", "video"],
      ],
    },
  ],
};
if(sharedBackend) for(const role of ["teacher","admin"])
  navigation[role][0].items.push(["reviews","Hồ sơ đầu vào","clipboard"]);
if(sharedBackend)navigation.admin[0].items.push(["features","Điều hành","settings"],["admin-ai","Trợ lý AI","sparkles"]);
if(sharedBackend)for(const role of ["teacher","admin"])navigation[role][1].items.push(["student-grammar","Giáo trình ngữ pháp","book"]);
const navItems = (name) => navigation[name].flatMap((group) => group.items);
const navMarkup = (groups, currentPage) =>
  groups
    .map((group) => {
      const links = group.items
        .map(
          ([slug, name, iconName, section,,tag]) =>
            `<a class="nav-link ${currentPage === slug && !section ? "active" : ""}" ${currentPage === slug && !section ? 'aria-current="page"' : ""} href="${href(slug)}${section ? "#/" + section : ""}"><span class="nav-icon">${icon(iconName)}</span>${name}${tag?`<span class="mini-tag">${tag}</span>`:""}</a>`,
        )
        .join("");
      if (group.collapsible)
        return `<details class="nav-group nav-fold" ${group.items.some(([slug]) => slug === currentPage) ? "open" : ""}><summary class="nav-label">${group.label}</summary>${links}</details>`;
      return `<div class="nav-group"><p class="nav-label">${group.label}</p>${links}</div>`;
    })
    .join("");
const roleNames = {
  guest: "Khách",
  student: "Sinh viên",
  teacher: "Giảng viên",
  admin: "Quản trị viên",
};
// Bỏ phần vai trò khi tên tài khoản đã chính là vai trò.
const accountLabel = (u) => u.name === roleNames[u.role] ? u.name : `${u.name} · ${roleNames[u.role]}`;
const demoOptions = (db) =>
  db.users
    .filter((u) => u.status === "active")
    .map(
      (u) =>
        `<option value="${u.id}">${esc(accountLabel(u))}</option>`,
    )
    .join("");
// Cùng cách viết tắt với khu tự học (chữ đầu của họ và tên) để ảnh đại diện không đổi khi chuyển trang.
const initialsOf = (name) => {
  const parts = String(name || "Bạn").trim().split(/\s+/);
  return (parts[0][0] + (parts.length > 1 ? parts.at(-1)[0] : "")).toUpperCase();
};
const accountCard = (user, db, g) => {
  const initials = initialsOf(user.name);
  if(g)return `<div class="sidebar-foot sidebar-account study-foot">
    ${accountXp(g)}
    <a class="account-top" href="${href("student-personal-learning")}#/profile">
      <span class="avatar" aria-hidden="true">${esc(initials)}</span>
      <span class="account-meta"><strong>${esc(user.name)}</strong><span>${esc(user.level||"B1")} · ${({A1:"Mới bắt đầu",A2:"Sơ cấp",B1:"Trung cấp",B2:"Trung cao cấp",C1:"Nâng cao",C2:"Thành thạo"})[user.level]||"Học viên"}</span></span>
      <span aria-hidden="true">›</span>
    </a></div>`;
  return `<div class="sidebar-foot sidebar-account"><div class="account-card"><div class="account-top"><span class="avatar" aria-hidden="true">${esc(initials)}</span><span class="account-meta"><strong>${esc(user.name)}</strong><span>${roleNames[user.role]}</span></span></div>${
    g
      ? accountXp(g)
      : `<p class="account-note">Không gian ${roleNames[user.role].toLowerCase()} · ${user.role === "admin" ? "Quản lý tài khoản và danh mục" : "Quản lý lớp học và học liệu"}.</p>`
  }<label class="account-demo">Đổi vai trò demo<select id="demo-user-sidebar" class="demo-select"><option value="">Chọn tài khoản</option>${demoOptions(db)}</select></label></div></div>`;
};
export const brand = `<a class="brand" href="${href("index")}"><span class="brand-icon" aria-hidden="true"><img src="${new URL("../assets/images/brand/logo-mark.svg", import.meta.url).href}" width="32" height="32" alt=""></span>LinguaFlow<span class="brand-dot">.</span></a>`;
function getSession() {
  try {
    return JSON.parse(sessionStorage.getItem("linguaflow.session"));
  } catch {
    return null;
  }
}
function notifySessionChange(){
  if(sharedBackend)try{localStorage.setItem("lf.session.change",crypto.randomUUID());}catch{}
}
export function login(user) {
  notifySessionChange();
  sessionStorage.setItem("linguaflow.session", JSON.stringify({ id: user.id }));
  const from=new URLSearchParams(location.search);
  const nextPage=LFSession.safe(from.get("next")||(declaredRoles.includes(user.role)&&LFSession.here()),user.role);
  if(nextPage){ location.assign(new URL(nextPage,new URL(href("student-dashboard"),location.origin)));return; }
  if(user.role==="student"&&page==="register"&&from.get("from")==="home"){
    const next=new Map([
      ["rewards",href("student-personal-learning")+"#/rewards"],["video",href("student-video")],["flashcards",href("student-flashcard")],
      ["dictation",href("student-listening")+"?lesson=plans"],["quiz",href("student-quiz")],
      ["writing",href("student-personal-learning")+"#/write"]
    ]);
    location.href=next.get(from.get("try"))||href("student-dashboard");
    return;
  }
  if(user.role==="student"&&page==="register"&&from.get("from")==="preview"){
    const level=["A2","B1","B2","C1"].includes(from.get("level"))?from.get("level"):"A2";
    location.href=href("visitor-preview")+"?level="+level+"&joined=1";
    return;
  }
  location.href = href(`${user.role}-dashboard`);
}
import {initVoice} from "./services/speech.js";
import {readWallet, wallet as liveWallet} from "./services/wallet.js";
function shell(user, db) {
  const nav = navigation[user.role] || [],
    current = navItems(user.role).find((n) => n[0] === page),
    g = computeGamification(db, user);
  if(sharedBackend && ["admin","teacher"].includes(user.role)){
    request("reviews").then(({rows})=>{
      const count=rows.filter(r=>r.state==="pending").length;
      document.querySelectorAll('a[href$="/reviews.html"]').forEach(a=>a.append(" ("+count+")"));
    }).catch(()=>{});
  }
  const firstName = user.name === roleNames[user.role] ? user.name.toLowerCase() : user.name.trim().split(/\s+/).at(-1);
  const initials = initialsOf(user.name);
  const avatar = `<span class="avatar" title="${esc(user.name)} · ${roleNames[user.role]}">${esc(initials)}</span>`;
  $("#app").innerHTML =
    `<aside class="sidebar" id="app-sidebar"><button class="icon-btn sidebar-close" aria-label="Đóng điều hướng">×</button>${brand}<nav aria-label="Điều hướng ${roleNames[user.role]}">${navMarkup(nav, page)}</nav>${accountCard(user, db, g)}</aside><button class="sidebar-backdrop" type="button" aria-label="Đóng điều hướng" tabindex="-1"></button><div class="workspace"><header class="topbar"><div class="row topbar-left"><button class="icon-btn mobile-menu" aria-label="Mở hoặc đóng điều hướng" aria-controls="app-sidebar" aria-expanded="false">${icon("menu")}</button><span class="topbar-title">${current?.[1] ?? "Không gian học tập"}</span></div><div class="row topbar-actions">${gamifyChips(g)}<label class="sr-only" for="demo-user">Chuyển tài khoản demo</label><select id="demo-user" class="demo-select" title="Đổi vai trò demo"><option value="">Đổi vai trò demo</option>${demoOptions(db)}</select>${g ? `<a class="profile" href="${href("student-personal-learning")}#/profile" aria-label="Hồ sơ học tập">${avatar}</a>` : `<div class="profile"><span class="profile-greeting">Chào ${esc(firstName)}</span>${avatar}</div>`}<button class="icon-btn" id="theme" aria-label="Đổi sáng tối">${icon("moon")}</button><button class="icon-btn" id="logout" aria-label="Đăng xuất" title="Đăng xuất">${icon("logout")}</button></div></header><main id="main"><div id="content"></div><div class="demo-bar"><span>Mock API · Dữ liệu lưu trên trình duyệt này</span><button id="simulate-error">Thử trạng thái lỗi</button><button id="reset-db">Khôi phục dữ liệu mẫu</button></div></main></div>`;
  const switchDemo = (event) => {
    const selected = db.users.find((u) => u.id === Number(event.target.value));
    if (selected) login(selected);
  };
  if(document.querySelector('meta[name="lf-trial"]')) {
    const notice=$(".demo-bar span");
    if(notice)notice.textContent="Học thử · Tiến độ lưu trên trình duyệt này";
  }
  $("#demo-user").onchange = switchDemo;
  LFSession.revealNav($("#app-sidebar nav"));
  $("#demo-user-sidebar")?.addEventListener("change", switchDemo);
  if (sharedBackend) {
    $('label[for="demo-user"]')?.remove();
    $("#demo-user").remove();
    $("#demo-user-sidebar")?.closest(".account-demo")?.remove();
    $(".demo-bar span").textContent = "Tiến độ được lưu theo tài khoản";
    $("#simulate-error").hidden = $("#reset-db").hidden = true;
  }
  $("#logout").onclick = async () => {
    if (sharedBackend) {
      try { await request("auth/logout",{}); } catch (e) { toast(e.message); return; }
    }
    notifySessionChange();
    sessionStorage.removeItem("linguaflow.session");
    location.href = href("index");
  };
  $(".topbar .mobile-menu").onclick = () =>
    setNavOpen(!$(".sidebar").classList.contains("open"), true);
  $("#simulate-error").onclick = () => {
    api.simulateError();
    render();
  };
  $("#reset-db").onclick = () =>
    confirmAction(
      "Khôi phục dữ liệu mẫu?",
      "Các thay đổi trên trình duyệt này sẽ bị thay thế bằng dữ liệu ban đầu.",
      async () => {
        await api.reset();
        await render();
        toast("Đã khôi phục dữ liệu mẫu.");
      },
    );
  $(".sidebar-close").onclick = () => setNavOpen(false, true);
  $(".sidebar-backdrop").onclick = () => setNavOpen(false, true);
  bindTheme();
}
// Drawer chỉ tồn tại ở màn hẹp; vẫn giữ trạng thái aria cho nút mở.
function setNavOpen(open, focus = false) {
  const sidebar = $(".sidebar"),
    toggle = $(".topbar .mobile-menu");
  if (!sidebar || !toggle) return;
  sidebar.classList.toggle("open", open);
  document.body.classList.toggle("nav-open", open);
  toggle.setAttribute("aria-expanded", String(open));
  if (open && focus) {
    // Ép style của drawer cập nhật trước khi focus; nếu không, trình duyệt bỏ qua
    // vì phần tử vẫn còn visibility:hidden ở lần tính style trước.
    sidebar.getBoundingClientRect();
    LFSession.revealNav(sidebar.querySelector("nav"));
    $(".sidebar-close")?.focus();
  } else if (!open && focus) toggle.focus();
}
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && $(".sidebar")?.classList.contains("open"))
    setNavOpen(false, true);
});
const desktopQuery = window.matchMedia("(min-width: 1025px)");
desktopQuery.addEventListener("change", (event) => {
  if (event.matches) setNavOpen(false);
});
let syncTheme;
export function bindTheme() {
  const b = $("#theme");
  if (!b) return;
  const sync = () => {
    const dark = document.body.classList.contains("dark");
    b.setAttribute("aria-pressed", String(dark));
    b.innerHTML = icon(dark ? "sun" : "moon");
  };
  sync();
  // Mỗi lần lưu sẽ vẽ lại trang. Gỡ hàm của nút cũ để không cộng dồn.
  window.removeEventListener("lf-surface",syncTheme);
  window.addEventListener("lf-surface",syncTheme=sync);
  b.onclick = () => {
    LFSession.apply(undefined,document.body.classList.contains("dark")?"light":"dark");
    sync();
  };
}
let disposers = [];
function disposeView() {
  disposers.forEach((dispose) => dispose());
  disposers = [];
}
window.addEventListener("pagehide", disposeView);
window.addEventListener("storage", (event) => {
  // SQLite pages read their own snapshot. A demo-cache write is not a server edit.
  if (sharedBackend || event.key !== "linguaflow.db.v1" || !$("#main")) return;
  try {
    api.reload();
    if (!$("#sync-banner")) {
      const banner = document.createElement("div");
      banner.id = "sync-banner";
      banner.className = "sync-banner";
      banner.setAttribute("role", "status");
      banner.innerHTML =
        '<span>Có dữ liệu mới từ tab khác. Bản đang soạn chưa bị thay thế.</span><button class="btn sm" id="sync-refresh">Tải dữ liệu mới</button>';
      $("#main")?.prepend(banner);
      $("#sync-refresh").onclick = () => {
        if ($("#modal").open) $("#modal").close();
        render();
      };
    }
    toast("Dữ liệu học tập vừa được cập nhật ở tab khác.");
  } catch (error) {
    toast(error.message);
  }
});
async function render() {
  disposeView();
  document.body.classList.remove("nav-open");
  try {
    LFSession.apply();
    const prepared = api.snapshot() ? null : api.init();
    if (role === "guest") {
      const [guest] = await Promise.all([import("./modules/guest.js"),prepared]);
      await guest.renderGuest(page, api, login, brand, bindTheme);
      return;
    }
    const [gamify, popover, study] = await Promise.all([
      import("./components/gamify.js"), import("./components/word-popover.js"),
      declaredRoles.includes("student") ? import("./components/study-tools.js") : null, prepared
    ]);
    ({computeGamification, gamifyChips, accountXp, initGamify}=gamify);
    mountWordPopover=popover.mountWordPopover;
    mountStudyTools=study?.mountStudyTools;
    const db = api.snapshot(),
      session = getSession(),
      user = sharedBackend ? (await request("auth/session")).user : db.users.find((u) => u.id === session?.id);
    if(!user&&role==="student"&&document.querySelector('meta[name="lf-trial"]')){
      location.replace(href("register")+"?from=link&next="+encodeURIComponent(LFSession.here()));return;
    }
    if (sharedBackend && !declaredRoles.includes(user?.role)) {
      $("#app").innerHTML = `<main class="card access-denied"><h1>${user ? "Bạn không có quyền mở trang này" : "Đăng nhập để tiếp tục"}</h1><a class="btn primary" href="${user ? href(user.role+"-dashboard") : href("index")+"?login=1&next="+encodeURIComponent(LFSession.here())}">${user ? "Về tổng quan" : "Đăng nhập"}</a></main>`;
      return;
    }
    if (sharedBackend && user) {
      sessionStorage.setItem("linguaflow.session",JSON.stringify({id:user.id}));
      // courseApi supplies the authorized users for this session. Never copy
      // the user's name and email into the browser-wide mock database.
    }
    // Chặn truy cập đường dẫn sai vai trò; không tự đăng nhập tài khoản đặc quyền.
    if (!user || user.status !== "active" || !declaredRoles.includes(user.role)) {
      $("#app").innerHTML =
        `<header class="guest-header">${brand}</header><main id="main" class="card demo-login">${empty("Chọn tài khoản để tiếp tục", "Đây là đăng nhập mô phỏng. Chọn đúng vai trò để mở không gian tương ứng.")}<div class="stack">${db.users
          .filter((u) => u.status === "active" && declaredRoles.includes(u.role))
          .map(
            (u) =>
              `<button class="btn primary" data-login="${u.id}">${esc(accountLabel(u))}</button>`,
          )
          .join(
            "",
          )}${!db.users.some((u) => u.status === "active" && declaredRoles.includes(u.role)) ? "<p>Không còn tài khoản hoạt động cho vai trò này.</p>" : ""}<a class="btn" href="${href("index")}">Trang chủ</a></div></main>`;
      $$("[data-login]").forEach(
        (b) =>
          (b.onclick = () =>
            login(db.users.find((u) => u.id === Number(b.dataset.login)))),
      );
      return;
    }
    const activeApi=sharedBackend ? await courseApi(api) : api;
    let features;
    if(user.role==="student"){
      if(sharedBackend){
        features=await (await import("./modules/guides.js")).learnerGate(page);
        if(!features)return;
      }
      document.documentElement.dataset.student=user.id;
      initVoice(user.id);
      if(hasWallet)await readWallet().catch(()=>null);
    }
    LFSession.apply(user.id);
    shell(user, activeApi.snapshot());
    if(hasWallet&&user.role==="student")$(".topbar-actions").insertAdjacentHTML("afterbegin",
      `<a class="lf-wallet" href="${href("student-personal-learning")}#/rewards" title="Ví phần thưởng"><span data-live-coins>${liveWallet?liveWallet.balance+" xu":"Mở ví"}</span></a>`);
    initGamify(activeApi, user);
    if (user.role === "student") disposers.push(mountStudyTools(user));
    disposers.push(mountWordPopover(activeApi));
    $("#content").innerHTML =
      '<div class="loading" aria-busy="true">Đang tải dữ liệu…</div>';
    if(!sharedBackend)await api.list("users");
    const context = {
      api: activeApi,
      user,
      db: activeApi.snapshot(),
      refresh: render,
      cleanup: (dispose) => disposers.push(dispose),
    };
    if (sharedBackend && page === "content-sources") context.api = await managementApi();
    if (sharedBackend && page === "student-video") context.sharedLibrary = await request("library");
    if(page==="admin-ai"){
      if(sharedBackend)await (await import("./modules/admin-ai.js")).mountAdminAI($("#content"));
      else $("#content").innerHTML=empty("Cần chạy bản máy chủ","Bản trình duyệt không gọi AI nên chưa có số liệu để theo dõi.");
      return;
    }
    // Màn dùng chung có nhiều vai trò: chọn module theo vai trò của người đang đăng nhập.
    if(sharedBackend && page==="student-grammar" && !(user.role==="student" && location.search.includes("classic=1"))){
      await (await import("./components/grammar/index.js")).mountGrammar(context);
      return;
    }
    if (user.role === "student") await (await import("./modules/student.js")).renderStudent(page, context);
    if(features)(await import("./modules/guides.js")).guide(page,features,user).catch(()=>toast("Chưa tải được hướng dẫn.","error"));
    if (user.role === "teacher") await (await import("./modules/teacher.js")).renderTeacher(page, context);
    if (user.role === "admin") await (await import("./modules/admin.js")).renderAdmin(page, context);
  } catch (error) {
    const target = $("#content") || $("#app");
    target.innerHTML = `<div class="card empty"><h1>Chưa tải được dữ liệu</h1><p class="error-note">${esc(error.message)}</p><button class="btn primary" id="retry">Thử lại</button> <button class="btn" id="recover">Khôi phục dữ liệu mẫu</button></div>`;
    $("#retry").onclick = render;
    if(sharedBackend)$("#recover").remove();
    else $("#recover").onclick = () =>
      confirmAction(
        "Khôi phục dữ liệu?",
        "Các thay đổi đã lưu trên trình duyệt này sẽ bị xóa.",
        async () => {
          await api.reset();
          await render();
        },
      );
  }
}
render();
