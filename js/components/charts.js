import { esc, empty } from "../ui.js";
export function barChart(rows, label, max = null) {
  if (!rows.length) return empty("Chưa có dữ liệu biểu đồ", "Biểu đồ sẽ hiện khi có kết quả đầu tiên.");
  const ceiling = max || Math.max(1, ...rows.map((r) => r.value));
  return `<div class="chart" role="img" aria-label="${esc(label)}: ${esc(rows.map((r) => `${r.label}: ${r.value ?? "chưa có dữ liệu"}`).join(", "))}">${rows.map((r) => `<div class="chart-col"><span class="chart-value">${r.value ?? "—"}</span><div class="chart-bar" style="height:${r.value == null ? 0 : Math.max(2, (r.value / ceiling) * 120)}px"></div><small>${esc(r.label)}</small></div>`).join("")}</div>`;
}
export function skillBars(skills) {
  return `<div class="skill-bars">${skills.map((s) => `<div><div class="row between small"><span>${esc(s.label)}</span><strong>${s.score === null ? "Chưa đủ dữ liệu" : `${s.score}/10 · ${s.count} lượt`}</strong></div><div class="progress"><span style="width:${s.score === null ? 0 : s.score * 10}%;background:${s.score !== null && s.score < 5 ? "#ce6a52" : "#7864ed"}"></span></div></div>`).join("")}</div>`;
}
