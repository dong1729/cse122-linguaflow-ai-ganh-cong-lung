export const words = (text) =>
  String(text || "")
    .toLowerCase()
    .replace(/[‘’]/g, "'") // Bàn phím điện thoại gõ don’t, học liệu ghi don't.
    .match(/[a-z]+(?:['-][a-z]+)*/g) || [];
export const normalize = (text) => words(text).join(" ");
export function keywordsFrom(text) {
  return [
    ...new Set(
      String(text || "")
        .split(/[,;\n]/)
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean),
    ),
  ].slice(0, 15);
}
export function analyzeDraft(text, keywords = [], targetWords = 80) {
  const tokens = words(text),
    normalized = ` ${normalize(text)} `;
  const found = keywords.filter((k) =>
    normalized.includes(` ${normalize(k)} `),
  );
  const errors = [];
  for (const [pattern, fix] of [
    [/\bi am agree\b/i, "Dùng “I agree” thay cho “I am agree”."],
    [/\bshe go\b/i, "Hiện tại đơn: cân nhắc “she goes”."],
    [/\bthey is\b/i, "Chủ ngữ số nhiều: dùng “they are”."],
    [/\bhe have\b/i, "Với “he”, hiện tại đơn dùng “has”."],
    [/\bmore better\b/i, "Dùng “better”, không dùng “more better”."],
  ])
    if (pattern.test(text)) errors.push(fix);
  const coverage = keywords.length ? found.length / keywords.length : null;
  const lengthRatio = Math.min(1, tokens.length / Math.max(1, targetWords));
  const score = Math.max(
    0,
    Math.min(
      10,
      Math.round(
        (lengthRatio * 5 +
          (coverage === null ? 2.5 : coverage * 3) +
          2 -
          errors.length * 0.7) *
          10,
      ) / 10,
    ),
  );
  return {
    wordCount: tokens.length,
    found,
    missing: keywords.filter((k) => !found.includes(k)),
    coverage,
    errors,
    score,
    suggestedRange: [
      Math.max(0, score - 1).toFixed(1),
      Math.min(10, score + 1).toFixed(1),
    ],
    suggestions: [
      ...(tokens.length < targetWords
        ? [`Bổ sung ví dụ để đạt khoảng ${targetWords} từ.`]
        : []),
      ...errors,
      ...(keywords.length && found.length < keywords.length
        ? ["Thêm từ khóa còn thiếu một cách tự nhiên."]
        : []),
      "Thêm câu kết và đọc lại cách liên kết các ý.",
    ],
  };
}
/** Levenshtein theo từ: so khớp dictation có từ thêm/bớt, không lệch cả câu. */
export function compareDictation(expected, actual) {
  const a = words(expected),
    b = words(actual),
    dp = Array.from({ length: a.length + 1 }, () =>
      Array(b.length + 1).fill(0),
    );
  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
  let i = a.length,
    j = b.length,
    correct = 0,
    missing = 0,
    extra = 0,
    wrong = 0;
  while (i || j) {
    if (
      i &&
      j &&
      dp[i][j] === dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
    ) {
      a[i - 1] === b[j - 1] ? correct++ : wrong++;
      i--;
      j--;
    } else if (i && dp[i][j] === dp[i - 1][j] + 1) {
      missing++;
      i--;
    } else {
      extra++;
      j--;
    }
  }
  return {
    correct,
    wrong,
    missing,
    extra,
    total: a.length,
    accuracy: a.length ? Math.round((correct / a.length) * 100) : 0,
  };
}
export function gradeQuiz(quiz, answers) {
  if (
    answers.length !== quiz.questions.length ||
    answers.some(
      (a, i) =>
        !Number.isInteger(a) || a < 0 || a >= quiz.questions[i].options.length,
    )
  )
    throw Error("Vui lòng trả lời đầy đủ câu hỏi.");
  const correct = quiz.questions.filter(
    (q, i) => q.answer === answers[i],
  ).length;
  return {
    correct,
    total: quiz.questions.length,
    score: Math.round((correct / quiz.questions.length) * 100) / 10,
    wrongQuestions: quiz.questions
      .filter((q, i) => q.answer !== answers[i])
      .map((q) => structuredClone(q)),
  };
}
// Bài còn nhận bài nộp: đang giao, đã tới giờ mở và chưa bị khóa vì quá hạn.
export const acceptsWork = (a, now = Date.now()) =>
  a.status === "active" &&
  (!a.opensAt || Date.parse(a.opensAt) <= now) &&
  (Boolean(a.allowLate) || Date.parse(a.dueAt) >= now);
// Số phút tính cho một lượt luyện. Trang để mở qua đêm không được tính là đang học.
export const studyMinutes = (started, limit, now = Date.now()) =>
  Math.max(1, Math.min(limit, Math.round((now - started) / 60000) || 1));
// Chép chính tả lưu sau từng câu. Tính theo giây, nếu không bài 10 câu ngắn sẽ thành ít nhất 10 phút.
export const cueMinutes = (started, now = Date.now()) =>
  Math.round(Math.max(0, Math.min(5, (now - started) / 60000)) * 100) / 100 || 0;
export const isLate = (submission, assignment) =>
  Boolean(
    submission && new Date(submission.submittedAt) > new Date(assignment.dueAt),
  );
/** Tạo gợi ý chữ cái đầu cho từng từ trong câu dictation, giữ nguyên dấu câu. */
export function maskFirstLetters(text) {
  return String(text || "").replace(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g, (token) =>
    token.length <= 1 ? token : token[0] + "_".repeat(token.length - 1),
  );
}

