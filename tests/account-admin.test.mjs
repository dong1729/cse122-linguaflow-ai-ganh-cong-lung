import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { sharedStore } from "../backend/shared.js";
import { auditLabel } from "../js/domain/audit-labels.js";

const pw = () => randomBytes(12).toString("hex");
async function withStore(run) {
  const dir = await mkdtemp(join(tmpdir(), "lf-admin-"));
  const stores = [];
  try { await run(dir, (d = dir) => { const s = sharedStore(d); stores.push(s); return s; }); }
  finally { stores.forEach((s) => s.close()); await rm(dir, { recursive: true, force: true }); }
}

test("admin tạo giảng viên, khóa tài khoản làm mất phiên và chặn đăng nhập", () => withStore(async (_dir, open) => {
  const store = open();
  const admin = await store.create({ name: "Admin One", email: "admin@example.test", password: pw() }, "admin");
  const teacherPw = pw();
  const teacher = await store.saveAccount(admin, { name: "Teacher One", email: "t1@example.test", password: teacherPw, role: "teacher", level: "C1" });
  assert.equal(teacher.role, "teacher");
  const token = store.start(teacher.id);
  assert.equal(store.user(token).id, teacher.id);

  await store.saveAccount(admin, { id: teacher.id, status: "disabled" });
  assert.equal(store.user(token), null, "phiên cũ bị hủy");
  await assert.rejects(store.authenticate({ email: "t1@example.test", password: teacherPw }), { status: 403 });

  await store.saveAccount(admin, { id: teacher.id, status: "active" });
  assert.equal((await store.authenticate({ email: "t1@example.test", password: teacherPw })).status, "active");
  const actions = store.auditLog().map((e) => e.action);
  assert.deepEqual(actions, ["account.update", "account.update", "account.create"]);
  assert.deepEqual(store.auditLog()[1].detail.status, { from: "active", to: "disabled" });
}));

test("không tự khóa, giữ ít nhất một admin, không đổi vai trò khi có lịch sử, email duy nhất", () => withStore(async (_dir, open) => {
  const store = open();
  const admin = await store.create({ name: "Admin One", email: "admin@example.test", password: pw() }, "admin");
  await assert.rejects(store.saveAccount(admin, { id: admin.id, role: "teacher" }), { status: 409 });
  await assert.rejects(store.saveAccount(admin, { id: admin.id, status: "disabled" }), { status: 409 });

  const second = await store.saveAccount(admin, { name: "Admin Two", email: "admin2@example.test", password: pw(), role: "admin" });
  await store.saveAccount(second, { id: admin.id, status: "disabled" });
  await assert.rejects(store.saveAccount(admin, { id: second.id, status: "disabled" }), { status: 409 }); // chỉ còn 1 admin hoạt động → không được khóa

  const teacher = await store.saveAccount(second, { name: "Teacher", email: "t@example.test", password: pw(), role: "teacher" });
  const student = await store.saveAccount(second, { name: "Student", email: "s@example.test", password: pw() });
  store.courses.write(teacher, [{ entity: "assignments", values: { title: "A1", type: "writing", studentIds: [student.id], dueAt: new Date(Date.now() + 86400000).toISOString() } }]);
  await assert.rejects(store.saveAccount(second, { id: student.id, role: "teacher" }), { status: 409 });
  await assert.rejects(store.saveAccount(second, { id: student.id, email: "t@example.test" }), { status: 409 });
  await assert.rejects(store.saveAccount(second, { id: student.id, role: "owner" }), { status: 400 });
  await assert.rejects(store.saveAccount(second, { name: "Bad", email: "bad@example.test", password: "short" }), { status: 400 });

  // Sinh viên bị khóa không nhận bài giao mới.
  await store.saveAccount(second, { id: student.id, status: "disabled" });
  assert.throws(() => store.courses.write(teacher, [{ entity: "assignments", values: { title: "A2", type: "writing", studentIds: [student.id], dueAt: new Date(Date.now() + 86400000).toISOString() } }]), { status: 403 });
  assert.equal(store.courses.snapshot(teacher).users.some((u) => u.id === student.id), false);
  assert.equal(store.courses.snapshot(second).users.find((u) => u.id === student.id).status, "disabled");
}));

test("migration: CSDL cũ không có cột status vẫn mở được và giữ tài khoản", () => withStore(async (dir, open) => {
  const old = new DatabaseSync(join(dir, "shared.sqlite"));
  old.exec(`CREATE TABLE accounts(id INTEGER PRIMARY KEY, email TEXT UNIQUE, name TEXT, role TEXT, level TEXT, salt TEXT, password_hash TEXT);
    CREATE TABLE sessions(token_hash TEXT PRIMARY KEY, user_id INTEGER, expires INTEGER);
    INSERT INTO accounts VALUES(100001,'old@example.test','Old User','student','B1','x','00');`);
  old.close();
  const store = open();
  assert.deepEqual(store.accounts().map((a) => [a.email, a.status]), [["old@example.test", "active"]]);
  const created = await store.create({ name: "New User", email: "new@example.test", password: pw() });
  assert.equal(created.id, 100002);
  store.close();
  assert.equal(open().accounts().length, 2, "mở lại lần hai không chạy migration lặp");
}));

test("lịch sử một tài khoản không bị nhật ký chung đẩy mất và có tên thao tác", () => withStore(async (_dir, open) => {
  const store = open();
  const admin = await store.create({ name: "Admin One", email: "admin@example.test", password: pw() }, "admin");
  const first = await store.saveAccount(admin, { name: "Student One", email: "s1@example.test", password: pw() });
  const other = await store.saveAccount(admin, { name: "Student Two", email: "s2@example.test", password: pw() });
  for (let i = 0; i < 6; i++) await store.saveAccount(admin, { id: other.id, name: "Student Two " + i });
  assert.equal(store.auditLog(5).some((e) => e.targetId === first.id), false);
  assert.deepEqual(store.auditLog(5, first.id).map((e) => e.action), ["account.create"]);
  assert.deepEqual(store.auditLog(5, admin.id), []);
  assert.equal(auditLabel("account.create"), "Tạo tài khoản");
  assert.equal(auditLabel("moi.chua-co"), "moi.chua-co");
}));
