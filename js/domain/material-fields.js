const sentencesOf = (text) =>
  text.match(/[^.!?]+[.!?]*/g)?.map((s) => s.trim()).filter(Boolean) || [];

/** Chia transcript thành câu. Câu cũ còn nguyên thì dùng lại; đoạn nằm giữa hai câu cũ là phần mới viết.
 * Sửa đúng một câu thì câu đó vẫn giữ mã và người nói, nên tiến độ nghe của sinh viên không lệch câu. */
function splitTranscript(transcript, old) {
  const out = [];
  let rest = transcript,
    missed = [],
    id = Math.max(0, ...old.map((s) => s.id));
  const addNew = (text) => {
    if (!text.trim()) return;
    if (missed.length === 1) out.push({ ...missed[0], text: text.trim() });
    else out.push(...sentencesOf(text).map((text) => ({ id: ++id, text, speaker: "Speaker" })));
  };
  for (const segment of old) {
    const at = rest.indexOf(segment.text);
    if (at < 0) {
      missed.push(segment);
      continue;
    }
    addNew(rest.slice(0, at));
    out.push(segment);
    rest = rest.slice(at + segment.text.length);
    missed = [];
  }
  addNew(rest);
  return out;
}

/** Mốc thời gian ước tính theo 130 từ mỗi phút, cùng cách tính với bài nghe mẫu. */
function timed(segments) {
  let words = 0;
  const seconds = () => Math.round((words * 600) / 130) / 10;
  return segments.map((segment) => {
    const start_sec = seconds();
    words += segment.text.split(/\s+/).length;
    return { ...segment, start_sec, end_sec: seconds() };
  });
}

/** Học liệu gốc và giao diện cũ dùng hai bộ tên trường (meaning/meaning_vi, transcript/transcript_segments…).
 * Mock API và máy chủ cùng gọi hàm này khi lưu, để hai bộ tên luôn khớp nhau sau khi giảng viên sửa.
 * Chỉ tính lại trường có nguồn trong `input`; trả về bản sao, không sửa `input`.
 * `old` là bản đang lưu: nhờ nó mà câu không đổi giữ nguyên mã, người nói và gợi ý. */
export function withDerivedFields(entity, input, old) {
  const data = { ...input };
  if (entity === "flashcards") {
    if (data.meaning !== undefined) data.meaning_vi = data.meaning;
    if (data.example !== undefined) data.example_en = data.example;
    if (data.status !== undefined) data.publicationStatus = data.status;
  }
  if (entity === "listeningLessons" && data.transcript !== undefined) {
    const before = old?.transcript ?? old?.script_text;
    const kept = old?.transcript_segments?.length ? old.transcript_segments : [];
    const segments =
      kept.length && before === data.transcript ? kept : timed(splitTranscript(data.transcript, kept));
    if (segments !== kept) {
      data.duration_sec = Math.round(segments.at(-1)?.end_sec || 0);
      data.duration_is_estimate = true;
    }
    data.script_text = data.transcript;
    data.transcript_segments = segments;
    data.sentences = segments.map((s) => s.text);
    data.questions = (data.questions || old?.questions || []).map((q) => {
      const same = (old?.dictation_blanks || []).find((b) => b.prompt === q.prompt && b.answer === q.answer);
      return { ...same, ...q, explain: q.explain || same?.explain || same?.explanation_vi || "" };
    });
    data.dictation_blanks = data.questions.map((q) => ({
      ...q,
      hint: q.answer[0],
      explanation_vi: q.explain,
    }));
  }
  if (entity === "quizzes" && data.questions)
    data.questions = data.questions.map((q) => ({
      ...q,
      explain_correct: q.explain || q.explain_correct || "",
      explain_wrong: q.options.map((_, i) =>
        i === q.answer
          ? null
          : q.optionExplanations?.[i] || q.explain_wrong?.[i] || q.explain || "",
      ),
      skill_tag: q.skill_tag || "vocabulary",
    }));
  return data;
}
