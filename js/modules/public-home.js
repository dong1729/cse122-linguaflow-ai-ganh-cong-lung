import {showcase,showcaseTabs,pathway,placementBlock,voiceBlock,exploreMore,footer,bindDiscovery} from "./home-discover.js";
import { publicTrial } from "../services/shared-backend.js";
import { remember } from "../services/device-memory.js";
import { speakLines, stop } from "../services/speech.js";
import { esc, href, icon, toast } from "../ui.js";
import { topicCover, skillArt } from "../components/learning-art.js";
import { mountTryout, publicCards } from "./home-tryout.js";
import { mountExplorer } from "./home-explorer.js";

const published = (rows) =>
  (Array.isArray(rows) ? rows : []).filter((row) => ["active", "published"].includes(row.status));

// Chỉ hiển thị học liệu đang dùng. Bản nháp của giảng viên không xuất hiện ở trang khách.
export function getHomeLessons(db, level) {
  const visible = (rows) =>
    (Array.isArray(rows) ? rows : []).filter(
      (row) => row.level === level && ["active", "published"].includes(row.status),
    );
  return [
    ["Bộ từ vựng", visible(db?.vocabSets)[0]],
    ["Bài nghe", visible(db?.listeningLessons)[0]],
    ["Quiz", visible(db?.quizzes)[0]],
  ];
}

// Số liệu thật từ Mock API (không bịa số người dùng).
export function getHomeStats(db) {
  return [
    ["bộ từ vựng", published(db?.vocabSets).length],
    ["thẻ flashcard", publicCards(db).length],
    ["bài nghe", published(db?.listeningLessons).length],
    ["bộ quiz", published(db?.quizzes).length],
  ];
}

const lessonsUrl = (query = "") => `${href("guest-lessons")}${query}`;
const kindSkill = { "Bộ từ vựng": "flashcards", "Bài nghe": "dictation", Quiz: "quiz" };

