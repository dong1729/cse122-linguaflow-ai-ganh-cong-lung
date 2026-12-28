import { $, esc, href, icon, speak } from "../ui.js";
import { normalizeTerm, findLocal } from "../domain/lexicon.js";
import { lookupWord } from "../domain/ai-mock.js";
import { saveVideoWord, normalizeVideoWord } from "./video-word-store.js";
import { translateEnglishToVietnamese } from "../translation-api.js";

// Các nghĩa theo ngữ cảnh bài nghe. Không thay nghĩa riêng của người học.
const contextGlossary = {
  ghosting: [
    "/ˈɡəʊstɪŋ/",
    "Danh từ",
    "Đột ngột cắt liên lạc mà không giải thích.",
    "After three unanswered texts, I wondered if it was ghosting.",
  ],
  explaining: [
    "/ɪkˈspleɪnɪŋ/",
    "Động từ",
    "Giải thích, trình bày cho rõ.",
    "She is explaining the rules to her class.",
  ],
  "on time": ["/ɒn taɪm/", "Cụm từ", "Đúng giờ.", "We arrived on time for the lecture."],
};
export const credits = `<a href="https://github.com/skypediacode/english-vietnamese-dictionary" target="_blank" rel="noopener">Skypedia · MinhQND</a> · <a target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>`;

