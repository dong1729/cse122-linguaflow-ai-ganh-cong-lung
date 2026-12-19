import { memberCatalog } from "./member-catalog-data.js";

const source = { source: "member-demo", isDemo: true, status: "active" };
const deckLevels = ["A2", "B1", "A2"];
const listeningExercises = [
  ["At the café", "I'd like a large flat white and a blueberry _____, please.", "muffin", "Khách gọi bánh muffin việt quất."],
  ["At the train station", "Please wait on platform _____.", "three", "Thông báo yêu cầu đợi ở sân ga số 3."],
];

// Chỉ nhập một lần cho mỗi kho, kể cả kho đã có tiến độ. Giữ các chỉnh sửa
// và thao tác xóa sau khi nhập. ID mới luôn lấy sau ID lớn nhất của từng bảng.
export function importMemberCatalog(db) {
  if (db.memberCatalogVersion === 1) return db;
  const add = (table, row) => {
    const rows = db[table];
    const id = Math.max(0, ...rows.map((item) => item.id)) + 1;
    rows.push({ ...source, ...row, id });
    return id;
  };

  memberCatalog.decks.forEach((deck, index) => {
    const level = deckLevels[index];
    const topicId = add("topics", { name: deck.title, description: deck.desc, level });
    const setId = add("vocabSets", {
      topicId, level, title: deck.title, description: deck.desc,
      cardCount: deck.cards.length,
    });
    for (const card of deck.cards) {
      add("flashcards", {
        setId, level, word: card.word, phonetic: card.ipa,
        meaning: card.vi, example: card.example, definition: card.def,
      });
    }
  });

  memberCatalog.articles.forEach((article) => {
    add("quizzes", {
      title: article.title, level: article.level, category: "reading_comprehension",
      primarySkill: "reading", reading_text: article.paragraphs.join("\n\n"),
      questions: article.questions.map((question, index) => ({
        id: index + 1, question: question.q, options: question.options,
        answer: question.answer, explain_correct: question.explain,
      })),
    });
  });

  listeningExercises.forEach(([title, prompt, answer, explain], index) => {
    const transcript = memberCatalog.listening[index];
    const sentences = transcript.match(/[^.!?]+[.!?]*/g).map((sentence) => sentence.trim());
    add("listeningLessons", {
      title, level: "A2", script_text: transcript, transcript, sentences,
      duration_sec: Math.ceil(transcript.split(/\s+/).length * 60 / 130),
      duration_is_estimate: true,
      transcript_segments: sentences.map((sentence, i) => ({ id: i + 1, text: sentence })),
      questions: [{ prompt, answer, explain }],
    });
  });
  db.memberCatalogVersion = 1;
  return db;
}
