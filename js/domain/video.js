/** Pure rules: validation, timeline and progress can be explained/tested without DOM. */
import { VIDEO_CATALOG } from "./video-catalog.js";
export function migrateVideos(db) {
  db.videoLessons ||= [];
  db.videoProgress ||= [];
  if (!db.videoCatalogVersion) {
    for (const row of VIDEO_CATALOG) {
      if (db.videoLessons.some((x) => x.id === row.id))
        throw Error("Trùng ID video khi nâng cấp. Hãy xuất bản sao dữ liệu.");
      db.videoLessons.push(structuredClone(row));
    }
    db.videoCatalogVersion = 1;
  }
  return db;
}
export function youtubeVideoId(value) {
  let url;
  try {
    url = new URL(String(value).trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port)
    return null;
  const youtube = ["youtube.com", "www.youtube.com", "m.youtube.com"];
  let id;
  if (url.hostname === "youtu.be") id = url.pathname.slice(1);
  if (youtube.includes(url.hostname)) {
    id = url.pathname === "/watch"
      ? url.searchParams.get("v")
      : url.pathname.match(/^\/(?:shorts|embed)\/([^/]+)$/)?.[1];
  }
  return /^[\w-]{11}$/.test(id || "") ? id : null;
}

export function mediaUrl(value) {
  const raw = String(value || "").trim();
  if (/^\/api\/studio\/media\/[a-f0-9-]{36}\.(mp4|webm)$/.test(raw)) return raw;
  const id = youtubeVideoId(raw);
  if (id) return `https://www.youtube.com/watch?v=${id}`;
  if (!raw || (!raw.startsWith("assets/video/") && !raw.startsWith("https://")))
    throw Error(
      "Dùng liên kết YouTube HTTPS, đường dẫn assets/video/ hoặc URL HTTPS trực tiếp đến MP4/WebM.",
    );
  const url = new URL(raw, "https://linguaflow.local/");
  if (
    url.username ||
    url.password ||
    (raw.startsWith("assets/") && !url.pathname.startsWith("/assets/video/")) ||
    !/\.(mp4|webm)$/i.test(url.pathname)
  )
    throw Error(
      "Dùng liên kết đến một video YouTube hoặc tệp MP4/WebM hợp lệ.",
    );
  return raw;
}
// currentTopicId: chủ đề bài đang dùng, được giữ lại dù đã lưu trữ; chỉ cấm chọn mới.
export function validateVideo(input, db, currentTopicId) {
  const lesson = structuredClone(input);
  lesson.title = String(lesson.title || "").trim();
  if (!lesson.title || lesson.title.length > 120)
    throw Error("Tên video cần 1–120 ký tự.");
  if (!["A2", "B1", "B2", "C1"].includes(lesson.level))
    throw Error("Cấp độ không hợp lệ.");
  if (!["active", "draft", "archived"].includes(lesson.status))
    throw Error("Trạng thái không hợp lệ.");
  if (
    !(currentTopicId && Number(lesson.topicId) === currentTopicId) &&
    !db.topics.some(
      (t) => t.id === Number(lesson.topicId) && t.status === "active",
    )
  )
    throw Error("Chọn chủ đề đang hoạt động.");
  lesson.topicId = Number(lesson.topicId);
  lesson.sourceUrl = mediaUrl(lesson.sourceUrl);
  if (!String(lesson.sourceCredit || "").trim())
    throw Error("Cần ghi nguồn/quyền sử dụng video.");
  if (
    !Number.isFinite(lesson.duration_sec) ||
    lesson.duration_sec <= 0 ||
    lesson.duration_sec > 7200
  )
    throw Error("Thời lượng phải từ trên 0 đến 7200 giây.");
  if (
    !Array.isArray(lesson.segments) ||
    !lesson.segments.length ||
    lesson.segments.length > 200
  )
    throw Error("Cần 1–200 câu transcript.");
  let end = 0;
  // Bài luyện của sinh viên lưu theo mã câu, nên xóa hay chèn một câu không được đánh số lại các câu khác.
  const usedIds = new Set(),
    isId = (id) => Number.isInteger(id) && id > 0;
  let lastId = Math.max(0, ...lesson.segments.map((s) => (isId(s.id) ? s.id : 0)));
  lesson.segments.forEach((s, i) => {
    if (
      !Number.isFinite(s.start) ||
      !Number.isFinite(s.end) ||
      s.start < end ||
      s.end <= s.start ||
      s.end > lesson.duration_sec + 0.1 ||
      !String(s.text || "").trim() ||
      !String(s.translation || "").trim()
    )
      throw Error(
        `Câu ${i + 1}: cần EN/VI, 0 ≤ start < end ≤ thời lượng và không chồng mốc.`,
      );
    if (!isId(s.id) || usedIds.has(s.id)) s.id = ++lastId;
    usedIds.add(s.id);
    end = s.end;
  });
  if (
    !Array.isArray(lesson.questions) ||
    !lesson.questions.length ||
    lesson.questions.length > 10
  )
    throw Error("Cần 1–10 bài tập.");
  lesson.questions.forEach((q, i) => {
    q.id = i + 1;
    if (!q.question?.trim() || !q.explain?.trim())
      throw Error(`Bài tập ${i + 1} cần câu hỏi và giải thích.`);
    if (q.type === "mcq") {
      if (
        q.options?.length !== 4 ||
        q.options.some((o) => typeof o !== "string" || !o.trim()) ||
        new Set(q.options.map((o) => o.trim().toLowerCase())).size !== 4 ||
        !Number.isInteger(q.answer) ||
        q.answer < 0 ||
        q.answer > 3
      )
        throw Error(
          "Trắc nghiệm cần 4 lựa chọn khác nhau và answer là index 0–3.",
        );
    } else if (q.type === "gap") {
      if (
        (q.question.match(/_____/g) || []).length !== 1 ||
        typeof q.answer !== "string" ||
        !q.answer.trim() ||
        !lesson.segments.some((s) =>
          s.text.toLowerCase().includes(q.answer.toLowerCase()),
        )
      )
        throw Error("Điền từ cần một _____ và đáp án có trong transcript.");
    } else throw Error("Loại bài tập chỉ hỗ trợ mcq hoặc gap.");
  });
  return lesson;
}
export const activeSegment = (segments, time) =>
  segments.findIndex((s) => time >= s.start && time < s.end);
export const normalizeAnswer = (text) =>
  String(text || "")
    .trim()
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[.,!?;:]/g, "")
    .replace(/\s+/g, " ");
