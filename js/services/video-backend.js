import { publicTrial } from "./shared-backend.js";

const endpoint = "/api/video/sync";

/** Gộp dữ liệu cục bộ với máy chủ, không xóa dữ liệu cũ khi mới nâng cấp. */
export async function syncVideoBackend(api, user) {
  if (publicTrial) return false;
  const local = api.snapshot();
  const payload = {
    userId: user.id,
    library: local.personalVideoLibrary.filter((row) => row.studentId === user.id),
    progress: local.videoProgress.filter((row) => row.studentId === user.id),
  };
  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Không đồng bộ được dữ liệu video.");

  await api.transaction((db, put) => {
    // Phản hồi có thể đến sau lúc người học gõ tiếp. Bỏ qua bản cũ hoặc
    // giống hệt để không đổi ngày cập nhật và thứ tự “Học tiếp”.
    function importRows(table, rows, key) {
      for (const row of rows || []) {
        if (row.studentId !== user.id) continue;
        const current = db[table].find(v => v.studentId === user.id && v[key] === row[key]);
        if (current && String(current.updatedAt || "") >= String(row.updatedAt || "")) continue;
        // ID nội bộ ở thiết bị khác có thể thuộc một học viên khác.
        put(table, { ...row, id: current?.id });
      }
    }
    importRows("personalVideoLibrary", result.library, "youtubeId");
    importRows("videoProgress", result.progress, "lessonId");
  });
  return true;
}