export async function resolveWord(db, userId, value) {
  const key = normalizeTerm(value);
  const personal = db.personalWords.find((w) => w.studentId === userId && normalizeTerm(w.word) === key);
  const course = lookupWord(key, {
    flashcards: db.flashcards.filter((c) =>
      ["active", "published"].includes(c.publicationStatus || c.status),
    ),
  });
  const row = Object.hasOwn(contextGlossary, key) ? contextGlossary[key] : null;
  const entry = await findLocal(key).catch(() => null);
  const senses = [...(entry?.senses || [])];
  if (course.known && course.meaning)
    senses.unshift({
      type:
        { noun: "Danh từ", verb: "Động từ", adjective: "Tính từ", adverb: "Trạng từ", phrase: "Cụm từ" }[
          course.type
        ] || "Học liệu",
      meaning: course.meaning,
      example: course.example,
      vi: course.example_vi,
    });
  if (row) senses.unshift({ type: row[1], meaning: row[2], example: row[3] });
  if (personal?.meaning)
    senses.unshift({ type: "Cần ôn", meaning: personal.meaning, example: personal.example });
  const unique = senses.filter(
    (s, i) => senses.findIndex((x) => normalizeTerm(x.meaning) === normalizeTerm(s.meaning)) === i,
  );
  const phonetic =
    row?.[0] || personal?.phonetic || (course.known && course.phonetic) || entry?.phonetic || "";
  return {
    ...entry,
    word: key,
    phonetic,
    senses: unique,
    personal,
    lemma: entry?.lemma || (key === "explaining" ? "explain" : key),
    meaning: unique[0]?.meaning,
    example: unique[0]?.example,
  };
}
export function displayEntry(
  host,
  { api, user, entry, lessonId, sourceTime, context = "", onSaved = () => {}, compact = false, onClose },
) {
  const key = entry.word;
  let canSave = true,
    selected = 0,
    machine = false;
  try {
    normalizeVideoWord(key);
  } catch {
    canSave = false;
  }
  const base = normalizeTerm(entry.lemma) !== key;
  const senses = entry.senses;
  host.innerHTML = `<header class="dict-head">
     <div><div class="lex-term"><h2 lang="en">${esc(key)}</h2>
     <button type="button" class="lex-speak" data-say-word aria-label="Nghe phát âm">${icon("volume")}</button></div>
     <div class="lex-ipa">${base ? `<span>Từ gốc <b lang="en">${esc(entry.lemma)}</b></span>` : ""} ${entry.phonetic ? `<span>${base && entry.phoneticBase ? "IPA từ gốc · " : ""}${esc(entry.phonetic)}</span>` : ""}</div></div>
     ${compact ? `<button type="button" class="icon-btn" data-close-card aria-label="Đóng nghĩa của từ">×</button>` : ""}
    </header>
    <div class="lex-primary"></div>
    ${senses.length > 1 ? `<details class="lex-senses"><summary>Xem ${senses.length - 1} nghĩa khác</summary><div></div></details>` : ""}
    <div class="lex-remote"></div>
    <div class="lex-actions">
      ${
        canSave
          ? `<button type="button" class="btn primary" data-save>${icon("cards")} ${entry.personal ? "Cập nhật Cần ôn" : "Lưu vào Cần ôn"}</button>
      <button type="button" class="btn" data-edit-meaning>Chỉnh nghĩa</button>`
          : ""
      }
      ${compact ? `<a href="${href("student-dictionary")}?word=${encodeURIComponent(key)}" target="_blank" rel="noopener">Từ điển ↗</a>` : ""}
    </div>
    ${canSave ? `<div class="lex-edit" ${entry.meaning ? "hidden" : ""}><label for="dict-meaning">Nghĩa bạn muốn ôn</label><input id="dict-meaning" name="meaning" maxlength="240" placeholder="Thêm nghĩa tiếng Việt"></div>` : ""}
    <p class="lex-status" role="status" data-word-state></p>
    <div class="lex-source">${entry.sourceUrls?.length ? credits : "LinguaFlow"}${entry.personal ? " · Có trong Cần ôn" : ""}</div>
    ${!compact || !senses.length ? `<div class="lex-translate"><button class="btn sm" type="button" data-translate>Dịch trực tuyến</button><small>Chỉ gửi nội dung ô tra tới MyMemory khi bấm dịch.</small></div>` : ""}`;
  const status = $("[data-word-state]", host),
    input = $("#dict-meaning", host),
    save = $("[data-save]", host);
  const say = () => speak(key);
  $("[data-say-word]", host).onclick = say;
  if (compact) $("[data-close-card]", host).onclick = onClose;
  function choose(i) {
    selected = i;
    machine = false;
    const s = senses[i],
      example = context || s?.example;
    $(".lex-primary", host).innerHTML = s
      ? `<div class="lex-meaning"><span>${esc(s.type || "Nghĩa tiếng Việt")}</span><strong>${esc(s.meaning)}</strong></div>
      ${example ? `<div class="lex-example"><div><small>${context ? "Trong video" : "Ví dụ"}</small><p lang="en">${esc(example)}</p>${s.vi && !context ? `<p>${esc(s.vi)}</p>` : ""}</div><button class="lex-speak" type="button" data-say-example aria-label="Nghe ví dụ">${icon("volume")}</button></div>` : ""}`
      : `<p>Chưa có mục này trong từ điển trên máy. Thử tra từ gốc hoặc dịch trực tuyến.</p>`;
    const ex = $("[data-say-example]", host);
    if (ex) ex.onclick = () => speak(example);
    if (input) input.value = (s?.meaning || "").slice(0, 240);
    if (save) {
      save.disabled = !input.value.trim();
      if (save.textContent.includes("Đã lưu")) save.textContent = "Cập nhật Cần ôn";
    }
    if (senses.length > 1) {
      const list = $(".lex-senses>div", host);
      list.innerHTML = senses
        .map((item, n) =>
          i === n
            ? ""
            : `<button type="button" data-sense="${n}"><small>${esc(item.type)}</small> ${esc(item.meaning)}</button>`,
        )
        .join("");
      list.onclick = (e) => {
        const b = e.target.closest("[data-sense]");
        if (!b) return;
        choose(+b.dataset.sense);
        list.parentElement.open = false;
        $("summary", list.parentElement).focus({ preventScroll: true });
      };
    }
    status.textContent = "";
  }
  choose(0);
  if (canSave) {
    $("[data-edit-meaning]", host).onclick = () => {
      $(".lex-edit", host).hidden = false;
      input.focus();
    };
    input.oninput = () => {
      save.disabled = !input.value.trim();
      if (save.textContent.includes("Đã lưu")) save.textContent = "Cập nhật Cần ôn";
      status.textContent = "";
    };
    save.onclick = async () => {
      const meaning = input.value.trim();
      if (!meaning) return;
      save.disabled = true;
      try {
        await saveVideoWord({
          api,
          user,
          lessonId, sourceTime,
          word: key,
          meaning,
          entry: {
            ...entry,
            example: context || senses[selected]?.example || "",
            source: machine ? "MyMemory" : entry.source,
          },
        });
        if (!save.isConnected) return;
        save.textContent = "Đã lưu ✓";
        status.textContent = "Đã thêm vào danh sách Cần ôn.";
        onSaved();
      } catch (e) {
        status.textContent = e.message;
      } finally {
        save.disabled = false;
      }
    };
  }
  const translate = $("[data-translate]", host);
  if (translate)
    translate.onclick = async () => {
      const result = $(".lex-remote", host);
      translate.disabled = true;
      result.textContent = "Đang dịch…";
      try {
        const value = await translateEnglishToVietnamese(key);
        if (!translate.isConnected) return;
        result.innerHTML = `<strong>Gợi ý từ MyMemory</strong><p>${esc(value)}</p>${canSave ? '<button type="button" class="btn sm">Dùng nghĩa này</button>' : ""}`;
        if (canSave)
          $("button", result).onclick = () => {
            input.value = value.slice(0, 240);
            $(".lex-edit", host).hidden = false;
            input.oninput();
            input.focus();
            machine = true;
            // Bản dịch chỉ được lưu khi bấm Lưu vào Cần ôn.
          };
      } catch {
        result.textContent = "Không kết nối được dịch vụ. Hãy thử lại hoặc tự điền nghĩa.";
      } finally {
        translate.disabled = false;
      }
    };
}