export function gradeVideo(lesson, answers) {
  if (
    lesson.questions.some(
      (q) => answers[q.id] === undefined || answers[q.id] === "",
    )
  )
    throw Error("Hãy trả lời đủ các câu hỏi.");
  const checks = lesson.questions.map((q) =>
    q.type === "mcq"
      ? Number(answers[q.id]) === q.answer
      : normalizeAnswer(answers[q.id]) === normalizeAnswer(q.answer),
  );
  return {
    checks,
    correct: checks.filter(Boolean).length,
    total: checks.length,
  };
}
/** Count distinct seconds only during real playback; a seek never grants watch credit. */
export function addWatchSample(
  watched,
  previous,
  current,
  wallSeconds,
  rate,
  playing,
) {
  const result = new Set(watched);
  const delta = current - previous;
  if (playing && delta > 0 && delta <= Math.min(3, wallSeconds * rate + 0.6))
    for (
      let second = Math.floor(previous);
      second < Math.floor(current);
      second++
    )
      result.add(second);
  return [...result];
}
export function saveVideoProgress(
  db,
  put,
  { studentId, lessonId, watchedSeconds, position, exercise, day },
) {
  const lesson = db.videoLessons.find(
    (l) => l.id === lessonId && l.status === "active",
  );
  if (!lesson) throw Error("Video đã được lưu trữ hoặc không còn khả dụng.");
  const old = db.videoProgress.find(
    (p) => p.studentId === studentId && p.lessonId === lessonId,
  );
  const watched = [
    ...new Set([...(old?.watchedSeconds || []), ...watchedSeconds]),
  ].filter(
    (s) => Number.isInteger(s) && s >= 0 && s < Math.floor(lesson.duration_sec),
  );
  const log = db.progressLogs.find(
    (l) =>
      l.studentId === studentId &&
      l.kind === "video" &&
      l.resourceId === lessonId &&
      l.date === day,
  );
  const delta = Math.max(
    0,
    watched.length - (old?.watchedSeconds?.length || 0),
  );
  if (delta)
    put("progressLogs", {
      ...log,
      studentId,
      kind: "video",
      seconds: watched,
      skill: "listening",
      resourceId: lessonId,
      date: day,
      minutes: Math.round(((log?.minutes || 0) + delta / 60) * 10000) / 10000,
      status: "in_progress",
    });
  const result = exercise || old?.exercise;
  const completion =
    watched.length / Math.max(1, Math.floor(lesson.duration_sec));
  return put("videoProgress", {
    ...old,
    studentId,
    lessonId,
    watchedSeconds: watched,
    position: Math.max(0, Math.min(position, lesson.duration_sec)),
    exercise: result,
    status:
      completion >= 0.8 && result?.total > 0 && result.correct === result.total
        ? "completed"
        : "in_progress",
  });
}