const arrow = icon("arrow-right");
const play = `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M7 4.8a1 1 0 0 1 1.55-.83l11.1 7.2a1 1 0 0 1 0 1.66l-11.1 7.2A1 1 0 0 1 7 19.2Z"/></svg>`;
const chevron = `<svg width="15" height="15" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="m5 8 5 5 5-5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const areas = [
  ["cards", "Từ vựng", "Ghi nhớ bằng thẻ lật", "flashcards"],
  ["headphones", "Luyện nghe", "Nghe và chép từng câu", "dictation"],
  ["checks", "Trắc nghiệm", "Hiểu vì sao đúng, sai", "quiz"],
  ["clipboard", "Luyện viết", "Sửa bài theo gợi ý", "writing"],
];
export function landingFrame(brand) {
  return `<header class="lf-top" id="top">
    <div class="lf-bound lf-navigation">${brand}
      <nav class="lf-menu" id="home-menu" aria-label="Điều hướng trang chủ">
        <a href="#plans">Gói học</a>
        <details id="sections"><summary>Tính năng ${chevron}</summary>
          <div class="lf-dropdown">${areas.map(([ic, title, , id]) => `<a href="#try-${id}">${icon(ic)} ${title}</a>`).join("")}
            <a href="#try-video">${icon("video")} Video Studio</a><a href="#pronunciation">${icon("mic")} Phát âm IPA</a>
            <a href="${href("grammar-lab")}?trial=1">${icon("layers")} Ngữ pháp 3D</a><a href="#talk">${icon("users")} Lumi Talk</a><a href="#gifts">${icon("trophy")} Phần thưởng</a><a href="#teaching">${icon("users")} Dành cho giảng viên</a></div>
        </details>
        <a href="${href("placement")}" >Kiểm tra đầu vào</a>
        <a href="#path">Lộ trình cá nhân hoá</a><a href="#lessons">Thư viện</a><a href="#journal">Góc tự học</a>
      </nav>
      <div class="lf-account"><button id="theme" class="lf-round" aria-label="Đổi chế độ sáng tối"></button>
        <div id="home-account"><button id="login">Đăng nhập</button>
        <a class="lf-button lf-primary" href="${href("register")}">Đăng ký</a></div>
        <button class="lf-round" id="lf-toggle" aria-label="Mở điều hướng" aria-expanded="false" aria-controls="home-menu">${icon("menu")}</button>
      </div>
    </div>
  </header><a class="to-top" href="#intro" aria-label="Về đầu trang">↑</a>
  <main id="main" class="lf-landing"></main>
  ${footer(brand)}`;
}

const slides = [
  ["Tiếng Anh cùng Lumi", "Học tiếng Anh<br><em>tự tin hơn</em><br> mỗi ngày.",
   "Từ bài nghe đầu tiên đến cuộc trò chuyện trọn vẹn, luyện từng kỹ năng cùng Lumi theo nhịp của bạn.",
   "Học thử ngay", "lumi-students", "Hai sinh viên cầm máy tính bảng và sổ tay",
   `href="${href("trial")}" data-start-label data-start="student-dashboard"`],
  ["Lộ trình cá nhân hoá", "Biết điểm đến,<br>chọn đúng<br> <em>lộ trình.</em>",
   "Thử năm câu ngắn để tìm điểm bắt đầu. Chọn chặng học và khám phá những bài vừa sức với bạn.",
   "Tìm lộ trình của tôi", "lumi-path", "Sinh viên giới thiệu các chặng học tập",
   'href="#path"'],
  ["Học qua video", "Xem một đoạn,<br><em>hiểu từng câu</em><br> cùng Lumi.",
   "Nghe lại lời thoại, xem phụ đề theo từng câu rồi thử chép chính tả và nói theo nhân vật.",
   "Học qua video", "lumi-flight", "Lumi đeo tai nghe trên máy bay giấy",
   `href="${href("register")}?from=home&try=video" data-start="student-video" data-start-label data-trial="video"`],
  ["Luyện phát âm IPA", "Nghe thật kỹ,<br><em>nói thật rõ</em><br> từng âm.",
   "Nghe mẫu, đọc thử và luyện những cặp âm dễ nhầm. Bắt đầu từ vài từ quen thuộc trong cuộc sống.",
   "Luyện phát âm", "lumi-ipa", "Sinh viên tập phát âm với micro",
   `href="${href("trial")}?skill=pronunciation"`],
];

function hero() {
  return `<section id="intro" class="lf-panorama" aria-label="Giới thiệu LinguaFlow" aria-roledescription="Trình chiếu" data-scene="0">
    <div class="lf-ribbons"></div>
    <div class="lf-bound lf-panels">
      <div class="lf-message">${slides.map(([label,title,description,action,,,attrs],i)=>`
        <div class="lf-copy" ${i?"hidden":""}>
          <div class="lf-caption">${label}</div>
          <h1>${title}</h1>
          <p>${description}</p>
          <a class="lf-begin" ${attrs}>${action}</a>
        </div>`).join("")}
        <div class="lf-perks"><span>Không cần tài khoản</span><span>Bài học ngắn</span><span>Học theo trình độ</span></div>
      </div>
      <div class="lf-universe">
        <div class="lf-orbit" aria-hidden="true"><i></i><i></i><i></i></div>
        <div class="lf-sphere" aria-hidden="true"><i></i><i></i><i></i><i></i><b></b></div>
        ${slides.map((s,i)=>`<div class="lf-portrait" ${i?"hidden":""}><img src="assets/images/home/${s[4]}.webp" alt="${s[5]}" ${i?'fetchpriority="low"':'fetchpriority="high"'}></div>`).join("")}
      </div>
      <div class="lf-switcher" role="group" aria-label="Điều khiển trình chiếu">
        ${slides.map(([name], i) => `<button data-slide="${i}" aria-label="${name}" title="${name}" aria-pressed="${i===0}"><i></i></button>`).join("")}
        <button data-motion aria-label="Dừng chuyển động"></button>
      </div>
    </div>
    <div class="lf-side"><button class="lf-hello" type="button" aria-label="Nghe Lumi chào bằng tiếng Anh" title="Nghe Lumi chào bằng tiếng Anh"><img src="assets/images/home/lumi-flight.webp" alt=""></button><a href="#levels" title="Khám phá trình độ" aria-label="Cuộn xuống khám phá">${arrow}</a></div>
  </section>`;
}

function setupHero(host) {
  const area = host.querySelector("#intro"),
    stage = area.querySelector(".lf-universe");
  const copies = [...area.querySelectorAll(".lf-copy")],
    layers = [...area.querySelectorAll(".lf-portrait")];
  const dots = [...area.querySelectorAll("[data-slide]")],
    motion = area.querySelector("[data-motion]");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let current = 0,
    paused = reduce.matches || localStorage.getItem("lf-welcome-motion") === "off",
    timer,
    start,
    visible = true,
    greeting = false, hovering = false, voiceRequest = 0;
  const hello = area.querySelector("button.lf-hello");
  const greetingIcon = hello.innerHTML;
  const controls=area.querySelector(".lf-switcher");
  controls.addEventListener("keydown",e=>{
    if(!["ArrowLeft","ArrowRight"].includes(e.key))return;
    e.preventDefault();
    select(current+(e.key==="ArrowRight"?1:-1));
    dots[current].focus();
  });
  function resetGreeting() {
    if (greeting) {
      greeting = false;
      voiceRequest++;
      stop();
      hello.innerHTML = greetingIcon;
      hello.setAttribute("aria-label", "Nghe Lumi chào bằng tiếng Anh");
    }
    schedule();
  }
  function schedule() {
    clearTimeout(timer);
    if (
      !paused &&
      visible &&
      !document.hidden &&
      !area.querySelector(":focus-visible") && !greeting && !hovering
    ) {
      timer = setTimeout(() => select(current + 1), 10500);
    }
  }
  function select(index) {
    resetGreeting();
    current = (index + slides.length) % slides.length;
    area.dataset.scene = String(current);
    dots.forEach((b, i) => {
      b.setAttribute("aria-pressed", String(current === i));
      copies[i].hidden = layers[i].hidden = current !== i;
    });
    schedule();
  }
  const sync = () => {
    document.body.classList.toggle("lf-still", paused);
    motion.title = paused ? "Bật chuyển động" : "Dừng chuyển động";
    motion.setAttribute("aria-label", motion.title);
    motion.innerHTML = paused
      ? play
      : '<svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true"><rect x="3" y="2" width="3" height="12" rx="1"/><rect x="10" y="2" width="3" height="12" rx="1"/></svg>';
    schedule();
  };
  motion.onclick = () => {
    paused = !paused;
    remember("lf-welcome-motion", paused ? "off" : "on");
    sync();
  };
  dots.forEach((b, i) => (b.onclick = () => select(i)));
  hello.onclick = async () => {
    if (greeting) return resetGreeting();
    greeting = true;
    const ticket = ++voiceRequest;
    hello.textContent = "■";
    hello.setAttribute("aria-label", "Dừng lời chào");
    schedule();
    const ok = await speakLines(["Hello! I'm Lumi. Let's learn English together!"]).catch(() => false);
    if (ticket !== voiceRequest) return;
    resetGreeting();
    if (ok === false) toast("Chưa có giọng đọc. Lumi chào bạn và mời bạn cùng học tiếng Anh!");
  };
  area.querySelector(".lf-message").addEventListener("pointerenter", e => { hovering = e.pointerType === "mouse"; schedule(); });
  area.querySelector(".lf-message").addEventListener("pointerleave", () => { hovering = false; schedule(); });
  window.addEventListener("pagehide",resetGreeting);
  area.addEventListener("focusin", schedule);
  area.addEventListener("focusout", () => queueMicrotask(schedule));
  stage.onpointermove = (e) => {
    if (paused || reduce.matches || e.pointerType !== "mouse") return;
    const r = stage.getBoundingClientRect();
    stage.style.setProperty("--dx", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    stage.style.setProperty("--dy", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  };
  stage.onpointerleave = () => {
    stage.style.removeProperty("--dy");
    stage.style.removeProperty("--dx");
  };
  stage.ontouchstart = (e) => {
    start = e.touches[0].clientX;
  };
  stage.ontouchend = (e) => {
    const delta = e.changedTouches[0].clientX - start;
    if (Math.abs(delta) > 65) select(current - Math.sign(delta));
  };
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    });
    observer.observe(area);
  }
  reduce.addEventListener("change", () => {
    paused = reduce.matches;
    sync();
  });
  document.addEventListener("visibilitychange", schedule);
  sync();
}

function setupHeader() {
  const dropdown = document.querySelector("#sections"),
    menu = document.querySelector("#home-menu");
  const toggle = document.querySelector("#lf-toggle");
  function close() {
    dropdown.open = false;
    menu.classList.remove("lf-open");
    toggle.setAttribute("aria-expanded", "false");
  }
  toggle.onclick = () => toggle.setAttribute("aria-expanded", String(menu.classList.toggle("lf-open")));
  document.addEventListener("click", (e) => {
    if (e.target.closest("a") || !e.target.closest(".lf-navigation")) close();
    else if (!dropdown.contains(e.target)) dropdown.open = false;
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (dropdown.open) {
      dropdown.open = false;
      dropdown.querySelector("summary").focus();
    } else if (menu.classList.contains("lf-open")) {
      close();
      toggle.focus();
    }
  });
}

export function mountPublicHome(host, { db }) {
  const stats = getHomeStats(db);
  host.innerHTML =
    hero() + placementBlock() + pathway() + voiceBlock() + showcase() +
    `
    <section class="lf-bound lf-try" id="home-video" aria-label="Học thử tại chỗ"></section>
    <section class="lf-bound lf-library" id="lessons">
      <div class="lf-section-head"><h2 id="home-levels">Bài học theo trình độ</h2><a href="${lessonsUrl()}">Xem thư viện ${arrow}</a></div>
      <div class="lf-filters" role="group" aria-label="Chọn cấp độ">${["A2", "B1", "B2", "C1"].map((level) => `<button data-level="${level}">${level}</button>`).join("")}</div>
      <div id="lf-lessons" aria-live="polite"></div>
      <p>Kho học thử gồm ${stats[1][1]} thẻ từ vựng, ${stats[2][1]} bài nghe và ${stats[3][1]} bộ câu hỏi mẫu.</p>
    </section>
    <section class="lf-bound lf-teach" id="teaching">
      <div><div class="flag">Quản lý lớp học</div><h2>Đồng hành cùng lớp học</h2><p>Soạn học liệu, giao bài theo trình độ và theo dõi tiến độ từng sinh viên. Giảng viên trực tiếp nhận xét và chấm bài nộp.</p><a href="${lessonsUrl()}" class="lf-begin">Khám phá học liệu</a></div>
      <div class="lf-class" aria-label="Các bước quản lý lớp học">${[
        ["bookOpen", "Tạo bộ học liệu", "Từ vựng, bài nghe và quiz"],
        ["clipboard", "Giao bài", "Chọn sinh viên và hạn nộp"],
        ["chart", "Theo dõi và phản hồi", "Xem kết quả theo kỹ năng"],
      ]
        .map(
          ([ic, a, b]) =>
            `<div>${icon(ic)}<span><strong>${a}</strong><small>${b}</small></span>${icon("check")}</div>`,
        )
        .join("")}</div>
    </section>
    <section class="lf-bound lf-gifts" id="gifts">
      <div class="lf-gift-text">
        <div class="flag">Phần thưởng</div>
        <h2>Góc học tập mang màu sắc của bạn</h2>
        <p>Hoàn thành nhiệm vụ để nhận xu ảo và đổi nền, khung đại diện. Chọn một màu để xem thử miễn phí.</p>
        <div class="lf-swatches" role="group" aria-label="Xem thử nền học tập">
          ${["Biển ban mai", "Cực quang", "Khu vườn", "Hoàng hôn"].map((name, i) => `<button data-swatch="${i}" aria-label="${name}">${icon("check")}</button>`).join("")}
        </div>
        <a class="lf-more" href="${href("register")}" data-start="student-personal-learning" data-fragment="#/rewards">Vào khu phần thưởng ${arrow}</a>
      </div>
      <div class="lf-sample" data-preview="0">
        <div aria-hidden="true" class="lf-coins"><i>★</i><i>★</i><i>★</i></div>
        <strong aria-live="polite"></strong>
      </div>
    </section>
    ${exploreMore()}
    <section class="lf-bound lf-faq" id="questions">
      <div><h2>Câu hỏi thường gặp</h2><p>Vẫn còn thắc mắc? Thử một bài ngắn để xem cách LinguaFlow hoạt động.</p><a class="lf-begin" href="${href("trial")}">Khám phá bài mẫu</a></div>
      <div>${[
        [
          "Tôi có thể học thử mà chưa cần tài khoản không?",
          publicTrial ? "Có. Chọn Vào học ngay để dùng thử. Bài làm, xu và trang phục chỉ lưu trên trình duyệt này. Xóa dữ liệu trang sẽ xóa tiến độ." : "Có. Bạn có thể lật thẻ, nghe chép từng câu, luyện viết, xem video và làm trắc nghiệm ngay trên trang này. Hãy đăng ký nếu muốn lưu tiến độ học.",
        ],
        [
          "Khi nào tôi cần bật micro?",
          "Chỉ khi bạn chọn ghi âm hoặc luyện nói bằng giọng của mình. Bạn vẫn có thể nghe mẫu, gõ câu và đọc theo khi không cấp quyền.",
        ],
        [
          "LinguaFlow dùng AI như thế nào?",
          publicTrial ? "Bản trải nghiệm dùng bài mẫu và giọng đọc của thiết bị. Tạo phụ đề bằng Whisper và gợi ý bằng AI cần bản máy chủ." : "Video Studio có thể tách lời nói tiếng Anh bằng Whisper trên máy chủ. Nếu bạn đồng ý, FreeLLMAPI gửi phần văn bản đã chọn đến mô hình bên ngoài để gợi ý bản dịch và câu hỏi. Hãy kiểm tra nội dung trước khi lưu. Phản hồi viết thử trên trang này dùng quy tắc mô phỏng.",
        ],
        [
          "Tôi có thể tải video của mình lên không?",
          publicTrial ? "Bản trải nghiệm có video mẫu và cho phép lưu liên kết YouTube. Tính năng tải tệp và tạo bài từ phụ đề cần bản máy chủ." : "Đăng nhập bằng tài khoản sinh viên, mở Học qua video và chọn Tạo bài từ video. Bản máy chủ hỗ trợ MP4 hoặc WebM tối đa 10 phút, 100 MB, liên kết YouTube có phụ đề hoặc phụ đề SRT/VTT.",
        ],
        [
          "Tôi dùng xu để làm gì?",
          "Hoàn thành nhiệm vụ ngày và tuần để nhận xu ảo. Mục Phần thưởng cho phép đổi nền học tập, khung đại diện và xem lịch sử đổi quà.",
        ],
        [
          "Giảng viên đăng nhập bằng cách nào?",
          publicTrial ? "Bấm Chọn vai trò và chọn hồ sơ giảng viên mẫu. Các thay đổi chỉ lưu trong trình duyệt này. Không nhập thông tin cá nhân." : "Tài khoản giảng viên do quản trị viên cấp. Sau khi được cấp tài khoản, dùng nút Đăng nhập để vào trang quản lý lớp.",
        ],
      ]
        .map(([q, a]) => `<details><summary>${q}${chevron}</summary><p>${a}</p></details>`)
        .join("")}</div>
    </section>
    <div class="lf-finish"><div class="lf-bound"><h2>Bắt đầu với <em>một bài ngắn.</em></h2>
      <div><p>Chọn học thử ngay hoặc kiểm tra trình độ trước khi đăng ký.</p><div class="finish-links">
      <a class="lf-begin" data-start="student-dashboard" data-start-label href="${href("trial")}">Học thử ngay</a><a class="lf-button lf-test" href="${href("placement")}">Kiểm tra trình độ</a></div></div>
    </div></div>`;
  const filters = [...host.querySelectorAll("[data-level]")];
  function showLevel(level) {
    filters.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.level === level)));
    const lessons = getHomeLessons(db, level).filter(([, lesson]) => lesson);
    host.querySelector("#lf-lessons").innerHTML = lessons.length
      ? lessons
          .map(
            ([kind, l]) => `
      <a href="${lessonsUrl("?level=" + level + "&skill=" + kindSkill[kind])}"><div>${kind === "Bài nghe" ? topicCover(l.topicId) || skillArt("video") : skillArt(kindSkill[kind])}</div>
      <div><small>${level} · ${kind}</small><strong>${esc(l.title)}</strong><span>Xem trong thư viện ${arrow}</span></div></a>`,
          )
          .join("")
      : "<p>Chưa có bài mẫu ở trình độ này. Hãy chọn trình độ khác.</p>";
  }
  filters.forEach((b) => (b.onclick = () => showLevel(b.dataset.level)));
  showLevel("A2");
  const swatches = [...host.querySelectorAll("[data-swatch]")];
  const preview = host.querySelector(".lf-sample");
  function previewTheme(button) {
    swatches.forEach((b) => b.setAttribute("aria-pressed", String(b === button)));
    preview.dataset.preview = button.dataset.swatch;
    preview.querySelector("strong").textContent = button.getAttribute("aria-label");
  }
  swatches.forEach((b) => (b.onclick = () => previewTheme(b)));
  previewTheme(swatches[0]);
  const header=document.querySelector(".lf-top");
  const scrollHeader=()=>{
    header.classList.toggle("lf-scrolled",scrollY>16);
    header.classList.toggle("show-up",scrollY>innerHeight*.72);
    header.style.setProperty("--read",Math.max(0,Math.min(1,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight))));
  };
  scrollHeader();
  window.addEventListener("resize",scrollHeader,{passive:true});
  window.addEventListener("scroll",scrollHeader,{passive:true});
  if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const reveal=new IntersectionObserver(entries=>{
      for(const e of entries) if(e.isIntersecting){
        e.target.classList.remove("lf-waiting");
        reveal.unobserve(e.target);
      }
    },{rootMargin:"0px 0px -5% 0px"});
    for(const section of host.querySelectorAll(":scope > :not(#intro,dialog)")){
      section.classList.add("lf-rise","lf-waiting");
      reveal.observe(section);
    }
  }
  setupHeader();
  setupHero(host);
  bindDiscovery(host);
  new ResizeObserver(scrollHeader).observe(host);
  const demo = host.querySelector("#home-video");
  const trySkill = mountTryout(demo, db);
  const path = host.querySelector("#lf-explorer");
  const openPane=showcaseTabs(host);
  mountExplorer(path,level=>{openPane("lessons");showLevel(level)});
  const route = () => {
    if(!location.hash){openPane("");return}
    if (location.hash.startsWith("#try-")) {
      openPane("home-video");
      trySkill(location.hash.slice(5));
      return;
    }
    if (
      [
        "#talk","#levels","#pronunciation","#plans","#journal",
        "#path",
        "#lessons",
        "#gifts",
        "#teaching",
        "#questions",
        "#features",
        "#intro",
        "#home-video",
      ].includes(location.hash)
    ) {
      if(!openPane(location.hash.slice(1)))host.querySelector(location.hash)?.scrollIntoView({ block: "start" });
    }
  };
  window.addEventListener("hashchange", route);
  host.parentElement.addEventListener("click", (event) => {
    const a = event.target.closest("a[href^='#']");
    if(a&&/^#(try-|features$|lessons$|home-video$|gifts$|plans$|teaching$)/.test(a.hash)&&!event.defaultPrevented&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey){
      event.preventDefault();
      if(a.hash.startsWith("#try-")){openPane("home-video");trySkill(a.hash.slice(5))}
      else openPane(a.hash.slice(1));
      return;
    }
    if (a && a.hash === location.hash) {
      event.preventDefault();
      route();
    }
  });
  if (location.hash) requestAnimationFrame(route);
}
