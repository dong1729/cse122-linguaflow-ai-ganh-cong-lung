// Bộ 12 tư thế trong lumi-skills.webp, thứ tự theo hàng từ trái sang phải.
import {dress} from "./wardrobe.js";
import {wallet} from "../services/wallet.js";
import {remember} from "../services/device-memory.js";
window.addEventListener("lf-wallet",({detail})=>{
  for(const el of document.querySelectorAll(".lumi-banner"))dress(el.querySelector(".lumi-model"),+el.dataset.pose,detail?.equipped);
});
const guides = {
  video: [
    0,
    "Học qua video",
    "Bấm mốc thời gian để phát lại một câu. Bấm vào từ để tạm dừng và xem nghĩa ngay dưới video.",
  ],
  flashcard: [1, "Thẻ từ vựng", "Đọc từ thành tiếng và đặt một câu của riêng bạn trước khi lật thẻ."],
  listening: [
    2,
    "Luyện nghe",
    "Nghe một lượt trước khi nhìn phụ đề. Nghe lại câu còn thiếu và so sánh từng từ.",
  ],
  pronunciation: [3, "Phát âm", "Hãy thử đọc thật chậm, sau đó nghe lại mẫu và đọc theo nhịp tự nhiên."],
  reading: [
    4,
    "Luyện đọc",
    "Đọc lướt tìm ý chính trước. Khi đọc lại, thử tìm câu nào trong đoạn hỗ trợ đáp án.",
  ],
  quiz: [5, "Trắc nghiệm", "Khi chọn sai, đọc phần giải thích và thử thay một từ để tạo câu đúng."],
  write: [6, "Luyện viết", "Viết một câu chủ đề, thêm một ví dụ và đọc lại để kiểm tra thì của động từ."],
  dictionary: [
    7,
    "Từ điển",
    "Thử tra explaining hoặc ignored. Bạn có thể đổi chiều để tìm từ tiếng Anh từ nghĩa tiếng Việt.",
  ],
  rewards: [
    8,
    "Phần thưởng",
    "Nhận xu sau khi hoàn thành nhiệm vụ rồi chọn nền hoặc khung bạn muốn sử dụng.",
  ],
  path: [9, "Lộ trình", "Chọn một chặng để xem các bài trong chặng đó. Quay lại ôn một bài khi bạn quên từ."],
  talk: [
    10,
    "Hội thoại",
    "Thay tên người, thời gian hoặc địa điểm trong câu mẫu để luyện một hội thoại mới.",
  ],
  grammar: [11, "Ngữ pháp", "So sánh hai ví dụ cùng một cấu trúc và tự giải thích vì sao động từ thay đổi."],
  submission: [6, "Bài tập", "Đối chiếu yêu cầu, số từ và thời hạn trước khi nộp bài cho giảng viên."],
  dashboard: [
    12,
    "Tổng quan",
    "Hãy bắt đầu với các thẻ đến hạn, nghe một đoạn ngắn rồi viết một câu có từ vừa học.",
  ],
  planner: [9, "Lịch học", "Chọn ngày để xem bài tập và chia nhỏ thời gian luyện tập trong tuần."],
  profile: [8, "Hồ sơ", "Điều chỉnh mục tiêu hằng ngày theo thời gian bạn có thể dành cho tiếng Anh."],
  focus: [4, "Phòng tự học", "Chọn một việc cụ thể trước khi bắt đầu phiên học."],
  placement: [5, "Gợi ý trình độ", "Dùng kết quả để chọn độ khó và thử lại khi bạn đã sẵn sàng."],
  teacher: [11, "Giảng viên", "Kiểm tra học liệu, đối tượng được giao và thời hạn trước khi giao bài."],
  admin: [7, "Quản trị", "Kiểm tra vai trò và trạng thái hoạt động của tài khoản trước khi lưu thay đổi."],
};
const aliases = {
  read: "reading",
  chat: "talk",
  listen: "listening",
  pron: "pronunciation",
  speak: "pronunciation",
  flashcards: "flashcard",
  exams: "quiz",
  onboard: "path",
};
const roleGuides = {
  "teacher-dashboard": [11, "Lớp học", "Lọc sinh viên cần hỗ trợ theo kỹ năng để lên kế hoạch ôn tập."],
  "teacher-grading": [5, "Chấm bài", "Đọc lại tiêu chí chấm và thêm nhận xét cụ thể để sinh viên sửa bài."],
  "teacher-assignment": guides.teacher,
  "teacher-vocab-manage": [1, "Kho từ vựng", "Thêm ví dụ có ngữ cảnh cho mỗi từ để học viên dễ ghi nhớ."],
  "teacher-content-build": [6, "Học liệu", "Kiểm tra đáp án và lời giải trước khi công bố bài luyện."],
  "content-sources": [
    0,
    "Nguồn học liệu",
    "Xem lại quyền sử dụng và kiểm tra phụ đề trước khi dùng video trong lớp.",
  ],
  "admin-dashboard": [11, "Tổng quan hệ thống", "Theo dõi số tài khoản và học liệu đang hoạt động."],
  "admin-config": [9, "Cấu hình", "Xem lại các thay đổi trước khi lưu cấu hình chung."],
};
const app = document.getElementById("app");
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const root = document.documentElement;
const still = () => reduce.matches || root.dataset.motion === "off" || root.dataset.lumiMotion === "off";
function setMotion(choice = localStorage.getItem("lf-welcome-motion")) {
  root.dataset.lumiMotion = choice === "off" ? "off" : "on";
  for (const b of app.querySelectorAll(".lumi-motion")) {
    b.textContent = still() ? "▷" : "Ⅱ";
    b.title = reduce.matches
      ? "Thiết bị đang giảm chuyển động"
      : still()
        ? "Bật chuyển động"
        : "Dừng chuyển động";
    b.setAttribute("aria-label", b.title);
    b.disabled = reduce.matches || root.dataset.motion === "off";
  }
}
function motionButton() {
  const area = app.querySelector(".topbar-actions,.topbar .top-actions");
  if (!area || area.querySelector(".lumi-motion")) return;
  const trigger = area.querySelector("#theme,[data-theme-toggle]");
  if (!trigger) return;
  const b = document.createElement("button");
  b.type = "button";
  b.className = "lumi-motion icon-btn";
  b.onclick = () => {
    const choice = still() ? "on" : "off";
    remember("lf-welcome-motion", choice);
    setMotion(choice);
  };
  trigger.before(b);
  setMotion();
}
function guideKey() {
  const page = document.body.dataset.page;
  if (page) return page.replace(/^student-/, "");
  const route = location.hash.slice(2).split(/[?&/]/)[0];
  return aliases[route] || route;
}
import {icon} from "../ui.js";
function studentDock(view,key){
  if(!document.body.dataset.page?.startsWith("student-")&&!window.LF_MEMBER_USER_ID)return;
  const links=LFSession.dock;
  const dock=app.querySelector(".lf-dock")||document.createElement("nav");
  const active=location.hash==="#/practice"?"practice":links.some(([id])=>id===key)?key:"practice";
  dock.hidden=!!view.querySelector(".lf-lab,.video-lesson");
  if(dock.dataset.active===active)return;
  dock.dataset.active=active;
  dock.className="lf-dock";
  dock.setAttribute("aria-label","Điều hướng sinh viên");
  dock.innerHTML=links.map(([id,label,ic,url])=>`<a href="${url}" ${active===id?'aria-current="page"':""}>${icon(ic)}${label}</a>`).join("");
  app.append(dock);
}
function decorate() {
  motionButton();
  const view = app.querySelector("#content,#view");
  if (!view || !view.firstElementChild || view.firstElementChild.classList.contains("loading")) return;
  const key = guideKey();
  studentDock(view,key);
  if(key==="dictionary" || key==="grammar" && view.querySelector(".gram-workspace")) return;
  if(view.querySelector(".lf-store,.lf-account"))return;
  const data = roleGuides[key] || guides[key] || (key.startsWith("admin-") ? guides.admin : guides.teacher);
  const [pose, label, tip] = data;
  let banner = view.querySelector(
    ".learning-today,.vs-hero,.lex-hero,.listening-banner,.skill-banner,.page-heading,.coin-vault,.sky-path,.lumi-brief",
  );
  if (!banner && view.id === "view" && !document.body.classList.contains("standalone-mode")) {
    banner = document.createElement("section");
    banner.className = "lumi-brief";
    const h = document.createElement("h2");
    h.textContent = app.querySelector(".page-head h1")?.textContent || label;
    const desc = document.createElement("p");
    desc.textContent = tip;
    const copy = document.createElement("div");
    copy.append(h, desc);
    banner.append(copy);
    view.prepend(banner);
  }
  if (!banner || banner.querySelector(".lumi-stage")) return;
  banner.classList.add("lumi-banner");
  banner.dataset.pose = pose;
  const topics={
    path:"Lộ trình",planner:"Lịch học",focus:"Phòng tự học",exams:"Luyện đề",chat:"Hội thoại",
    grammar:"Ngữ pháp",dictionary:"Từ điển",flashcard:"Ôn từ",pronunciation:"Phát âm",listening:"Luyện nghe",
    speaking:"Luyện nói",reading:"Luyện đọc",writing:"Luyện viết",submission:"Bài tập",talk:"Giao tiếp"
  };
  const audience=document.body.dataset.role;
  const ribbon=audience==="teacher"?"Góc giảng viên":audience==="admin"?"Quản trị":topics[key];
  if(ribbon&&!banner.querySelector(".eyebrow,.sky-kicker,.vs-label")){
    const title=banner.querySelector("h1,h2");
    if(title&&title.textContent.trim()!==ribbon){
      const badge=document.createElement("span");
      badge.className="eyebrow lf-ribbon";
      badge.textContent=ribbon;
      title.before(badge);
    }
  }
  const stage = document.createElement("div");
  stage.className = "lumi-stage";
  stage.setAttribute("aria-hidden", "true");
  stage.innerHTML = `<svg class="lumi-trail" viewBox="0 0 400 200" fill="none">
    <path d="M20 137 Q-15 82 60 73 C140 63 189 42 124 25 C56 7 38 133 175 154 C312 175 403 88 367 37" stroke="white" stroke-width="2.7" stroke-linecap="round" stroke-dasharray="5 10"/>
    <path d="M54 103v18m-9-9h18M333 137v14m-7-7h14" stroke="white" stroke-width="4" stroke-linecap="round"/></svg>
    <i class="lumi-star">✦</i><i class="lumi-star">✦</i><i class="lumi-model"></i>`;
  stage.style.setProperty("--sprite-x", ((pose % 4) * 100) / 3 + "%");
  stage.style.setProperty("--sprite-y", Math.floor(pose / 4) * 50 + "%");
  dress(stage.querySelector(".lumi-model"),pose,wallet?.equipped);
  banner.append(stage);
  banner.onpointermove = (e) => {
    if (still() || e.pointerType !== "mouse") return;
    const r = banner.getBoundingClientRect();
    stage.style.setProperty("--dx", (e.clientX - r.left) / r.width - 0.5);
    stage.style.setProperty("--dy", (e.clientY - r.top) / r.height - 0.5);
  };
  banner.onpointerleave = () => {
    stage.style.removeProperty("--dx");
    stage.style.removeProperty("--dy");
  };
  if (banner.classList.contains("lumi-brief")) return;
  const hint = document.createElement("button");
  hint.type = "button";
  hint.className = "lumi-hint";
  hint.textContent = "Mẹo của Lumi";
  hint.setAttribute("aria-expanded", "false");
  const note = document.createElement("p");
  note.className = "lumi-note";
  note.hidden = true;
  note.textContent = tip;
  hint.onclick = () => {
    note.hidden = !note.hidden;
    hint.setAttribute("aria-expanded", String(!note.hidden));
    hint.textContent = note.hidden ? "Mẹo của Lumi" : "Đóng mẹo";
  };
  banner.append(hint, note);
}
// Một số màn thay cả nội dung khi đổi bài hoặc đổi chặng.
const observer = new MutationObserver((records) => {
  if (records.some((record) => [...record.addedNodes].some((n) => n.nodeType === 1))) decorate();
});
observer.observe(app, { childList: true, subtree: true });
new MutationObserver(() => setMotion()).observe(root, { attributes: true, attributeFilter: ["data-motion"] });
reduce.addEventListener("change", () => setMotion());
window.addEventListener("storage", (e) => {
  if (e.key === "lf-welcome-motion") setMotion();
});
setMotion();
decorate();
