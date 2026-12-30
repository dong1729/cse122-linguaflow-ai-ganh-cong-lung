import { isLate } from "./assessment.js";
import { dayKey, shift } from "./week.js";
export const SKILLS = {
  vocabulary: "Từ vựng",
  listening: "Nghe",
  speaking: "Nói",
  writing: "Viết",
};
// Máy chủ không gửi tài khoản đã khóa cho giảng viên, nên tên có thể không còn.
export const studentName = (db, id) =>
  db.users.find((u) => u.id === id)?.name || `Tài khoản đã khóa #${id}`;
export const mean = (values) =>
  values.length
    ? Math.round((values.reduce((s, n) => s + n, 0) / values.length) * 10) / 10
    : null;
export function skillsFor(db, studentId, teacherId) {
  const result = Object.fromEntries(Object.keys(SKILLS).map((k) => [k, []]));
  for (const s of db.submissions.filter(
    (s) => s.studentId === studentId && s.status === "graded",
  )) {
    const a = db.assignments.find((a) => a.id === s.assignmentId);
    if (a && (!teacherId || a.teacherId === teacherId))
      result[a.type]?.push(s.score);
  }
  for (const r of db.quizResults.filter((r) => r.studentId === studentId)) {
    const q = db.quizzes.find((q) => q.id === r.quizId);
    if (!teacherId || q?.ownerId === teacherId)
      result[q?.primarySkill === "listening" ? "listening" : "vocabulary"].push(
        r.score,
      );
  }
  for (const l of db.progressLogs.filter(
    (l) => l.studentId === studentId && l.kind === "listening" && l.total > 0,
  )) {
    const lesson = db.listeningLessons.find((x) => x.id === l.resourceId);
    if (!teacherId || lesson?.ownerId === teacherId)
      result.listening.push((l.correct / l.total) * 10);
  }
  return Object.entries(result).map(([key, scores]) => ({
    key,
    label: SKILLS[key],
    score: mean(scores),
    count: scores.length,
  }));
}
export function classOverview(db, teacherId, now = new Date()) {
  const assignments = db.assignments.filter(
    (a) => a.teacherId === teacherId && a.status === "active",
  );
  const members = new Set(assignments.flatMap((a) => a.studentIds));
  const students = db.users.filter(
    (u) => u.role === "student" && u.status === "active" && members.has(u.id),
  );
  const gradeValues = [];
  const rows = students.map((student) => {
    const own = assignments.filter((a) => a.studentIds.includes(student.id));
    const submitted = own
      .map((a) =>
        db.submissions.find(
          (s) => s.studentId === student.id && s.assignmentId === a.id,
        ),
      )
      .filter(Boolean);
    gradeValues.push(...submitted.filter(s=>s.status==="graded" && Number.isFinite(s.score)).map(s=>s.score));
    const missing = own.filter(
      (a) => !submitted.some((s) => s.assignmentId === a.id),
    );
    // Hạn lúc nộp nằm trong brief: giảng viên sửa hạn sau đó không đổi nhãn nộp muộn.
    const late = submitted.filter((s) =>
      isLate(s, s.brief || own.find((a) => a.id === s.assignmentId)),
    );
    const skills = skillsFor(db, student.id, teacherId),
      weak = skills.filter((s) => s.score !== null && s.score < 5);
    return {
      student,
      assigned: own.length,
      submitted: submitted.length,
      missing: missing.length,
      overdue: missing.filter((a) => new Date(a.dueAt) < now).length,
      late: late.length,
      completion: own.length
        ? Math.round((submitted.length / own.length) * 100)
        : 0,
      average: mean(
        submitted.filter((s) => s.status === "graded").map((s) => s.score),
      ),
      skills,
      weak,
    };
  });
  const total = rows.reduce((s, r) => s + r.assigned, 0),
    completed = rows.reduce((s, r) => s + r.submitted, 0);
  return {
    rows,
    total,
    completed,
    completion: total ? Math.round((completed / total) * 100) : 0,
    average: mean(gradeValues),
  };
}
// Bốn khoảng 7 ngày tính đến hôm nay, cùng múi giờ với streak.
export function weeklyQuizScores(results, now = new Date()) {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
  const today = Date.parse(day.format(now));
  const buckets = Array.from({ length: 4 }, () => []);
  for (const result of results) {
    const time = Date.parse(result.completedAt || result.createdAt);
    if (!Number.isFinite(time) || time > now.getTime() || !Number.isFinite(result.score)) continue;
    const age = (today - Date.parse(day.format(time))) / 86400000;
    if (age >= 0 && age < 28) buckets[3 - Math.floor(age / 7)].push(result.score);
  }
  return buckets.map((scores, i) => ({
    label: "Tuần " + (i + 1), value: mean(scores), count: scores.length,
  }));
}

