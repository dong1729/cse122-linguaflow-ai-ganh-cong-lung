/** Nguồn học liệu video.
 * Danh mục kênh/tiêu đề/thời lượng/URL chỉ đến từ videoRecommendations
 * (assets/data/studee-video-recommendations.json). Module này thêm lớp "trạng thái
 * do nhóm quản lý" (bật/tắt, ghi chú) chứ không tạo mới tên kênh hay ID video.
 * Vì vậy không bao giờ suy ra một liên kết YouTube mà danh mục chưa ghi nhận. */
import { youtubeVideoId } from "./video.js";

export const sourceStatuses = [
  { id: "active", name: "Đang bật" },
  { id: "disabled", name: "Đã tắt" },
  { id: "pending", name: "Chờ duyệt" },
  { id: "archived", name: "Lưu trữ" },
];
export const itemStatuses = [
  { id: "active", name: "Được chọn" },
  { id: "hidden", name: "Đã ẩn" },
];
export const linkStates = [
  { id: "verified", name: "URL đã xác minh" },
  { id: "unverified", name: "Chưa có URL" },
];
const statusNames = (list) =>
  Object.fromEntries(list.map((row) => [row.id, row.name]));
export const sourceStatusName = statusNames(sourceStatuses);
export const itemStatusName = statusNames(itemStatuses);
export const linkStateName = statusNames(linkStates);
// Mã kênh là ký tự an toàn; vẫn escape vì nó đi vào HTML và vào khóa tra cứu.
const slug = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\p{L}\p{N}-]/gu, "")
    .slice(0, 80);

