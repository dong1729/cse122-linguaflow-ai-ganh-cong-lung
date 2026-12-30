import { esc, href, icon } from "../ui.js";
import { topicCover, skillArt } from "../components/learning-art.js";
import {
  SKILLS,
  LEVELS,
  buildCatalog,
  filterCatalog,
  countBySkill,
  readFilters,
} from "../domain/lesson-catalog.js";

/* Trang danh sách bài học cho khách (pages/guest-lessons.html).
 * Bố cục 3 cột: thanh kỹ năng | danh sách bài | cột gợi ý.
 * Trạng thái: loading (skeleton) → success | empty | error; Luyện viết ở trạng thái "cần đăng nhập".
 * Có thể xem từng trạng thái bằng ?demo-state=loading|empty|error (chỉ để trình diễn/kiểm thử). */

const skillLabel = Object.fromEntries(SKILLS.map((s) => [s.id, s.label]));
const levelLabel = (level) => (level === "all" ? "Mọi trình độ" : level);

function lessonCard(item) {
  const [kind,id]=item.key.split("-");
  const action = kind==="dictation"
    ? href("register")+"?from=library&next="+encodeURIComponent("student-listening.html?lesson="+id)
    : href("visitor-preview")+"?"+new URLSearchParams({level:item.level, [kind==="quiz"?"quiz":"set"]:id});
  const time = !item.meta.startsWith("~")&&item.estimate ? " · ~"+item.estimate+" phút" : "";
  const skill = SKILLS.find((s) => s.id === item.skill);
  return `<li class="ds-card ds-lesson ds-tone-${item.skill}">
    <div class="ds-lesson-cover">${topicCover(item.topicId) || skillArt(item.skill === "dictation" ? "video" : item.skill)}<span class="ds-badge ds-badge-level">${esc(item.level)}</span></div>
    <div class="ds-lesson-body">
      <span><span class="ds-badge">${icon(skill.icon)} ${esc(skill.label)}</span></span>
      <h3>${esc(item.title)}</h3>
      ${item.topic ? `<p><strong>${esc(item.topic)}</strong> · ${esc(item.description)}</p>` : `<p>${esc(item.description)}</p>`}
      <div class="ds-lesson-meta"><span>${esc(item.meta)}${time}</span><a data-catalog-key="${esc(item.key)}" href="${esc(action)}">${kind==="dictation"?"Bắt đầu":"Xem thử"} →</a></div>
    </div>
  </li>`;
}

const skeleton = () =>
  `<ul class="ds-lesson-grid" aria-hidden="true">${'<li class="ds-skeleton"></li>'.repeat(6)}</ul>`;

const stateBox = (kind, title, text, actions = "") =>
  `<div class="ds-state ${kind === "error" ? "ds-state-error" : ""}" role="${kind === "error" ? "alert" : "status"}">
    <span class="ds-icon-box">${icon(kind === "error" ? "alert" : kind === "locked" ? "lock" : "search")}</span>
    <h3>${title}</h3><p>${text}</p>${actions ? `<div class="ds-actions">${actions}</div>` : ""}
  </div>`;

