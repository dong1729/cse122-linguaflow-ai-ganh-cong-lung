/** Học liệu gốc và giao diện cũ dùng hai bộ tên trường (meaning/meaning_vi, transcript/transcript_segments…).
 * Mock API và máy chủ cùng gọi hàm này khi lưu, để hai bộ tên luôn khớp nhau sau khi giảng viên sửa.
 * Chỉ tính lại trường có nguồn trong `input`; trả về bản sao, không sửa `input`. */
export function withDerivedFields(entity, input) {
  const data = { ...input };
  if (entity === "flashcards") {
    if (data.meaning !== undefined) data.meaning_vi = data.meaning;
    if (data.example !== undefined) data.example_en = data.example;
    if (data.status !== undefined) data.publicationStatus = data.status;
  }
  if (entity === "listeningLessons" && data.transcript !== undefined) {
    data.script_text = data.transcript;
    data.sentences ||=
      data.transcript.match(/[^.!?]+[.!?]*/g)?.map((s) => s.trim()) || [];
    data.transcript_segments = data.sentences.map((text, i) => ({
      id: i + 1,
      text,
      speaker: "Speaker",
    }));
    data.dictation_blanks = (data.questions || []).map((q) => ({
      ...q,
      hint: q.answer[0],
      explanation_vi: q.explain || "",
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
