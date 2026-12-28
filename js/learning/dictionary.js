import {dictionaryLink} from "../components/cambridge.js";
import { $, esc, href, icon } from "../ui.js";
import { lookupDictionary } from "../dictionary-api.js";
import { translateEnglishToVietnamese } from "../translation-api.js";
import { normalizeTerm, reverseLookup, suggestTerms } from "../domain/lexicon.js";
import { sharedBackend, request } from "../services/shared-backend.js";
import { transcriptWords } from "../domain/video-word-timing.js";
import { credits, resolveWord, displayEntry } from "./word-entry.js";

export function dictionary({ api, user, cleanup }) {
  const root = $("#content");
  const db = api.snapshot(),
    cards = db.flashcards.filter((c) => ["active", "published"].includes(c.publicationStatus || c.status));
  let token = 0,
    preview = 0,
    timer,
    reverse = false;
  root.innerHTML = `<div class="lex-grid lex-focus">
    <div class="lex-main">
    <section class="card lex-search">
      <div class="lex-title"><h1>Tra từ</h1>
        <div class="lex-directions"><span>Tiếng Anh</span><button type="button" aria-label="Đảo chiều dịch" title="Đảo chiều dịch">⇄</button><span>Tiếng Việt</span></div>
      </div>
      <form id="dict-form" role="search">
       <input id="dict-input" type="search" maxlength="160" required autocomplete="off" spellcheck="false" aria-label="Tra từ hoặc cụm từ" placeholder="Nhập từ hoặc cụm từ tiếng Anh">
       <button type="submit" class="btn primary">${icon("search")} Tra từ</button>
      </form>

      <div id="dict-suggestions"></div>
      <div class="lex-choices"></div>
      <details class="lex-options"><summary>Nguồn tra cứu</summary>
        ${dictionaryLink}
        <label class="inline-check"><input type="checkbox" id="lex-en"> Thêm định nghĩa tiếng Anh từ Free Dictionary khi bấm Tra từ đơn</label>
        <p>Mặc định tra trên máy. Nếu bật tùy chọn này, từ tiếng Anh bạn nhập sẽ được gửi đến Free Dictionary.</p>
      </details>
    </section>
    <section id="dict-result" class="card dict-result" aria-live="polite"></section>
    <details class="lex-attribution"><summary>Thông tin dữ liệu</summary>Dữ liệu gốc từ ${credits}. <a href="../assets/lexicon/credits.html" target="_blank" rel="noopener">Nguồn và cách xử lý</a></details>
    </div>
    <aside class="stack lex-shelf">
      <section class="card"><div class="card-head"><h2>Cần ôn</h2><span id="saved-count" class="badge"></span></div>
      <div id="saved-words"></div><a href="${href("student-flashcard")}" class="lex-link">Ôn thẻ từ vựng ${icon("arrow-right")}</a></section>
      <details class="card"><summary>Từ trong lộ trình</summary><div class="lex-bank">${cards
        .slice(0, 8)
        .map(
          (c) =>
            `<button type="button" data-term="${esc(c.word)}"><span>${esc(c.word)}</span><small>${esc(c.level)}</small></button>`,
        )
        .join("")}</div></details>
    </aside>
  </div>`;
  const result = $("#dict-result"),
    input = $("#dict-input"),
    suggestions = $("#dict-suggestions"),
    options = $(".lex-options");
  const chip = (word) => `<button type="button" data-term="${esc(word)}">${esc(word)}</button>`;
  function showSaved() {
    const rows = api
      .snapshot()
      .personalWords.filter((w) => w.studentId === user.id)
      .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
    $("#saved-words").hidden=!rows.length;
    $("#saved-count").textContent = rows.length + " từ";
    $("#saved-words").innerHTML = rows.length
      ? rows
          .slice(0, 8)
          .map(
            (w) =>
              `<button class="lex-saved" data-term="${esc(w.word)}"><strong>${esc(w.word)}</strong><small>${esc(w.meaning)}</small></button>${
                Number.isInteger(w.sourceVideoId)&&Number.isFinite(w.sourceTime)
                  ?`<a class="btn sm" href="student-video.html?lesson=${w.sourceVideoId}&amp;at=${w.sourceTime}">Nghe lại câu · ${Math.floor(w.sourceTime/60)}:${String(Math.floor(w.sourceTime%60)).padStart(2,"0")}</a>`:""}`,
          )
          .join("")
      : `<p class="muted">Bấm “Lưu vào Cần ôn” dưới nghĩa của từ để thêm vào đây.</p>`;
  }
  function direction(isReverse) {
    token++;
    preview++;
    clearTimeout(timer);
    reverse = isReverse;
    const [left, right] = root.querySelectorAll(".lex-directions span");
    left.textContent = reverse ? "Tiếng Việt" : "Tiếng Anh";
    right.textContent = reverse ? "Tiếng Anh" : "Tiếng Việt";
    input.placeholder = "Nhập từ hoặc cụm từ " + left.textContent.toLowerCase();
    options.hidden = reverse;
    $(".lex-choices").innerHTML = (
      reverse ? ["học tập", "giải thích", "thư viện"] : ["explaining", "on time", "ghosting"]
    )
      .map(chip)
      .join("");
    input.value = "";
    suggestions.replaceChildren();
    result.replaceChildren();
    $(".lex-choices").hidden=false;
  }
  async function vietnamese(key, id) {
    const words = await reverseLookup(key).catch(() => []);
    if (id !== token) return;
    result.innerHTML = `<div class="dict-head"><h2>${esc(key)}</h2></div>
      <p>${words.length ? "Chọn từ tiếng Anh để xem nghĩa và ví dụ." : "Chưa tìm thấy cụm từ chính xác. Thử nhập cụm ngắn hơn hoặc dịch trực tuyến."}</p>
      <div class="lex-choices">${words.map(chip).join("")}</div>
      <div class="lex-translate"><button class="btn" type="button" data-reverse-translate>Dịch trực tuyến</button><small>Khi bấm dịch, chỉ nội dung ô tra được gửi tới MyMemory.</small></div>
      <div class="lex-remote"></div>`;
    $("[data-reverse-translate]").onclick = async (e) => {
      const b = e.currentTarget,
        out = $(".lex-remote", result);
      b.disabled = true;
      out.textContent = "Đang dịch…";
      try {
        const text = await translateEnglishToVietnamese(key, { reverse: true });
        out.innerHTML = `<small>Gợi ý từ MyMemory</small><div class="lex-choices">${chip(text)}</div>`;
      } catch {
        out.textContent = "Không lấy được bản dịch. Thử lại sau.";
      } finally {
        b.disabled = false;
      }
    };
  }
  async function search(raw, manual = false, sample = false) {
    const key = normalizeTerm(raw).slice(0, 160);
    if (!key) return;
    clearTimeout(timer);
    preview++;
    suggestions.replaceChildren();
    $(".lex-choices").hidden=true;
    const id = ++token;
    if (!sample) {
      recent=[{key,reverse},...recent.filter(x=>x.key!==key||x.reverse!==reverse)].slice(0,10);
      renderHistory();
      input.value = key;
      const url = new URL(location.href);
      url.searchParams.set("word", key);
      url.searchParams.set("lang", reverse ? "vi" : "en");
      history.replaceState(null, "", url);
    }
    result.innerHTML = '<p role="status">Đang tra trên máy…</p>';
    if (reverse) return vietnamese(key, id);
    const online = manual && $("#lex-en").checked && /^[a-z]+(?:['-][a-z]+)*$/.test(key);
    const [entry, cue] = await Promise.all([resolveWord(api.snapshot(), user.id, key), sourceCue]);
    if (id !== token) return;
    const fromVideo = cue && transcriptWords(cue.text).some(word => normalizeTerm(word) === key);
    displayEntry(result, { api, user, entry, onSaved: showSaved,
      ...(fromVideo ? { lessonId, sourceTime, context: cue.text } : {}) });
    if (!online) return;
    const extra = document.createElement("div");
    extra.className = "lex-en";
    result.append(extra);
    extra.textContent = "Đang bổ sung định nghĩa tiếng Anh…";
    try {
      const remote = await lookupDictionary(key);
      if (id !== token) return;
      if (!entry.phonetic && remote.phonetic) $(".lex-ipa", result).textContent = remote.phonetic;
      extra.innerHTML = `<h3>Định nghĩa tiếng Anh</h3>${remote.meanings
        .map(
          (m) =>
            `<strong>${esc(m.type)}</strong><ol>${m.definitions
              .slice(0, 4)
              .map(
                (d) =>
                  `<li lang="en">${esc(d.definition_en)} ${d.example_en ? `<em>${esc(d.example_en)}</em>` : ""}</li>`,
              )
              .join("")}</ol>`,
        )
        .join("")}
        <small><a href="https://dictionaryapi.dev/" target="_blank" rel="noopener">Free Dictionary</a> ${esc(remote.license?.name || "")} ${remote.sourceUrls
          .filter((u) => /^https:\/\//.test(u))
          .map((u) => `<a href="${esc(u)}" target="_blank" rel="noopener">Nguồn gốc</a>`)
          .join(" ")}</small>`;
    } catch {
      extra.textContent = "Định nghĩa trực tuyến chưa tải được. Bạn vẫn có thể tra và lưu nghĩa trên máy.";
    }
  }
  input.oninput = e => {
    token++;
    if(e.isComposing) {clearTimeout(timer);preview++;return;}
    const key = normalizeTerm(input.value),
      seq = ++preview;
    clearTimeout(timer);
    suggestions.replaceChildren();
    $(".lex-choices").hidden=!!key;
    if (!key) {
      result.replaceChildren();
      history.replaceState(null,"",location.pathname + (reverse?"?lang=vi":""));
      return;
    }
    if (key.length < 2) return;
    timer = setTimeout(async () => {
      const words = await suggestTerms(key, reverse ? "vi" : "en").catch(() => []);
      if (seq === preview) suggestions.innerHTML = words.map(chip).join("");
    }, 180);
  };
  input.onkeydown = (e) => {
    if (e.key === "Escape") {
      preview++;
      suggestions.replaceChildren();
    }
  };
  $("#dict-form").onsubmit = (e) => {
    e.preventDefault();
    search(input.value, true);
  };
  $(".lex-directions button").onclick = () => {
    direction(!reverse);
    history.replaceState(null, "", location.pathname + (reverse ? "?lang=vi" : ""));
    input.focus();
  };
  const handleTerm = (e) => {
    const b = e.target.closest("[data-term]");
    if (!b) return;
    if (reverse && !b.closest(".lex-search")) direction(false);
    search(b.dataset.term);
    if (!b.closest(".lex-search") && matchMedia("(max-width:900px)").matches)
      $(".lex-search").scrollIntoView({ block: "start" });
  };
  root.addEventListener("click", handleTerm);
  const initial = new URLSearchParams(location.search);
  const lessonId = Number(initial.get("lesson"));
  const sourceTime = Number(initial.get("at"));
  async function findSourceCue() {
    if (!initial.has("at") || !Number.isSafeInteger(lessonId) || lessonId <= 0 ||
        !Number.isFinite(sourceTime) || sourceTime < 0) return;
    let source = api.snapshot().videoLessons.find(l => l.id === lessonId && l.status === "active");
    if (!source && sharedBackend && lessonId >= 2000000000) {
      const studio = await request("studio");
      source = studio.lessons.find(l => l.id === lessonId);
    }
    return source?.segments.find(c => c.start === sourceTime);
  }
  const sourceCue = Promise.race([
    findSourceCue().catch(() => null), new Promise(resolve => setTimeout(resolve, 1200))
  ]);
  const storageKey=`lf.lex.2.${LFSession.scope}.${user.id}`;
  let recent=[];
  try {
    const rows=JSON.parse(localStorage.getItem(storageKey));
    if(Array.isArray(rows))recent=rows.filter(v=>typeof v?.key==="string").slice(0,10);
  } catch {}
  const panel=document.createElement("section");
  panel.className="card lex-recent";
  result.after(panel);
  function renderHistory(){
    panel.hidden=!(recent.length || initial.get("from")==="memory" || lessonId>0);
    panel.innerHTML=`<div class="row"><h3>Tra gần đây</h3>${recent.length?'<button type="button" class="btn sm" data-erase>Xóa lịch sử</button>':""}</div>
      <div class="row lex-terms">${recent.map((v,i)=>`<button type="button" class="btn sm" data-recent="${i}">${esc(v.key)} · ${v.reverse?"VI":"EN"}</button>`).join("")||"Chưa tra từ trên máy này."}</div>
      `;
    if(initial.get("from")==="memory"){
      const back=document.createElement("a");
      back.className="btn";back.href="student-personal-learning.html#/flashcards";
      back.textContent="Về Hộp ghi nhớ";panel.append(back);
    }
    if(Number.isSafeInteger(lessonId)&&lessonId>0&&Number.isFinite(sourceTime)&&sourceTime>=0){
      const a=document.createElement("a");
      a.href=`student-video.html?lesson=${lessonId}&at=${sourceTime}`;
      a.className="btn";a.textContent="Về câu trong video";panel.append(a);
    }
    try{localStorage.setItem(storageKey,JSON.stringify(recent))}catch{}
  }
  panel.onclick=e=>{
    if(e.target.hasAttribute("data-erase")){recent=[];renderHistory();return}
    const item=recent[e.target.dataset.recent];
    if(item){direction(item.reverse);search(item.key);input.focus();$(".lex-search").scrollIntoView({block:"nearest"});}
  };
  renderHistory();
  direction(initial.get("lang") === "vi");
  showSaved();
  if (initial.get("word")) search(initial.get("word"));

  cleanup(() => {
    root.removeEventListener("click", handleTerm);
    token++;
    preview++;
    clearTimeout(timer);
    window.speechSynthesis?.cancel();
  });
}