export function mountLessonCatalog(host, { db }) {
  const demoState = new URLSearchParams(location.search).get("demo-state");
  let filters = readFilters(location.search);
  let items = [];

  host.innerHTML = `<div class="ds-page">
    <div class="ds-catalog">
      <nav class="ds-rail" aria-label="Lọc theo kỹ năng và trình độ">
        <div class="ds-rail-group"><h2>Khu luyện kỹ năng</h2><div class="ds-rail-list" data-group="skill"></div></div>
        <div class="ds-rail-group"><h2>Theo trình độ</h2><div class="ds-rail-list" data-group="level"></div></div>
      </nav>
      <section aria-labelledby="catalog-title">
        <header class="ds-catalog-hero">
          <span class="ds-eyebrow">Thư viện bài học · Dữ liệu mẫu</span>
          <h1 id="catalog-title">Chọn bài và <em class="ds-highlight">bắt đầu luyện</em></h1>
          <p>Flashcards, nghe chép chính tả và quiz theo khung A2–C1. Bấm vào bài để học thử ngay.</p>
          <form class="ds-search" role="search" data-search>
            <label class="sr-only" for="lesson-search">Tìm bài học</label>
            ${icon("search")}
            <input id="lesson-search" type="search" maxlength="80" autocomplete="off" placeholder="Tìm bài, ví dụ: campus, interview…">
            <button class="ds-btn ds-btn-primary" type="submit">Tìm</button>
          </form>
        </header>
        <div class="ds-toolbar"><h2 data-heading>Tất cả bài học</h2><button class="ds-btn" type="button" data-open-filters aria-haspopup="dialog">Bộ lọc</button></div>
        <dialog class="lf-filter-sheet" aria-labelledby="lf-filter-title">
          <div class="row between"><h2 id="lf-filter-title">Bộ lọc</h2><button class="btn sm" data-cancel-filter>Đóng</button></div>
          <h3>Kỹ năng</h3><div data-choices="skill"></div>
          <h3>Trình độ</h3><div data-choices="level"></div>
          <div class="row"><button class="btn" type="button" data-clear-filter>Đặt lại</button><button class="btn primary" type="button" data-apply-filter></button></div>
        </dialog>
        <div class="lf-active-filters" data-active></div>
        <p class="ds-result-note" aria-live="polite" data-note></p>
        <div data-results>${skeleton()}</div>
        <p class="ds-demo-note">Học liệu mẫu · Thời gian gợi ý dựa trên độ dài bài nghe, 30 giây mỗi thẻ hoặc 45 giây mỗi câu hỏi.</p>
      </section>
      <aside class="ds-aside" aria-label="Gợi ý học tập">
        <div class="ds-card ds-card-sticker">
          <h2>Lộ trình gợi ý mỗi ngày</h2>
          <ol class="ds-path"><li>Ôn 10 flashcard đến hạn</li><li>Chép chính tả 1 bài nghe</li><li>Làm 1 quiz ngắn</li><li>Viết 80 từ, nhận phản hồi</li></ol>
        </div>
        <div class="ds-card ds-tone-writing">
          <span class="ds-badge">${icon("sparkles")} Luyện viết</span>
          <h2 style="margin-top:12px">Nhận phản hồi bài viết</h2>
          <p>Gạch chân lỗi, gợi ý câu tự nhiên hơn, giải thích Anh–Việt. Cần tài khoản sinh viên.</p>
          <a class="ds-btn ds-btn-ink" href="${href("register")}">Tạo tài khoản</a>
        </div>
      </aside>
    </div>
  </div>`;

  const results = host.querySelector("[data-results]");
  const note = host.querySelector("[data-note]");
  const searchInput = host.querySelector("#lesson-search");
  searchInput.value = filters.query;

  const sheet = host.querySelector(".lf-filter-sheet");
  const openSheet=host.querySelector("[data-open-filters]");
  let staged;
  function chip(group, id, label, iconName, count, source=filters) {
    const pressed = source[group] === id;
    return `<button type="button" class="ds-chip" data-${group}="${id}" aria-pressed="${pressed}">${iconName ? icon(iconName) : ""}${esc(label)}${count != null ? `<span class="ds-count">${count}</span>` : ""}</button>`;
  }

  function populate(scope,attr,source){
    const counts=countBySkill(filterCatalog(items,{...source,skill:"all"}));
    scope.querySelector(`[${attr}="skill"]`).innerHTML = SKILLS
      .map(s=>chip("skill",s.id,s.label,s.icon,s.id==="writing"?"🔒":counts[s.id]||0,source)).join("");
    scope.querySelector(`[${attr}="level"]`).innerHTML = LEVELS
      .map(l=>chip("level",l,levelLabel(l),null,null,source)).join("");
  }
  function drawSheet(){
    populate(sheet,"data-choices",staged);
    sheet.querySelector("[data-apply-filter]").textContent=staged.skill==="writing"
      ?"Xem điều kiện":"Xem "+filterCatalog(items,staged).length+" bài";
  }
  function renderFilters() {
    populate(host,"data-group",filters);
    const active=[["skill",skillLabel[filters.skill]],["level",filters.level],["query",filters.query]]
      .filter(([k])=>filters[k]!== (k==="query"?"":"all"));
    host.querySelector("[data-active]").innerHTML=active.map(([name,label])=>
      `<button class="ds-chip" data-remove="${name}" aria-label="Bỏ lọc ${esc(label)}">${esc(label)} ×</button>`).join("");
    openSheet.textContent=active.length?"Bộ lọc · "+active.length:"Bộ lọc";
    host.querySelector("[data-heading]").textContent =
      filters.skill === "all" ? "Tất cả bài học" : `Bài ${skillLabel[filters.skill]}`;
  }

  // Giữ bộ lọc trên URL để chia sẻ link hoặc tải lại vẫn đúng trang.
  function syncUrl() {
    const params = new URLSearchParams();
    if (filters.skill !== "all") params.set("skill", filters.skill);
    if (filters.level !== "all") params.set("level", filters.level);
    if (filters.query) params.set("q", filters.query);
    history.replaceState(null, "", `${location.pathname}${params.toString() ? `?${params}` : ""}`);
  }

  function renderResults() {
    renderFilters();
    const reset = `<button type="button" class="ds-btn" data-reset>Xóa bộ lọc</button>`;
    if (filters.skill === "writing") {
      note.textContent = "";
      results.innerHTML = stateBox("locked", "Luyện viết cần tài khoản",
        "Bạn cần hồ sơ sinh viên để lưu bản nháp và xem lại phản hồi.",
        `<a class="ds-btn ds-btn-primary" href="${href("register")}">Đăng ký miễn phí</a>${reset}`);
      return;
    }
    const list = filterCatalog(items, filters);
    note.textContent = `${list.length} bài · ${levelLabel(filters.level)}${filters.query ? ` · từ khóa “${filters.query}”` : ""}`;
    results.innerHTML = list.length
      ? `<ul class="ds-lesson-grid">${list.map(lessonCard).join("")}</ul>`
      : stateBox("empty", "Chưa có bài phù hợp", "Thử trình độ khác, đổi từ khóa hoặc xem tất cả bài học.", reset);
  }

  function load() {
    results.innerHTML = skeleton();
    note.textContent = "Đang tải danh sách bài học…";
    results.setAttribute("aria-busy", "true");
    // setTimeout 0: trả quyền cho trình duyệt vẽ skeleton trước rồi mới dựng danh sách
    // (không dùng requestAnimationFrame vì tab ẩn sẽ không chạy, trang kẹt ở "đang tải").
    setTimeout(() => {
      try {
        if (demoState === "loading") return;
        if (demoState === "error") throw new Error("Không đọc được dữ liệu mẫu (trạng thái lỗi trình diễn).");
        items = demoState === "empty" ? [] : buildCatalog(db);
        results.removeAttribute("aria-busy");
        renderResults();
        restoreCard();
      } catch (error) {
        results.removeAttribute("aria-busy");
        note.textContent = "";
        results.innerHTML = stateBox("error", "Không tải được bài học", esc(error.message),
          `<button type="button" class="ds-btn ds-btn-primary" data-retry>Thử lại</button>`);
      }
    }, 0);
  }

  function restoreCard() {
    const state=history.state;
    if(!state?.catalogKey)return;
    const link=[...results.querySelectorAll("a[data-catalog-key]")].find(a=>a.dataset.catalogKey===state.catalogKey);
    if(!link)return;
    requestAnimationFrame(()=>{
      link.focus({preventScroll:true});
      scrollTo(0,state.catalogY);
    });
  }
  window.addEventListener("pageshow",e=>{if(e.persisted)restoreCard()});
  host.addEventListener("click", (event) => {
    const action=event.target.closest("[data-catalog-key]");
    if(action)history.replaceState({catalogKey:action.dataset.catalogKey,catalogY:scrollY},"");
    const target = event.target.closest("button");
    if (!target) return;
    const {skill,level,remove}=target.dataset;
    const focusSelector=skill?`[data-skill="${skill}"]`:level?`[data-level="${level}"]`:null;
    if (target===openSheet){
      staged={...filters};drawSheet();sheet.showModal();return;
    }
    if (sheet.contains(target)){
      if(target.hasAttribute("data-cancel-filter")) {sheet.close();return}
      if(target.hasAttribute("data-apply-filter")){
        filters=staged;searchInput.value=filters.query;sheet.close();
      }else{
        if(skill)staged.skill=skill;
        if(level)staged.level=level;
        if(target.hasAttribute("data-clear-filter"))staged={skill:"all",level:"all",query:""};
        drawSheet();
        if(focusSelector)sheet.querySelector(focusSelector)?.focus({preventScroll:true});
        return;
      }
    }else if(remove) {
      filters[remove]=remove==="query"?"":"all";
      searchInput.value=filters.query;
    }else if (skill) filters.skill = skill;
    else if (level) filters.level = level;
    else if (target.hasAttribute("data-reset")) { filters = { skill: "all", level: "all", query: "" }; searchInput.value = ""; }
    else if (target.hasAttribute("data-retry")) { location.search = ""; return; }
    else return;
    syncUrl();
    renderResults();
    if(focusSelector)host.querySelector(".ds-rail "+focusSelector)?.focus({preventScroll:true});
    else if(remove||target.hasAttribute("data-reset"))searchInput.focus({preventScroll:true});
  });
  let composing=false;
  // Nút × của ô tìm chỉ phát sự kiện "search", không gửi biểu mẫu.
  searchInput.addEventListener("search",()=>{if(!searchInput.value&&filters.query)searchInput.form.requestSubmit()});
  searchInput.oncompositionstart=()=>{composing=true};
  searchInput.oncompositionend=()=>{composing=false};
  host.querySelector("[data-search]").addEventListener("submit", (event) => {
    event.preventDefault();
    if(composing)return;
    filters.query = searchInput.value.trim().slice(0, 80);
    syncUrl();
    renderResults();
  });

  load();
}
