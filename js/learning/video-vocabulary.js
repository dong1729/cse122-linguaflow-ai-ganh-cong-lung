import { $, esc, field, showModal, speak, toast } from "../ui.js";
import { lookupWord } from "../domain/ai-mock.js";
import { lookupDictionary } from "../dictionary-api.js";
import { normalizeVideoWord, saveVideoWord } from "./video-word-store.js";
export { normalizeVideoWord } from "./video-word-store.js";

export function openVideoVocabulary({ word, api, user, lessonId, onSaved }) {
  const key = normalizeVideoWord(word);
  const db = api.snapshot();
  const personal = db.personalWords.find(entry =>
    entry.studentId === user.id && normalizeVideoWord(entry.word) === key);
  const local = lookupWord(key, db);
  let entry = personal || local;
  const known = Boolean(personal || local.known);
  let disposed = false;
  const focus = document.activeElement;
  showModal(
    "Tra từ · " + key,
    `<p data-word-ipa>${esc(entry.phonetic || "Chưa có IPA")}</p>
    <p data-word-example>${esc(entry.example || "Chưa có ví dụ")}</p>
    <p data-word-source>${personal ? "Nguồn từ đã lưu của bạn" : known ? "Nguồn học liệu LinguaFlow" : "Chưa có trong học liệu cục bộ"}</p>
    <div class="row"><button type="button" class="btn" data-pronounce>Nghe phát âm</button>
    <button type="button" class="btn" data-online ${key.includes(" ") ? "disabled" : ""}>Tra bổ sung trực tuyến</button></div>
    <p role="status" data-word-state>${key.includes(" ") ? "Cụm từ dùng học liệu cục bộ hoặc nhập nghĩa đã kiểm chứng." : ""}</p>
    <div data-definition></div>
    ${field("meaning", "Nghĩa tiếng Việt", known ? entry.meaning || entry.meaning_vi || "" : "", "text", 'required maxlength="240"')}
    <p class="small muted">Kiểm tra nghĩa phù hợp với ngữ cảnh trước khi lưu.</p>`,
    async data => {
      await saveVideoWord({ api, user, lessonId, word: key, meaning: data.meaning, entry });
      onSaved();
      toast("Đã lưu vào Cần ôn.");
    },
  );
  const dialog = $("#modal");
  const form = $("#editor");
  const status = $("[data-word-state]", form);
  const online = $("[data-online]", form);
  $("[type=submit]", form).textContent = "Lưu vào Cần ôn";
  $("[data-pronounce]", form).onclick = () => speak(key);
  online.onclick = async () => {
    online.disabled = true;
    status.textContent = "Đang tra từ…";
    try {
      const result = await lookupDictionary(key);
      if (disposed) return;
      const definition = result.meanings[0]?.definitions[0];
      entry = { ...entry, phonetic: result.phonetic || entry.phonetic,
        example: definition?.example_en || entry.example,
        source: result.source, sourceUrls: result.sourceUrls, license: result.license };
      $("[data-word-ipa]", form).textContent = entry.phonetic || "Chưa có IPA";
      $("[data-word-example]", form).textContent = entry.example || "Chưa có ví dụ";
      $("[data-definition]", form).textContent = definition?.definition_en || "Chưa có định nghĩa";
      $("[data-word-source]", form).textContent = "Nguồn Free Dictionary API";
      status.textContent = "Đã tra bổ sung. Nghĩa tiếng Việt có thể nhập hoặc sửa bên dưới.";
    } catch (error) {
      if (!disposed) status.textContent = error.message + " Bạn có thể nhập nghĩa bên dưới hoặc thử lại.";
    } finally {
      if (!disposed) online.disabled = false;
    }
  };
  const closed = () => {
    if (dialog.open) return;
    dialog.removeEventListener("close", closed);
    disposed = true;
    window.speechSynthesis?.cancel();
    if (focus?.isConnected) focus.focus();
  };
  dialog.addEventListener("close", closed);
}
