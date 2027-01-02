export const blocks = [
  "Công thức",
  "Bảng so sánh",
  "Cách dùng",
  "Ví dụ",
  "Mẹo ghi nhớ",
  "Ngoại lệ",
  "Lỗi thường gặp",
];
export const kinds = {
  choice: "Trắc nghiệm",
  gap: "Điền từ",
  rewrite: "Viết lại / sửa lỗi",
};
export const levels = ["A1", "A2", "B1", "B2", "C1"];
export const normalized = (s) =>
  s
    .trim()
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/[\s.!?]+$/, "")
    .replace(/\s+/g, " ");
export const published = (groups) =>
  groups
    .filter((g) => g.status === "published")
    .map((g) => ({
      ...g,
      lessons: g.lessons.filter((l) => l.status === "published"),
    }))
    .filter((g) => g.lessons.length);
export const editable = (user, g) =>
  user.role === "admin" || (user.role === "teacher" && user.id === g.owner);
export function grade(lesson, answers) {
  const marks = lesson.exercises.map((q, i) =>
    q.type === "choice"
      ? q.answer === answers[i]
      : normalized(q.answer) === normalized(answers[i]),
  );
  return { marks, score: marks.filter(Boolean).length, total: marks.length };
}
export function validate(groups) {
  const ids = new Set();
  function check(ok, msg = "Giáo trình không đúng định dạng.") {
    if (!ok) throw Object.assign(Error(msg), { status: 400 });
  }
  function text(s, max = 3000) {
    check(
      typeof s === "string" && s.trim() && s.length <= max,
      "Kiểm tra nội dung còn trống hoặc quá dài.",
    );
  }
  function list(v, max) {
    check(Array.isArray(v) && v.length <= max);
  }
  function base(x) {
    check(
      x &&
        typeof x.id === "string" &&
        /^[a-z0-9-]{1,64}$/.test(x.id) &&
        !ids.has(x.id),
      "Mã bài hoặc nhóm không hợp lệ hoặc trùng.",
    );
    ids.add(x.id);
    text(x.title, 140);
    check(["draft", "published"].includes(x.status));
  }
  list(groups, 100);
  for (const g of groups) {
    base(g);
    list(g.lessons, 100);
    check(g.owner === null || Number.isSafeInteger(g.owner));
    for (const l of g.lessons) {
      base(l);
      text(l.goal);
      check(
        levels.includes(l.level) &&
          Number.isInteger(l.minutes) &&
          l.minutes > 0 &&
          l.minutes <= 240,
        "Chọn cấp độ và thời lượng 1–240 phút.",
      );
      list(l.sections, 60);
      list(l.exercises, 60);
      for (const b of l.sections) {
        check(blocks.includes(b?.type));
        text(b.text);
        if (b.type === "Ví dụ") {
          text(b.translation);
          text(b.reason);
        }
      }
      for (const q of l.exercises) {
        check(Object.hasOwn(kinds, q?.type));
        text(q.prompt);
        text(q.answer, 500);
        text(q.reason);
        text(q.hint);
        if (q.type === "choice") {
          list(q.options, 8);
          q.options.forEach((v) => text(v, 500));
          check(
            q.options.length >= 2 &&
              new Set(q.options.map(normalized)).size === q.options.length &&
              q.options.includes(q.answer),
            "Cần 2–8 lựa chọn khác nhau và đáp án khớp một lựa chọn.",
          );
        }
      }
      if (l.status === "published")
        check(
          l.sections.length &&
            Object.keys(kinds).every((t) =>
              l.exercises.some((q) => q.type === t),
            ),
          "Bài xuất bản cần lý thuyết và đủ 3 dạng bài tập.",
        );
    }
  }
  check(JSON.stringify(groups).length < 850000, "Giáo trình quá lớn.");
  return groups;
}
