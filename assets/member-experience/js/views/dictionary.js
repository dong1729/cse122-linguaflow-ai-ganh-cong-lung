/* LinguaFlow — dictionary: quick lookup, topics, save words to flashcards deck */
LF.views = LF.views || {};

LF.views.dictionary = (function () {
  const { esc } = LF.util;

  const state = { query: "", topic: "all", limit: 6 };
  let rootEl = null;

  const topics = [
    { id: "all", label: "Tất cả" },
    { id: "saved", label: "Đã lưu" },
    { id: "shared", label: "Thẻ từ" },
    { id: "life", label: "Đời sống" },
    { id: "work", label: "Công việc" },
    { id: "travel", label: "Du lịch" },
    { id: "food", label: "Ẩm thực" },
    { id: "tech", label: "Công nghệ" },
    { id: "shopping", label: "Mua sắm" }
  ];

  const norm = w => String(w || "").normalize("NFC").toLowerCase().trim();
  const fold = w => norm(w).normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d");
  const stored = () => LF.reviews?.decks.find(d => d.set === "personal")?.cards || [];
  function collection() {
    const personal = new Map(stored().map(c=>[norm(c.word),c]));
    const map = new Map();
    for (const c of LF.data.dictionary) map.set(norm(c.word),{...c});
    for (const c of LF.reviews?.cards || []) {
      const existing = map.get(norm(c.word));
      if (existing && fold(existing.vi)===fold(c.vi)) {existing.shared=true;continue}
      const key=norm(c.word)+"|"+norm(c.vi);
      if (!map.has(key)) map.set(key,{...c,topic:"shared",pos:"Thẻ từ"});
    }
    return [...map.values()].map(c=>({...c,saved:personal.has(norm(c.word))}));
  }
  const detail = w => "student-dictionary.html?word="+encodeURIComponent(w.trim())+"&from=memory";
  const openWord = w => `<a class="btn btn-soft btn-sm" data-open-word href="${esc(detail(w))}">Tra nghĩa đầy đủ</a>`;
  function matches(entry) {
    if (state.topic === "saved" ? !entry.saved : state.topic === "shared" ? !(entry.shared || entry.topic==="shared") :
        state.topic !== "all" && entry.topic !== state.topic) return false;
    const q = fold(state.query);
    return !q || [entry.word,entry.vi,entry.def].some(v=>fold(v).includes(q));
  }

  function entryHTML(entry) {
    const saved = entry.saved;
    return `
      <div class="dict-entry">
        <div class="dict-entry-top">
          <b>${esc(entry.word)}</b>
          <span class="dict-ipa">${esc(entry.ipa)}</span>
          <span class="dict-pos">${esc(entry.pos)}</span>
          <button class="btn-icon" style="margin-left:auto" data-say="${esc(entry.word)}" aria-label="Nghe phát âm ${esc(entry.word)}">${LF.icon("volume")}</button>
        </div>
        <p><b>${esc(entry.vi)}</b></p>
        ${entry.def?`<p>${esc(entry.def)}</p>`:""}
        ${entry.example?`<p class="ex">“${esc(entry.example)}”</p>`:""}
        <div class="actions">
          <span class="pill pill-ghost pill-sm">${esc((topics.find(x => x.id === entry.topic) || {}).label || entry.topic)}</span>
          <button class="btn btn-soft btn-sm" data-save-word="${esc(entry.word)}" data-meaning="${esc(entry.vi)}" ${saved || !LF.saveLex ? "disabled" : ""}>
            ${saved ? LF.icon("check") + " Đã lưu" : LF.icon("plus") + " Lưu vào thẻ"}
          </button>
          ${openWord(entry.word)}
        </div>
      </div>`;
  }

  function listHTML() {
    const entries = collection().filter(matches).sort((a,b)=>Number(norm(b.word)===norm(state.query))-Number(norm(a.word)===norm(state.query)));
    if (!entries.length) {
      return `
        <div class="dict-empty">
          <span class="icon-tile">${LF.icon("search")}</span>
          <b>${state.query.trim() ? `Không tìm thấy “${esc(state.query)}”` : "Chưa có từ trong nhóm này"}</b>
          <p class="tiny muted">Thử một từ khác, hoặc bỏ bộ lọc chủ đề.</p>${state.query.trim()?openWord(state.query):""}
        </div>`;
    }
    return `<div class="dict-total">${entries.length} từ ${state.query.trim()?"phù hợp":"trong bộ từ"}</div>
      <div class="dict-results">${entries.slice(0,state.limit).map(entryHTML).join("")}</div>
      ${entries.length>state.limit?'<button type="button" class="btn btn-ghost" data-more-words>Xem thêm từ</button>':""}`;
  }

  function body() {
    const recent = (LF.lexRecent?.() || []).map(r=>({word:r.key}));
    return `
      <div class="dash dict-focus">
        <section class="card card-pad">
          <div class="section-head">
            <h3 class="section-title" tabindex="-1" data-landing>Kho từ của tôi</h3>
            <span class="pill pill-violet">${LF.icon("layers")} ${stored().length} từ đã lưu</span>
          </div>
          <div class="dict-search">
            <span class="field-ico">${LF.icon("search")}</span>
            <input class="input" id="dictSearch" maxlength="80" type="search" placeholder="Nhập từ tiếng Anh hoặc nghĩa tiếng Việt…" value="${esc(state.query)}" aria-label="Tìm từ">
          </div>
          <div class="dict-tools">
            <select class="input" aria-label="Lọc chủ đề" id="dict-topic">
              ${topics.map(t=>`<option value="${t.id}" ${state.topic===t.id?"selected":""}>${t.label}</option>`).join("")}
            </select>
            <a class="btn btn-soft btn-sm" id="dict-full" href="${state.query.trim()?esc(detail(state.query)):"student-dictionary.html"}">Tra Anh ⇄ Việt →</a>
          </div>
          ${recent.length ? `
            <div class="dict-recent">
              <span class="tiny muted">Tìm gần đây</span>
              ${recent.slice(0,3).map(r => `<button class="chip" data-recent="${esc(r.word)}">${LF.icon("clock")} ${esc(r.word)}</button>`).join("")}
            </div>` : ""}
        </section>
        <section>
          <div id="dictList" aria-live="polite">${listHTML()}</div>
        </section>
      </div>`;
  }

  function paint() {
    if (rootEl) LF.ui.keepFocus(rootEl, () => { rootEl.innerHTML = body(); });
  }

  function refreshList() {
    const full = rootEl?.querySelector("#dict-full");
    if (full) full.href=state.query.trim()?detail(state.query):"student-dictionary.html";
    const el = document.getElementById("dictList");
    if (el) el.innerHTML = listHTML();
  }

  function render() {
    state.query = (new URLSearchParams(location.search).get("term") || "").slice(0,80);
    state.topic = "all"; state.limit=6;
    return `<div class="dict-root">${body()}</div>`;
  }

  function mount(root) {
    rootEl = root;
    const redraw=()=>{
      if(document.activeElement?.id!=="dictSearch"){paint();return}
      refreshList();
      const pill=root.querySelector(".section-head .pill-violet");
      if(pill)pill.innerHTML=LF.icon("layers")+" "+stored().length+" từ đã lưu";
    };
    window.addEventListener("lf:review-data",redraw);
    redraw();
    root.addEventListener("change",e=>{
      if(e.target.id==="dict-topic"){state.topic=e.target.value;state.limit=6;refreshList()}
    });
    root.addEventListener("keydown", e=>{
      if (!e.isComposing && e.key==="Enter" && e.target.id==="dictSearch" && state.query.trim()){
        e.preventDefault();location.href=detail(state.query);
      }
    });
    root.addEventListener("input", (e) => {
      if (e.target.id === "dictSearch") {
        state.query = e.target.value; state.limit=6;
        refreshList();
      }
    });

    root.addEventListener("click", async (e) => {
      const t = e.target;

      const say = t.closest("[data-say]");
      if (say) {
        LF.ui.sfx("tap");
        LF.speech.speak(say.dataset.say, { rate: 0.88 });
        return;
      }

      const save = t.closest("[data-save-word]");
      if (save) {
        const word = save.dataset.saveWord;
        const entry=collection().find(c=>c.word===word && c.vi===save.dataset.meaning);
        if(!entry || entry.saved || !LF.saveLex)return;
        save.disabled=true;
        try {
          await LF.saveLex(entry);
          LF.ui.sfx("reward");
          LF.ui.toast(`Đã lưu “${word}” vào Thẻ từ và Hộp ghi nhớ`,{type:"reward",icon:"layers"});
        } catch(err) {
          save.disabled=false;
          LF.ui.toast(err.message,{icon:"info"});
        }
        return;
      }

      if(t.closest("[data-more-words]")) {state.limit+=6;refreshList();return}
      const recent = t.closest("[data-recent]");
      if (recent) { state.query = recent.dataset.recent; state.topic = "all"; paint(); return; }
    });
    return {unmount(){window.removeEventListener("lf:review-data",redraw);rootEl=null;LF.speech.stop()}};
  }

  return { render, mount };
})();
