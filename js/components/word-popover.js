import { esc, href } from "../ui.js";

const SELECTOR = ".transcript-word:not([data-video-word]), .word-tag, .word-link";
const clean = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[^a-z'-]/g, "");

/** Popover tra nhanh: chỉ đọc dữ liệu từ vựng đã có, không ghi hay chặn click gốc. */
export function mountWordPopover(api) {
  if (!api || matchMedia("(hover: none)").matches) return () => {};
  const layer = document.createElement("div");
  layer.className = "word-pop";
  layer.setAttribute("role", "tooltip");
  layer.hidden = true;
  document.body.append(layer);

  let timer = 0,
    hideTimer = 0,
    anchor = null,
    cache = null;

  function index() {
    const db = api.snapshot();
    if (cache?.revision === db.revision) return cache.words;
    const words = new Map();
    for (const card of db.flashcards || []) {
      if ((card.publicationStatus || "active") !== "active") continue;
      const key = clean(card.word);
      if (key && !words.has(key))
        words.set(key, {
          word: card.word,
          phonetic: card.phonetic || "",
          meaning: card.meaning_vi || card.meaning || "",
          example: card.example_en || card.example || "",
        });
    }
    for (const word of db.personalWords || []) {
      const key = clean(word.word);
      if (key && !words.has(key))
        words.set(key, {
          word: word.word,
          phonetic: word.phonetic || "",
          meaning: word.meaning || "",
          example: word.example || "",
        });
    }
    cache = { revision: db.revision, words };
    return words;
  }

  function place(target) {
    const rect = target.getBoundingClientRect(),
      gap = 10;
    layer.hidden = false;
    layer.classList.remove("below");
    const box = layer.getBoundingClientRect();
    let top = rect.top - box.height - gap;
    if (top < 8) {
      top = rect.bottom + gap;
      layer.classList.add("below");
    }
    const left = Math.min(
      Math.max(10, rect.left + rect.width / 2 - box.width / 2),
      innerWidth - box.width - 10,
    );
    layer.style.top = `${Math.round(top)}px`;
    layer.style.left = `${Math.round(left)}px`;
  }

  function show(target) {
    const word = clean(target.textContent);
    if (!word) return;
    const entry = index().get(word);
    if (!entry) return;
    anchor = target;
    layer.innerHTML = `<div class="pop-word"><strong>${esc(entry.word)}</strong>${
      entry.phonetic ? `<span class="pop-ipa">${esc(entry.phonetic)}</span>` : ""
    }</div><p class="pop-meaning">${esc(entry.meaning || "Chưa có nghĩa tiếng Việt")}</p>${
      entry.example ? `<p class="pop-example">“${esc(entry.example)}”</p>` : ""
    }<a href="${href("student-dictionary")}?word=${encodeURIComponent(entry.word)}">Mở từ điển →</a>`;
    place(target);
  }

  function hide() {
    clearTimeout(hideTimer);
    layer.hidden = true;
    anchor = null;
  }

  const onOver = (event) => {
    const target = event.target.closest?.(SELECTOR);
    if (!target) return;
    clearTimeout(timer);
    clearTimeout(hideTimer);
    timer = setTimeout(() => show(target), 220);
  };
  const onOut = (event) => {
    if (!event.target.closest?.(SELECTOR)) return;
    clearTimeout(timer);
    hideTimer = setTimeout(hide, 140);
  };
  const onFocus = (event) => {
    const target = event.target.closest?.(SELECTOR);
    if (target) show(target);
  };
  const onKey = (event) => {
    if (event.key === "Escape") hide();
  };
  const onLayerOver = () => clearTimeout(hideTimer);

  document.addEventListener("pointerover", onOver);
  document.addEventListener("pointerout", onOut);
  document.addEventListener("focusin", onFocus);
  document.addEventListener("keydown", onKey);
  window.addEventListener("scroll", hide, true);
  window.addEventListener("resize", hide);
  layer.addEventListener("pointerenter", onLayerOver);
  layer.addEventListener("pointerleave", () => {
    hideTimer = setTimeout(hide, 140);
  });

  return () => {
    clearTimeout(timer);
    clearTimeout(hideTimer);
    document.removeEventListener("pointerover", onOver);
    document.removeEventListener("pointerout", onOut);
    document.removeEventListener("focusin", onFocus);
    document.removeEventListener("keydown", onKey);
    window.removeEventListener("scroll", hide, true);
    window.removeEventListener("resize", hide);
    layer.remove();
  };
}