/** Khóa bền vững của một kênh trong danh mục. */
export function sourceKeyOf(channel) {
  return `youtube:${channel.youtubeChannelId}`;
}
/** Khóa bền vững của một video: ưu tiên ID video, nếu chưa có URL thì dùng tiêu đề. */
export function itemKeyOf(sourceKey, video) {
  const id = youtubeVideoId(video?.[2] || "");
  return `${sourceKey}#${id || slug(video?.[1]) || "video"}`;
}
/** Chỉ chấp nhận liên kết kênh YouTube HTTPS ở hai dạng /channel/… và /@handle. */
export function youtubeChannelUrl(value) {
  let url;
  try {
    url = new URL(String(value || "").trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port)
    return null;
  if (!["youtube.com", "www.youtube.com", "m.youtube.com"].includes(url.hostname))
    return null;
  const handle = url.pathname.match(/^\/@[\p{L}\p{N}._-]{2,50}$/u);
  const channel = url.pathname.match(/^\/channel\/[\p{L}\p{N}_-]{20,40}$/u);
  return handle || channel ? url.origin + url.pathname : null;
}
/**
 * Bổ sung kênh/video chưa có trong kho mà không sửa bản ghi đã tồn tại, nhờ vậy
 * trạng thái nhóm đã bật/tắt vẫn giữ nguyên khi danh mục được cập nhật sau này.
 * Hàm chạy nhiều lần cho cùng một kết quả (idempotent).
 */
export function seedContentSources(db) {
  db.contentSources ||= [];
  db.contentSourceItems ||= [];
  const channels = db.videoRecommendations?.channels;
  if (!Array.isArray(channels)) return db;
  const knownSources = new Set(db.contentSources.map((row) => row.key));
  const knownItems = new Set(db.contentSourceItems.map((row) => row.key));
  const stamp = db.videoRecommendations.snapshotDate
    ? new Date(`${db.videoRecommendations.snapshotDate}T00:00:00Z`).toISOString()
    : new Date().toISOString();
  let sourceId = Math.max(0, ...db.contentSources.map((row) => row.id));
  let itemId = Math.max(0, ...db.contentSourceItems.map((row) => row.id));
  for (const channel of channels) {
    const key = sourceKeyOf(channel);
    if (channel.youtubeChannelId && !knownSources.has(key)) {
      knownSources.add(key);
      db.contentSources.push({
        id: ++sourceId,
        key,
        origin: "catalog",
        name: channel.name,
        youtubeChannelId: channel.youtubeChannelId,
        channelUrl: `https://www.youtube.com/channel/${channel.youtubeChannelId}`,
        status: "active",
        note: "Kênh lấy từ snapshot danh mục; chưa tự kiểm tra quyền nhúng.",
        isDemo: true,
        verifiedAt: stamp,
        createdAt: stamp,
        updatedAt: stamp,
      });
    }
    const owner = db.contentSources.find((row) => row.key === key);
    if (!owner) continue;
    for (const video of channel.videos || []) {
      const key2 = itemKeyOf(key, video);
      if (knownItems.has(key2)) continue;
      knownItems.add(key2);
      const url = video[2] || "";
      const youtubeId = youtubeVideoId(url);
      db.contentSourceItems.push({
        id: ++itemId,
        key: key2,
        sourceId: owner.id,
        sourceKey: key,
        title: video[1],
        duration: video[0] || "",
        url: youtubeId ? `https://www.youtube.com/watch?v=${youtubeId}` : "",
        youtubeId: youtubeId || "",
        linkState: youtubeId ? "verified" : "unverified",
        status: "active",
        isDemo: true,
        createdAt: stamp,
        updatedAt: stamp,
      });
    }
  }
  return db;
}
/** Danh mục sau khi áp trạng thái quản lý: kênh không bật và video đã ẩn bị loại. */
export function applySourcePolicy(catalog, db) {
  if (!db.contentSources?.length) return catalog;
  const originals = new Map((catalog?.channels || []).map(c => [c.youtubeChannelId, c]));
  const channels = [];
  for (const source of db.contentSources) {
    if (source.status !== "active") continue;
    const original = originals.get(source.youtubeChannelId);
    const videos = db.contentSourceItems.filter(item => item.sourceId === source.id && item.status === "active")
      .map(item => item.url ? [item.duration, item.title, item.url] : [item.duration, item.title]);
    if (!videos.length) continue;
    const sameVideos = original?.videos.length === videos.length && videos.every((v, i) =>
      v[0] === original.videos[i][0] && v[1] === original.videos[i][1] && (v[2] || "") === (original.videos[i][2] || ""));
    channels.push(sameVideos && original.name === source.name && !source.avatar ? original :
      { ...original, name: source.name, avatar: source.avatar, youtubeChannelId: source.youtubeChannelId, videos });
  }
  if (catalog?.channels.length === channels.length && channels.every((c, i) => c === catalog.channels[i])) return catalog;
  return { recommendations: [], ...catalog, channels };
}

// Run inside one Mock API transaction, after the remote feed has been read.
export function importChannelFeed(db, put, feed, sourceId) {
  const key = `youtube:${feed.id}`;
  const existing = db.contentSources.find(row => row.youtubeChannelId === feed.id);
  const target = sourceId ? db.contentSources.find(row => row.id === sourceId) : existing;
  if (sourceId && !target) throw Error("Nguồn đã được xóa. Hãy tải lại danh sách.");
  if ((target?.youtubeChannelId && target.youtubeChannelId !== feed.id) || (existing && target?.id !== existing.id))
    throw Error("Mã kênh khác với nguồn đang chọn hoặc kênh đã có nguồn khác.");
  const source = put("contentSources", {
    ...(target || { key, origin: "manual", name: feed.name, status: "pending", isDemo: false }),
    channelUrl: `https://www.youtube.com/channel/${feed.id}`, youtubeChannelId: feed.id,
    avatar: feed.avatar || target?.avatar || "",
  });
  for (const video of feed.videos) {
    const saved = db.contentSourceItems.find(row => row.sourceId === source.id &&
      (row.youtubeId === video.id || row.key === source.key + "#" + video.id));
    if (saved) continue;
    // A snapshot can have a title before its YouTube ID becomes known.
    const pending = db.contentSourceItems.filter(row => row.sourceId === source.id &&
      !row.youtubeId && row.title === video.title);
    const match = pending.length === 1 ? pending[0] : null;
    put("contentSourceItems", { sourceId: source.id, sourceKey: source.key, key: match?.key || source.key + "#" + video.id,
      title: video.title, duration: match?.duration || "", youtubeId: video.id, url: `https://www.youtube.com/watch?v=${video.id}`,
      status: match?.status || "active", linkState: "verified", isDemo: false });
  }
  return source.id;
}
/** Đổi trạng thái kênh kèm ràng buộc nghiệp vụ, trả về bản ghi cần lưu. */
export function nextSourceStatus(row, status) {
  if (!sourceStatusName[status]) throw Error("Trạng thái nguồn không hợp lệ.");
  if (row.origin === "catalog" && status === "archived")
    throw Error(
      "Kênh từ snapshot danh mục chỉ tắt được, không lưu trữ vì sẽ được nạp lại.",
    );
  return { id: row.id, key: row.key, status };
}
/** Chuẩn hoá và kiểm tra biểu mẫu thêm/sửa nguồn; mọi lỗi trả về tiếng Việt.
 * Chỉ suy ra mã kênh khi liên kết có dạng /channel/<id>. Với /@handle, frontend
 * không đổi được handle sang mã kênh, nên khóa lấy theo tên và chống trùng bằng tên/URL. */
export function validateSourceDraft(data, db, current) {
  const name = String(data.name || "").trim();
  if (name.length < 2 || name.length > 80)
    throw Error("Tên nguồn cần 2–80 ký tự.");
  const rawUrl = String(data.channelUrl || "").trim();
  const channelUrl = youtubeChannelUrl(rawUrl);
  if (rawUrl && !channelUrl)
    throw Error(
      "Liên kết kênh phải là HTTPS dạng youtube.com/channel/… hoặc youtube.com/@handle.",
    );
  if (!current && !channelUrl)
    throw Error("Nguồn mới cần liên kết kênh YouTube để đối chiếu sau này.");
  const channelId =
    channelUrl?.match(/\/channel\/([\p{L}\p{N}_-]{20,40})$/u)?.[1] || null;
  const key = channelId ? `youtube:${channelId}` : current?.key || `manual:${slug(name)}`;
  const clash = (db.contentSources || []).some(
    (row) =>
      row.id !== current?.id &&
      (row.key === key ||
        row.name.toLowerCase() === name.toLowerCase() ||
        (channelUrl && row.channelUrl === channelUrl)),
  );
  if (clash)
    throw Error(
      "Nguồn này đã có trong danh sách. Hãy sửa bản ghi đang tồn tại thay vì thêm trùng.",
    );
  return {
    ...(current || {}),
    key,
    origin: current?.origin || "manual",
    name,
    channelUrl: channelUrl || current?.channelUrl || "",
    youtubeChannelId: channelId || current?.youtubeChannelId || null,
    note: String(data.note || "").trim().slice(0, 300),
    status: sourceStatusName[data.status] ? data.status : "pending",
    isDemo: Boolean(current?.isDemo),
  };
}
/** Số liệu cho khối thống kê đầu trang. */
export function summarize(sources, items) {
  const verified = items.filter((row) => row.linkState === "verified").length;
  return {
    total: sources.length,
    on: sources.filter((row) => row.status === "active").length,
    pending: sources.filter((row) => row.status === "pending").length,
    videos: items.filter((row) =>
      sources.some((source) => source.id === row.sourceId),
    ).length,
    verified,
    hidden: items.filter((row) => row.status !== "active").length,
  };
}
