/** Canonical JSON có status học; UI cũ dùng status xuất bản.
 * Adapter giữ đầy đủ trường gốc, thêm alias và tách learningStatus/publicationStatus.
 * cardReviews là nguồn SRS thực tế theo studentId/cardId. */
export const CURRICULUM_VERSION = "2026.12.university.v1";
const typeNames = { adj: "adjective", adv: "adverb" };
const clone = (value) => structuredClone(value);
export function adaptQuestion(q) {
  return {
    ...q,
    explain: q.explain ?? q.explain_correct ?? "",
    optionExplanations:
      q.optionExplanations ??
      q.options.map((_, i) =>
        i === q.answer
          ? q.explain_correct
          : q.explain_wrong?.[i] || q.explain || "Đối chiếu giải thích đáp án.",
      ),
  };
}
export function adaptCurriculum(input) {
  const db = clone(input);
  db.flashcards = (db.flashcards || []).map((card) => ({
    ...card,
    learningStatus: ["new", "learning", "review", "mastered"].includes(
      card.status,
    )
      ? card.status
      : card.learningStatus || "new",
    publicationStatus:
      card.publicationStatus ||
      (["active", "draft", "archived"].includes(card.status)
        ? card.status
        : "active"),
    status:
      card.publicationStatus ||
      (["active", "draft", "archived"].includes(card.status)
        ? card.status
        : "active"),
    type: typeNames[card.type] || card.type,
    meaning: card.meaning ?? card.meaning_vi ?? "",
    example: card.example ?? card.example_en ?? "",
  }));
  db.listeningLessons = (db.listeningLessons || []).map((lesson) => ({
    ...lesson,
    transcript: lesson.transcript ?? lesson.script_text ?? "",
    sentences:
      lesson.sentences ?? lesson.transcript_segments?.map((s) => s.text) ?? [],
    questions:
      lesson.questions ??
      lesson.dictation_blanks?.map((blank) => ({
        ...blank,
        explain: blank.explanation_vi,
      })) ??
      [],
  }));
  db.quizzes = (db.quizzes || []).map((quiz) => ({
    ...quiz,
    questions: quiz.questions.map(adaptQuestion),
  }));
  db.quizResults = (db.quizResults || []).map((result) => ({
    ...result,
    ...(result.wrongQuestions
      ? { wrongQuestions: result.wrongQuestions.map(adaptQuestion) }
      : {}),
    ...(result.questionSnapshot
      ? { questionSnapshot: result.questionSnapshot.map(adaptQuestion) }
      : {}),
  }));
  db.reviewPlans = (db.reviewPlans || []).map((plan) => ({
    ...plan,
    questions: (plan.questions || []).map(adaptQuestion),
  }));
  // Danh mục tham khảo video được cập nhật độc lập với dữ liệu học tập.
  db.videoRecommendations ||= null;
  db.cardReviews = (db.cardReviews || []).map((review) => ({
    ...review,
    learningStatus:
      review.learningStatus ||
      (["new", "learning", "review", "mastered"].includes(review.status)
        ? review.status
        : review.status === "remembered"
          ? "mastered"
          : "review"),
    status: ["mastered", "remembered"].includes(review.status)
      ? "remembered"
      : "review",
    ease: review.ease ?? review.easeFactor ?? 2.5,
    nextReviewAt: review.nextReviewAt ?? review.nextReviewDate ?? null,
  }));
  return db;
}
/** Chỉ gọi trên lần nạp mẫu đầu tiên. Dịch ngày tương đối để streak/biểu đồ
 * vẫn có ý nghĩa nếu nhóm mở dự án sau ngày soạn học liệu. */
export function anchorDemoDates(input, today = new Date()) {
  const db = clone(input),
    anchor = db.metadata?.seedReferenceDate;
  if (!anchor) return db;
  const target =
    today instanceof Date ? today.toLocaleDateString("en-CA") : today;
  const delta =
    Date.parse(`${target}T12:00:00Z`) - Date.parse(`${anchor}T12:00:00Z`);
  const shift = (value) =>
    !value
      ? value
      : value.length === 10
        ? new Date(Date.parse(`${value}T12:00:00Z`) + delta)
            .toISOString()
            .slice(0, 10)
        : new Date(Date.parse(value) + delta).toISOString();
  // Danh mục giữ ngày biên soạn. Chỉ dịch ngày hoạt động demo và hạn bài mẫu.
  for (const row of db.assignments || [])
    if (row.curriculumId) row.dueAt = shift(row.dueAt);
  for (const table of [
    "quizResults",
    "progressLogs",
    "cardReviews",
    "reviewPlans",
    "submissions",
  ])
    for (const row of db[table] || []) {
      if (!row.isDemo) continue;
      for (const field of [
        "createdAt",
        "updatedAt",
        "completedAt",
        "submittedAt",
        "gradedAt",
        "reviewedAt",
        "nextReviewDate",
        "nextReviewAt",
        "date",
      ])
        if (row[field]) row[field] = shift(row[field]);
    }
  db.metadata.demoAnchoredDate = target;
  return db;
}
/** Không ghi đè nội dung cùng ID, không thêm điểm demo vào kho đã có người học.
 * Nếu xảy ra đụng ID khác nguồn, dừng thay vì nối nhầm khóa ngoại. */
export function mergeCatalog(existing, canonical) {
  const next = clone(existing),
    source = adaptCurriculum(canonical);
  if (next.curriculumVersion === source.curriculumVersion) return next;
  for (const entity of [
    "topics",
    "vocabSets",
    "flashcards",
    "listeningLessons",
    "quizzes",
    "assignments",
  ]) {
    next[entity] ||= [];
    for (const row of source[entity]) {
      const old = next[entity].find((x) => x.id === row.id);
      if (old && old.curriculumId !== row.curriculumId)
        throw Error(
          `Trùng ID ${entity}/${row.id}. Xuất bản sao dữ liệu trước khi nhập bộ học liệu.`,
        );
      if (!old) next[entity].push(row);
    }
  }
  next.curriculumVersion = source.curriculumVersion;
  next.metadata = { ...next.metadata, curriculum: source.metadata };
  return next;
}
