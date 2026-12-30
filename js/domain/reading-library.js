/**
 * Thư viện đọc của sinh viên được dựng từ dữ liệu đang có:
 * transcript bài nghe, bài đọc trong quiz và flashcard cùng chủ đề.
 * Câu hỏi tự soạn cho các bài chưa có quiz được đánh dấu là nội dung mẫu.
 */
const AUTHORED_QUESTIONS = {
  301: [
    {
      id: 1,
      question: "When will Linh and Sam meet?",
      options: ["After five", "At half past three", "Before class", "At noon"],
      answer: 1,
      explain_correct:
        "Linh đề nghị gặp ở thư viện lúc half past three (3 giờ 30).",
    },
    {
      id: 2,
      question: "Why does Linh ask Sam to arrive on time?",
      options: [
        "The library closes early.",
        "Linh has work at five.",
        "The assignment is due today.",
        "They need to borrow notes.",
      ],
      answer: 1,
      explain_correct:
        "Linh nói “I have work at five”, nên cần Sam đến đúng giờ.",
    },
  ],
  302: [
    {
      id: 1,
      question: "Which event did the student help organise?",
      options: [
        "A product launch",
        "A campus book fair",
        "A sports competition",
        "An online course",
      ],
      answer: 1,
      explain_correct:
        "Sinh viên kể đã giúp tổ chức campus book fair (hội chợ sách trong trường).",
    },
    {
      id: 2,
      question: "What problem happened at the event?",
      options: [
        "The room changed at the last minute.",
        "The speakers cancelled.",
        "The schedule was lost.",
        "The visitors could not enter.",
      ],
      answer: 0,
      explain_correct:
        "Phòng thay đổi vào phút cuối, nên sinh viên liên hệ diễn giả và chuẩn bị biển mới.",
    },
  ],
  304: [
    {
      id: 1,
      question: "Why should the team be cautious about the result?",
      options: [
        "The sample was small and may be biased.",
        "The average score decreased.",
        "No students volunteered.",
        "The hypothesis was never tested.",
      ],
      answer: 0,
      explain_correct:
        "Chỉ có 20 tình nguyện viên và phần lớn đã quan tâm đến kỹ thuật học tập, nên có thể có selection bias.",
    },
    {
      id: 2,
      question:
        "What makes a discussion reliable according to the supervisor?",
      options: [
        "It hides uncertainty.",
        "It reports only the average score.",
        "It explains what the evidence supports and what remains uncertain.",
        "It avoids comparing other studies.",
      ],
      answer: 2,
      explain_correct:
        "Người hướng dẫn nhấn mạnh cần nói rõ bằng chứng ủng hộ điều gì và điều gì còn chưa chắc chắn.",
    },
  ],
};
const LEVEL_ORDER = { A2: 0, B1: 1, B2: 2, C1: 3 };
const wordCount = (text) =>
  String(text || "").match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g)?.length || 0;

function mapQuestion(question) {
  return {
    id: question.id,
    question: question.question,
    options: [...question.options],
    answer: question.answer,
    explain_correct:
      question.explain_correct ||
      `Đáp án đúng là “${question.options[question.answer]}”.`,
  };
}

function passageText(passage) {
  return passage.paragraphs
    .map((paragraph) => (paragraph.speaker ? `${paragraph.speaker}: ` : "") + paragraph.text)
    .join("\n\n");
}

function fromListening(lesson, questions) {
  const paragraphs = (lesson.transcript_segments || []).map((segment) => ({
    speaker: segment.speaker || "",
    text: segment.text,
  }));
  if (!paragraphs.length && lesson.script_text)
    paragraphs.push({ text: lesson.script_text });
  const text = paragraphs.map((paragraph) => paragraph.text).join(" ");
  return {
    id: lesson.id,
    topicId: lesson.topicId,
    level: lesson.level,
    title: lesson.title.trim(),
    kind: "Hội thoại",
    source: `Luyện nghe ${lesson.id} · transcript`,
    minutes: Math.max(1, Math.ceil(wordCount(text) / 130)),
    wordCount: wordCount(text),
    paragraphs,
    questions: questions.map(mapQuestion),
    authored: true,
  };
}

function fromQuiz(quiz) {
  return {
    id: quiz.id,
    topicId: quiz.topicId,
    level: quiz.level,
    title: quiz.id === 403 ? "An AI-assisted campus survey" : quiz.title,
    kind: "Bài đọc học thuật",
    source: quiz.source === "member-demo" ? "Học liệu mẫu của nhóm" : `Quiz đọc hiểu ${quiz.id}`,
    minutes: Math.max(1, Math.ceil(wordCount(quiz.reading_text) / 150)),
    wordCount: wordCount(quiz.reading_text),
    paragraphs: quiz.reading_text.split(/\n\n+/).map((text) => ({ text })),
    questions: quiz.questions.map(mapQuestion),
    authored: false,
  };
}

export function buildReadingLibrary(db) {
  const lessons = new Map(
    (db.listeningLessons || [])
      .filter((lesson) => lesson.status === "active")
      .map((lesson) => [lesson.id, lesson]),
  );
  const passages = [];
  for (const [id, questions] of Object.entries(AUTHORED_QUESTIONS)) {
    const lesson = lessons.get(Number(id));
    if (lesson) passages.push(fromListening(lesson, questions));
  }
  const reports = (db.quizzes || []).filter(
    (quiz) =>
      quiz.status === "active" &&
      quiz.category === "reading_comprehension" &&
      quiz.reading_text,
  );
  passages.push(...reports.map(fromQuiz));
  return passages.sort(
    (a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level] || a.id - b.id,
  );
}

export function relatedCards(db, passage) {
  const text = passageText(passage).toLowerCase();
  const seen = new Set();
  return (db.flashcards || [])
    .filter(
      (card) =>
        (card.publicationStatus || "active") === "active" &&
        text.includes(card.word.toLowerCase()),
    )
    // Một từ nằm ở nhiều bộ thẻ chỉ hiện một lần.
    .filter((card) => {
      const word = card.word.toLowerCase();
      return !seen.has(word) && seen.add(word);
    })
    .slice(0, 10);
}

export { passageText };
