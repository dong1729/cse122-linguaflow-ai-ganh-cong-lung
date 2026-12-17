/** Danh mục bài học công khai cho khách (không phụ thuộc DOM để test bằng node:test).
 * Gom bộ từ (flashcards), bài nghe (dictation) và quiz đang công bố thành một danh sách chung.
 * Luyện viết cần tài khoản nên không có bài công khai; trang hiển thị trạng thái "cần đăng nhập". */

export const SKILLS = [
  { id: "all", label: "Tất cả", icon: "layers" },
  { id: "flashcards", label: "Flashcards", icon: "cards" },
  { id: "dictation", label: "Dictation", icon: "headphones" },
  { id: "quiz", label: "Quiz", icon: "checks" },
  { id: "writing", label: "Luyện viết", icon: "sparkles" },
];
export const LEVELS = ["all", "A2", "B1", "B2", "C1"];

const PUBLISHED = ["active", "published"];
const isPublished = (row) => PUBLISHED.includes(row?.status);
const rows = (value) => (Array.isArray(value) ? value : []);

// Bỏ dấu tiếng Việt và viết thường để tìm "tu vung" vẫn ra "từ vựng".
export function normalize(text) {
  return String(text ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

export function buildCatalog(db) {
  const topicName = (id) => rows(db?.topics).find((t) => t.id === id)?.name ?? "";
  const topicText = (id) => rows(db?.topics).find((t) => t.id === id)?.description ?? "";
  const cardCount = (set) =>
    Number(set.cardCount) || rows(db?.flashcards).filter((c) => c.setId === set.id).length;

  const vocab = rows(db?.vocabSets).filter(isPublished).map((set) => ({
    key: `flashcards-${set.id}`,
    skill: "flashcards",
    title: set.title,
    level: set.level,
    topicId: set.topicId,
    topic: topicName(set.topicId),
    description: set.description || topicText(set.topicId),
    estimate: Math.ceil(cardCount(set)/2),
    meta: `${cardCount(set)} thẻ từ`,
    action: { label: "Học thử", page: "visitor-preview", level: set.level },
  }));

  const listening = rows(db?.listeningLessons).filter(isPublished).map((lesson) => ({
    key: `dictation-${lesson.id}`,
    skill: "dictation",
    title: lesson.title,
    level: lesson.level,
    topicId: lesson.topicId,
    topic: topicName(lesson.topicId),
    description: lesson.description || topicText(lesson.topicId),
    meta: `~${Math.max(1, Math.round((Number(lesson.duration_sec) || 60) / 60))} phút nghe` + (lesson.transcript_segments?.length?` · ${lesson.transcript_segments.length} câu`:""),
    action: { label: "Đăng ký để luyện", page: "register" },
  }));

  const quizzes = rows(db?.quizzes).filter(isPublished).map((quiz) => ({
    key: `quiz-${quiz.id}`,
    skill: "quiz",
    title: quiz.title,
    level: quiz.level,
    topicId: quiz.topicId,
    topic: topicName(quiz.topicId),
    description: quiz.description || "Trắc nghiệm có giải thích ngay sau mỗi câu.",
    estimate: Math.ceil(rows(quiz.questions).length*0.75),
    meta: `${rows(quiz.questions).length} câu hỏi`,
    action: { label: "Làm thử", page: "visitor-preview", level: quiz.level },
  }));

  return [...vocab, ...listening, ...quizzes];
}

export function filterCatalog(items, { skill = "all", level = "all", query = "" } = {}) {
  const q = normalize(query);
  return rows(items).filter(
    (item) =>
      (skill === "all" || item.skill === skill) &&
      (level === "all" || item.level === level) &&
      (!q || normalize(`${item.title} ${item.topic} ${item.description}`).includes(q)),
  );
}

// Đếm số bài theo kỹ năng để hiện cạnh từng mục ở thanh bên.
export function countBySkill(items) {
  const counts = { all: rows(items).length };
  for (const item of rows(items)) counts[item.skill] = (counts[item.skill] || 0) + 1;
  return counts;
}

// Đọc bộ lọc từ URL (?skill=quiz&level=B1&q=campus); giá trị lạ quay về mặc định.
export function readFilters(search) {
  const params = new URLSearchParams(search);
  const skill = params.get("skill");
  const level = params.get("level");
  return {
    skill: SKILLS.some((s) => s.id === skill) ? skill : "all",
    level: LEVELS.includes(level) ? level : "all",
    query: (params.get("q") || "").slice(0, 80),
  };
}