export function studentOverview(db, id, now = new Date()) {
  const logs = db.progressLogs.filter((l) => l.studentId === id),
    results = db.quizResults.filter((r) => r.studentId === id),
    reviews = db.cardReviews.filter((r) => r.studentId === id);
  const learned = new Set(logs.flatMap((l) => l.learnedCardIds || []));
  reviews.forEach((r) =>
    r.status === "remembered"
      ? learned.add(r.cardId)
      : learned.delete(r.cardId),
  );
  const days = new Set(logs.map((l) => l.date)),
    d = new Date(now);
  let streak = 0;
  if (!days.has(d.toLocaleDateString("en-CA",{timeZone:"Asia/Ho_Chi_Minh"}))) d.setDate(d.getDate() - 1);
  while (days.has(d.toLocaleDateString("en-CA",{timeZone:"Asia/Ho_Chi_Minh"}))) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  const weeks = Array.from({ length: 4 }, (_, i) => {
    // So sánh chuỗi YYYY-MM-DD theo giờ Việt Nam, không phụ thuộc múi giờ của máy.
    const start = shift(dayKey(now), -(3 - i) * 7 - 6),
      end = shift(start, 7);
    const cards = new Set(
      logs
        .filter((l) => l.date >= start && l.date < end)
        .flatMap((l) => l.learnedCardIds || []),
    );
    return { label: `Tuần ${i + 1}`, value: cards.size };
  });
  return {
    logs,
    results,
    reviews,
    learned: learned.size,
    streak,
    minutes: Math.round(logs.reduce((s, l) => s + l.minutes, 0) * 100) / 100,
    average: mean(results.map((r) => r.score)),
    weeks,
    quizWeeks: weeklyQuizScores(results, now),
    skills: skillsFor(db, id),
    activity: Object.entries(SKILLS).map(([key, label]) => ({
      label,
      value:
        logs.filter((l) =>
          key === "vocabulary"
            ? ["flashcard", "quiz"].includes(l.kind)
            : key === "listening"
              ? ["listening", "video"].includes(l.kind)
              : l.kind === key,
        ).length +
        db.submissions.filter(
          (s) =>
            s.studentId === id &&
            db.assignments.some(
              (a) => a.id === s.assignmentId && a.type === key,
            ),
        ).length,
    })),
  };
}
export function makePlan(db, id) {
  const reviews = db.cardReviews.filter(
    (r) => r.studentId === id && r.status === "review",
  );
  const cards = reviews
    .map((r) =>
      db.flashcards.find((c) => c.id === r.cardId && c.status === "active"),
    )
    .filter(Boolean)
    .slice(0, 5);
  const wrong = db.quizResults
    .filter((r) => r.studentId === id)
    .slice(-3)
    .flatMap(
      (r) =>
        r.wrongQuestions ||
        db.quizzes
          .find((q) => q.id === r.quizId)
          ?.questions.filter((q, i) => q.answer !== r.answers[i]) ||
        [],
    );
  const unique = [...new Map(wrong.map((q) => [q.question, q])).values()].slice(
    0,
    3,
  );
  if (!cards.length && !unique.length)
    return {
      empty: true,
      explanation:
        "Chưa có câu sai hoặc thẻ Cần ôn. Hãy làm một quiz hoặc đánh giá thẻ để cá nhân hóa.",
    };
  // Chỉ có một loại nội dung thì dồn 8 phút cho loại đó, không tạo bước "0 thẻ" hay "0 câu".
  const minutes = cards.length && unique.length ? 4 : 8;
  return {
    empty: false,
    cardIds: cards.map((c) => c.id),
    questions: unique,
    steps: [
      cards.length && { minutes, title: `Ôn ${cards.length} thẻ cần nhớ`, kind: "cards" },
      unique.length && { minutes, title: `Sửa ${unique.length} câu quiz sai`, kind: "quiz" },
      { minutes: 2, title: cards.length ? "Viết 2 câu với từ vừa ôn" : "Viết 2 câu với điều vừa sửa", kind: "reflection" },
    ].filter(Boolean),
    explanation: `Tổng hợp ${reviews.length} thẻ Cần ôn và câu sai trong 3 lượt quiz gần nhất; quy tắc 8 phút ôn + 2 phút viết, không phải dự đoán năng lực.`,
  };
}

