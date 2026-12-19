import { icon, progress } from "../ui.js";
import { studentOverview, learnerMetrics } from "../domain/analytics.js";

/** XP là chỉ số phản hồi học tập trong bản mô phỏng, không phải điểm chính thức.
 * Công thức nằm ở learnerMetrics() để Tổng quan và khu tự học hiển thị cùng một số. */
export function computeGamification(db, user) {
  if (!user || user.role !== "student") return null;
  const s = studentOverview(db, user.id),
    m = learnerMetrics(db, user.id),
    xp = m.xp,
    size = 250;
  return {
    goal:globalThis.LFSession?.minutes(user.id)||20,
    daily:globalThis.LFSession?.todayXp?.(user.id)||0,
    streak: m.streak,
    xp,
    level: Math.floor(xp / size) + 1,
    into: xp % size,
    size,
    today: s.logs
      .filter((l) => l.date === m.today)
      .reduce((sum, l) => sum + (l.minutes || 0), 0),
  };
}

export const gamifyChips = (g) =>
  g
    ? `<div class="gamify" aria-label="Thành tích ước tính"><span class="g-chip g-streak" title="Chuỗi ngày học liên tiếp">${icon("flame")}<b>${g.streak}</b><small>ngày</small></span><span class="g-chip g-xp" title="XP ước tính từ thẻ đã nhớ, quiz đã nộp, chuỗi ngày và lượt luyện khu tự học">${icon("star")}<b>${g.xp}</b><small>XP</small></span><span class="g-level">Lv.${g.level}</span></div>`
    : "";

export const accountXp = g=>`<div class="account-xp">
  <span class="row between"><span>Mục tiêu hôm nay</span><b>${g.daily}/${2*g.goal} XP</b></span>
  ${progress(Math.min(100,Math.round(g.daily*50/g.goal)),"Mục tiêu hôm nay")}</div>`;

let live = null;
export function initGamify(api, user) {
  live = user?.role === "student" ? { api, user } : null;
}

// Cập nhật chip XP/streak và thẻ tài khoản sau khi một lượt luyện được lưu.
export function refreshGamify() {
  if (!live) return;
  const g = computeGamification(live.api.snapshot(), live.user);
  if (!g) return;
  const chips = document.querySelector(".gamify");
  if (chips) chips.outerHTML = gamifyChips(g);
  const xp = document.querySelector(".account-xp");
  if (xp) xp.outerHTML = accountXp(g);
}
