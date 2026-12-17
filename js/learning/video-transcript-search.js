// Tìm theo câu để giữ nguyên mốc thời gian và ID câu của bài học.
// Ý tưởng điều hướng transcript tham khảo Hyperaudio Lite (MIT); không chép mã nguồn.
export function findTranscriptCues(segments, query) {
  const term = String(query || "").trim().toLocaleLowerCase("vi");
  if (!term) return [];
  return segments.flatMap((segment, index) =>
    `${segment.text} ${segment.translation || ""}`
      .toLocaleLowerCase("vi")
      .includes(term) ? [index] : []);
}

export function mountTranscriptSearch(host, lesson, player, reveal) {
  const input = host.querySelector("[data-transcript-search]");
  const previous = host.querySelector("[data-search-previous]");
  const next = host.querySelector("[data-search-next]");
  const status = host.querySelector("[data-search-status]");
  const cues = [...host.querySelectorAll("[data-cue]")];
  let matches = [];
  let cursor = -1;

  const render = () => {
    cues.forEach((cue, index) => {
      cue.classList.toggle("search-match", matches.includes(index));
      cue.classList.toggle("search-selected", matches[cursor] === index);
    });
    previous.disabled = next.disabled = matches.length === 0;
    const countLabel = cursor < 0
      ? `${matches.length} câu khớp`
      : `${cursor + 1}/${matches.length} câu khớp`;
    status.textContent = !input.value.trim()
      ? "Nhấn Enter để nghe câu khớp."
      : matches.length
        ? `${countLabel} · bấm Enter để nghe câu tiếp.`
        : "Không tìm thấy câu phù hợp.";
  };

  const go = (step) => {
    if (!matches.length) return;
    cursor = cursor < 0
      ? (step < 0 ? matches.length - 1 : 0)
      : (cursor + step + matches.length) % matches.length;
    render();
    const cue = cues[matches[cursor]];
    reveal(cue);
    player.seek(matches[cursor]);
  };

  input.addEventListener("input", () => {
    matches = findTranscriptCues(lesson.segments, input.value);
    cursor = -1;
    render();
  });
  input.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    go(event.shiftKey ? -1 : 1);
  });
  previous.addEventListener("click", () => go(-1));
  next.addEventListener("click", () => go(1));
  render();
}