/** Định nghĩa XP dùng chung cho Tổng quan và khu tự học (một nguồn sự thật).
 * XP = 10 × thẻ đã nhớ + 25 × quiz đã nộp + 15 × ngày trong chuỗi hiện tại
 *      + XP ghi trên từng lượt luyện khu tự học (progressLogs.source = "member-practice").
 * Chỉ là chỉ số động lực trong bản mô phỏng, không phải điểm chính thức. */
export const XP_RULES = Object.freeze({ card: 10, quiz: 25, streakDay: 15, practiceCap: 200 });

// Chuỗi dài nhất trong tập ngày "YYYY-MM-DD" (giờ địa phương của trình duyệt).
export function longestStreak(dayKeys) {
  const days = [...new Set(dayKeys)].filter(Boolean).sort();
  let best = 0, run = 0, prev = null;
  for (const key of days) {
    const cur = new Date(`${key}T00:00:00`);
    run = prev && Math.round((cur - prev) / 86400000) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = cur;
  }
  return best;
}

export function learnerMetrics(db, studentId, now = new Date()) {
  const s = studentOverview(db, studentId, now);
  const quizzes = s.results.filter((r) => r.status === "completed");
  const practice = s.logs.filter(
    (l) => l.source === "member-practice" && l.status === "completed",
  );
  // Giới hạn XP mỗi lượt để dữ liệu lỗi/sửa tay không thổi phồng tổng.
  const practiceXp = practice.reduce(
    (sum, l) => sum + Math.min(XP_RULES.practiceCap, Math.max(0, Number(l.xp) || 0)),
    0,
  );
  const xp =
    s.learned * XP_RULES.card +
    quizzes.length * XP_RULES.quiz +
    s.streak * XP_RULES.streakDay +
    practiceXp;
  return {
    xp,
    streak: s.streak,
    bestStreak: longestStreak(s.logs.map((l) => l.date)),
    learned: s.learned,
    quizCount: quizzes.length,
    // Điểm quiz lưu theo thang 10 → đổi sang %; null khi chưa có quiz.
    quizAccuracy: s.average === null ? null : Math.round(s.average * 10),
    practiceCount: practice.length,
    practiceXp,
    activityCount: s.logs.length,
    today: now.toLocaleDateString("en-CA",{timeZone:"Asia/Ho_Chi_Minh"}),
  };
}

// Mỗi loại hoạt động chỉ mở một bước, kể cả khi sinh viên luyện nhiều lần.
export function startingChecklist(db, studentId) {
  const finished = new Set(
    db.progressLogs
      .filter(log => log.studentId === studentId && log.status === "completed")
      .map(log => log.kind),
  );
  if (db.quizResults.some(result => result.studentId === studentId && result.status === "completed")) {
    finished.add("quiz");
  }
  return [
    { kind: "flashcard", label: "Ôn và đánh giá một thẻ từ", route: "student-flashcard" },
    { kind: "listening", label: "Hoàn tất một bài luyện nghe", route: "student-listening" },
    { kind: "quiz", label: "Nộp một bài quiz", route: "student-quiz" },
  ].map(step => ({ ...step, done: finished.has(step.kind) }));
}
