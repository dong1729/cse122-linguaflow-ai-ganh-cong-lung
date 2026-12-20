import { dayOf } from "../js/domain/reward-engine.js";
import { grammarSeed } from "../js/data/grammarSeed.js";
import { validate, editable, published, grade } from "../js/types/grammar.js";
function requireValid(
  ok,
  status = 403,
  msg = "Bạn không có quyền thực hiện thao tác này.",
) {
  if (!ok) throw Object.assign(Error(msg), { status });
}
export function grammarCMS(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS grammar_catalog(id INTEGER PRIMARY KEY, rev INTEGER, content TEXT);
 CREATE TABLE IF NOT EXISTS grammar_private(student INTEGER, lesson TEXT, data TEXT, PRIMARY KEY(student,lesson));
 CREATE TABLE IF NOT EXISTS grammar_ids(id TEXT PRIMARY KEY);`);
  db.prepare("INSERT OR IGNORE INTO grammar_catalog VALUES(1,1,?)").run(
    JSON.stringify(validate(grammarSeed)),
  );
  const read = () =>
    db.prepare("SELECT * FROM grammar_catalog WHERE id=1").get();
  const keys = (gs) => gs.flatMap((g) => [g.id, ...g.lessons.map((l) => l.id)]);
  const reserve = db.prepare("INSERT OR IGNORE INTO grammar_ids VALUES(?)");
  keys(JSON.parse(read().content)).forEach((id) => reserve.run(id));
  return (u, input, viewOnly = false, known = 0) => {
    const student = u.role === "student";
    requireValid(student || ["teacher", "admin"].includes(u.role));
    if (
      known &&
      input === undefined &&
      db.prepare("SELECT rev FROM grammar_catalog WHERE id=1").get().rev ===
        known
    )
      return { rev: known, viewOnly };
    const { rev, content } = read();
    const all = JSON.parse(content);
    const visible = student
      ? published(all)
      : all
          .filter((g) => editable(u, g) || g.status === "published")
          .map((g) =>
            editable(u, g)
              ? g
              : {
                  ...g,
                  lessons: g.lessons.filter((l) => l.status === "published"),
                },
          );
    if (input === undefined) {
      const notes = student
        ? Object.fromEntries(
            db
              .prepare("SELECT * FROM grammar_private WHERE student=?")
              .all(u.id)
              .map((r) => [r.lesson, JSON.parse(r.data)]),
          )
        : {};
      return { groups: visible, rev, notes, viewOnly };
    }
    requireValid(!viewOnly && !!input);
    requireValid(
      input.rev === rev,
      409,
      "Giáo trình đã thay đổi. Xuất bản sao nếu cần rồi tải lại trang.",
    );
    if (input.action === "save") {
      requireValid(!student);
      const next = validate(input.groups);
      const originals = new Map(all.map((g) => [g.id, g]));
      const locked = (gs) => gs.filter((g) => !editable(u, g));
      requireValid(
        JSON.stringify(locked(visible)) === JSON.stringify(locked(next)),
      );
      const merged = next.map((g) => {
        const prev = originals.get(g.id);
        if (!prev) {
          requireValid(g.owner === u.id);
          return g;
        }
        requireValid(prev.owner === g.owner);
        return editable(u, prev) ? g : prev;
      });
      for (const g of all)
        if (!visible.some((v) => v.id === g.id))
          merged.splice(all.indexOf(g), 0, g);
      validate(merged);
      const oldKeys = new Set(keys(all));
      const parents = new Map(
        all.flatMap((g) => g.lessons.map((l) => [l.id, g.id])),
      );
      for (const g of merged) {
        requireValid(!parents.has(g.id));
        for (const l of g.lessons)
          requireValid(
            !originals.has(l.id) &&
              (!parents.has(l.id) || parents.get(l.id) === g.id),
          );
      }
      db.exec("BEGIN IMMEDIATE");
      try {
        for (const id of keys(merged))
          if (!oldKeys.has(id))
            requireValid(
              reserve.run(id).changes,
              409,
              "Mã đã từng được dùng. Hãy nhập dưới dạng bản sao.",
            );
        requireValid(
          db
            .prepare(
              "UPDATE grammar_catalog SET rev=rev+1,content=? WHERE id=1 AND rev=?",
            )
            .run(JSON.stringify(merged), rev).changes,
          409,
        );
        db.exec("COMMIT");
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
      return { rev: rev + 1 };
    }
    requireValid(student);
    const l = visible
      .flatMap((g) => g.lessons)
      .find((l) => l.id === input.lesson);
    requireValid(l);
    const row = db
      .prepare("SELECT data FROM grammar_private WHERE student=? AND lesson=?")
      .get(u.id, l.id);
    const data = row
      ? JSON.parse(row.data)
      : { history: [], note: "", star: false };
    let result;
    if (input.action === "attempt") {
      const a = input.answers;
      requireValid(
        Array.isArray(a) &&
          a.length === l.exercises.length &&
          a.every((v) => typeof v === "string" && v.trim() && v.length <= 500),
        400,
        "Hãy trả lời đầy đủ.",
      );
      result = grade(l, a);
      data.history.unshift({
        score: result.score,
        total: result.total,
        at: Date.now(),
        rev,
      });
      data.history = data.history.slice(0, 100);
      data.completed = true;
    } else {
      requireValid(
        input.action === "note" &&
          typeof input.note === "string" &&
          input.note.length <= 4000 &&
          typeof input.star === "boolean",
        400,
        "Ghi chú không hợp lệ.",
      );
      requireValid(
        (input.noteVersion ?? 0) === (data.noteVersion ?? 0),
        409,
        "Ghi chú đã thay đổi ở tab khác. Sao chép phần đang viết rồi tải lại.",
      );
      data.noteVersion = (data.noteVersion ?? 0) + 1;
      data.note = input.note;
      data.star = input.star;
    }
    // One dashboard activity per lesson per local day, with all attempts kept privately.
    db.exec("BEGIN IMMEDIATE");
    try {
      db.prepare("INSERT OR REPLACE INTO grammar_private VALUES(?,?,?)").run(
        u.id,
        l.id,
        JSON.stringify(data),
      );
      if (result) {
        const stamp = new Date(),
          iso = stamp.toISOString(),
          date = dayOf(stamp);
        const ref = "grammar-cms:" + l.id + ":" + date;
        const payload = {
          studentId: u.id,
          resourceId: l.id,
          kind: "grammar",
          status: "completed",
          date,
          completedAt: iso,
          correct: result.score,
          total: result.total,
          minutes: 0,
        };
        db.prepare(
          `INSERT INTO learning_records(student,entity,ref,payload,created,updated)
          VALUES(?,'progressLogs',?,?,?,?) ON CONFLICT(student,entity,ref)
          DO UPDATE SET payload=excluded.payload,updated=excluded.updated`,
        ).run(u.id, ref, JSON.stringify(payload), iso, iso);
      }
      db.exec("COMMIT");
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
    return { data, result };
  };
}
