import { normalizeVideoWord } from "./video-word-store.js";
import { displayEntry, resolveWord } from "./word-entry.js";

// Chỉ hiện khi người học chọn từ. Khung này nằm dưới video, tách khỏi danh sách câu.
export function mountVideoWordCard(host, { api, user, lessonId, onSaved, beforeLeave }) {
  let request = 0;
  function close() {
    request++;
    host.hidden = true;
    host.replaceChildren();
  }
  function open(raw, context, sourceTime) {
    const word = normalizeVideoWord(raw),
      version = ++request;
    host.hidden = false;
    host.textContent = "Đang tìm nghĩa…";
    resolveWord(api.snapshot(), user.id, word)
      .then((entry) => {
        if (request !== version || !host.isConnected) return;
        displayEntry(host, { api, user, lessonId, entry, context, sourceTime, onSaved, compact: true, onClose: close });
        const link = host.querySelector(".lex-actions a");
        link.removeAttribute("target");
        link.href="student-dictionary.html?"+new URLSearchParams({word,lesson:lessonId,at:sourceTime||0});
        link.className="btn sm";link.textContent="Mở từ điển";
        if (beforeLeave) link.onclick = async event => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          if (await beforeLeave() && request === version && link.isConnected) location.assign(link.href);
        };
        if (host.getBoundingClientRect().bottom > innerHeight || host.getBoundingClientRect().top < 0)
          host.scrollIntoView({ block: "nearest" });
      })
      .catch(() => {
        if (version === request) host.textContent = "Chưa mở được từ điển. Hãy thử bấm lại vào từ.";
      });
  }
  return { open, dispose: close };
}
