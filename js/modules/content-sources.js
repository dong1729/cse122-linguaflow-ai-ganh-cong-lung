import {referenceShelf} from "../components/cambridge.js";
/** Trang "Nguồn học liệu" cho quản trị viên và giảng viên.
 * Nguồn = một kênh YouTube đã ghi nhận trong snapshot danh mục hoặc do nhóm thêm.
 * Bật/tắt ở đây quyết định video nào còn xuất hiện ở mục "Khám phá video". */
import {
  $,
  $$,
  esc,
  date,
  empty,
  heading,
  stat,
  field,
  textarea,
  select,
  icon,
  toast,
  busy,
  showModal,
  searchable,
  confirmAction,
} from "../ui.js";
import {
  sourceStatuses,
  sourceStatusName,
  itemStatusName,
  validateSourceDraft,
  importChannelFeed,
  nextSourceStatus,
  summarize,
} from "../domain/content-sources.js";
import { youtubeVideoId } from "../domain/video.js";
import { mountVideoPlayer } from "../components/video-player.js";
const tone = {
  active: "green",
  disabled: "red",
  pending: "amber",
  archived: "gray",
  hidden: "gray",
  verified: "green",
  declared: "amber",
  unverified: "gray",
};
const badge = (status, label) =>
  `<span class="badge ${tone[status] || "gray"}">${esc(label ?? sourceStatusName[status] ?? status)}</span>`;
const DEVELOPMENT = "Tính năng đang phát triển.";
/** Ảnh bìa chỉ hợp lệ khi bản ghi đang mang một liên kết YouTube thật. */
const thumbOf = (item) =>
  item.linkState === "unverified" ? "" : youtubeVideoId(item.url);
const linkLabel = (item) =>
  item.linkState === "verified"
    ? "URL đã xác minh"
    : item.linkState === "declared"
      ? "URL do nhóm nhập"
      : "Chưa có URL";

export function contentSources({ api, cleanup }) {
  const root = $("#content");
  let preview;
  let expanded = "";
  root.innerHTML =
    heading(
      "Nguồn học liệu",
      "Kiểm soát kênh video đang bật để quyết định video nào xuất hiện trong thư viện Học qua video.",
      '<button class="btn primary" id="import-channel">Nhập kênh YouTube</button> <button class="btn" id="add-source">Thêm thủ công</button>',
      "Quản lý nội dung",
    ) +
    referenceShelf(true)+
    `<div class="toolbar source-toolbar"><label class="sr-only" for="source-search">Tìm nguồn</label><input id="source-search" type="search" placeholder="Tìm kênh hoặc video…"><label class="sr-only" for="status-filter">Lọc trạng thái nguồn</label><select id="status-filter" aria-label="Lọc trạng thái nguồn"><option value="">Mọi trạng thái nguồn</option>${sourceStatuses.map((s) => `<option value="${s.id}">${s.name}</option>`).join("")}</select><label class="sr-only" for="link-filter">Lọc liên kết</label><select id="link-filter" aria-label="Lọc trạng thái liên kết"><option value="">Mọi liên kết video</option><option value="verified">Đã xác minh URL</option><option value="unverified">Chưa có URL</option><option value="hidden">Đang ẩn</option></select><label class="sr-only" for="origin-filter">Lọc loại nguồn</label><select id="origin-filter" aria-label="Lọc loại nguồn"><option value="">Mọi loại nguồn</option><option value="catalog">Từ snapshot danh mục</option><option value="manual">Nhóm tự thêm</option></select><button class="btn" id="source-clear">Xóa bộ lọc</button></div>
    <div id="sources-summary" class="grid four mb"></div>
    <div id="sources-list" class="source-list"></div>
    <p class="note" id="sources-foot"></p>`;

  const db = () => api.snapshot();
  const filters = () => ({
    term: searchable($("#source-search").value),
    status: $("#status-filter").value,
    link: $("#link-filter").value,
    origin: $("#origin-filter").value,
  });
  const itemsOf = (sourceId) =>
    db().contentSourceItems.filter((item) => item.sourceId === sourceId);

  function visibleSources(state) {
    const rank = { pending: 0, active: 1, disabled: 2, archived: 3 };
    return db()
      .contentSources.filter((source) => {
        if (state.status && source.status !== state.status) return false;
        if (state.origin && source.origin !== state.origin) return false;
        if (!state.term) return true;
        return searchable(
          `${source.name} ${source.note || ""} ${itemsOf(source.id).map((i) => i.title).join(" ")}`,
        ).includes(state.term);
      })
      .sort(
        (a, b) =>
          (rank[a.status] ?? 9) - (rank[b.status] ?? 9) ||
          a.name.localeCompare(b.name, "vi"),
      );
  }
  /** Bộ lọc liên kết/video chỉ áp cho danh sách video bên trong kênh. */
  function filterItems(items, state, named = "") {
    return items.filter((item) => {
      if (state.link === "verified" && item.linkState === "unverified")
        return false;
      if (state.link === "unverified" && item.linkState !== "unverified")
        return false;
      if (state.link === "hidden" && item.status === "active") return false;
      if (!searchable(`${named} ${item.title}`).includes(state.term)) return false;
      return true;
    });
  }

  function render() {
    const state = filters();
    const sources = visibleSources(state);
    const summary = summarize(db().contentSources, db().contentSourceItems);
    $("#sources-summary").innerHTML =
      stat("Kênh nguồn", summary.total, `${summary.on} đang bật`, "video") +
      stat("Video trong danh mục", summary.videos, `${summary.hidden} đang ẩn`, "layers") +
      stat("URL đã xác minh", summary.verified, "nhóm này mới có ảnh bìa", "checks") +
      stat("Chờ duyệt", summary.pending, "nguồn do nhóm thêm", "clock");
    $("#sources-list").innerHTML = sources.length
      ? sources.map((source) => card(source, state)).join("")
      : db().contentSources.length
        ? empty(
            "Không có nguồn phù hợp bộ lọc",
            "Xóa bộ lọc để xem lại toàn bộ danh sách kênh.",
          )
        : empty(
            "Chưa tải được snapshot danh mục",
            "Khôi phục dữ liệu mẫu hoặc kiểm tra tệp danh mục video.",
          );
    const catalog = db().videoRecommendations;
    $("#sources-foot").textContent = catalog?.snapshotDate
      ? `Dữ liệu demo: tên kênh, mã kênh, tiêu đề và thời lượng lấy từ snapshot ${date(catalog.snapshotDate)} — ${summary.verified}/${summary.videos} video có URL đã xác minh. Nguyên mẫu không tự suy ra ID YouTube; liên kết do nhóm nhập được đánh dấu riêng.`
      : "Chưa có snapshot danh mục nên chỉ liệt kê nguồn do nhóm thêm.";
    bind();
  }

  function card(source, state) {
    const all = itemsOf(source.id);
    // Tìm theo tên kênh thì vẫn thấy đủ video của kênh đó.
    const shown = filterItems(all, state, `${source.name} ${source.note || ""}`);
    const hidden = all.filter((i) => i.status !== "active").length;
    const isCatalog = source.origin === "catalog";
    const isOpen = expanded === source.key;
    const link = source.channelUrl
      ? `<a class="source-link" href="${esc(source.channelUrl)}" target="_blank" rel="noopener">${isCatalog ? "Kênh YouTube đã ghi nhận" : "Liên kết kênh đã nhập"}${icon("arrow-right")}</a>`
      : '<span class="muted">Chưa có liên kết kênh</span>';
    const actions = `<div class="source-actions">
        <button class="btn sm ${source.status === "active" ? "" : "primary"}" data-source-toggle="${source.id}">${source.status === "active" ? "Tắt nguồn" : "Bật nguồn"}</button>
        <button class="btn sm" data-source-edit="${source.id}">Sửa thông tin</button>
        <button class="btn sm" data-source-expand="${source.id}" aria-expanded="${isOpen}">${isOpen ? "Ẩn danh sách video" : `Xem ${shown.length} video`}</button>
        <button class="btn sm" data-source-sync="${source.id}">Đồng bộ video từ kênh</button>
        ${
          isCatalog
            ? `<button class="btn sm" data-source-archive="${source.id}">${source.status === "archived" ? "Bỏ lưu trữ" : "Lưu trữ"}</button><button class="btn sm danger" disabled title="Kênh từ snapshot sẽ được nạp lại khi mở trang nên không xóa hẳn; hãy tắt hoặc lưu trữ.">Xóa</button>`
            : `<button class="btn sm danger" data-source-delete="${source.id}">Xóa</button>`
        }
      </div>`;
    const body = isOpen
      ? shown.length
        ? `<div class="source-video-list">${shown.map(videoRow).join("")}</div>`
        : '<p class="source-empty">Không còn video nào khớp bộ lọc trong kênh này.</p>'
      : "";
    return `<article class="card source-card${isOpen ? " open" : ""}" data-source="${esc(source.key)}">
      <div class="source-head"><span class="source-avatar" aria-hidden="true">${esc(source.name.slice(0, 1))}</span><div class="source-id"><h2>${esc(source.name)}</h2><p class="source-meta">${link}${source.isDemo ? badge("pending", "Dữ liệu demo") : ""}${isCatalog ? "" : badge("archived", "Nhóm tự thêm")}</p></div><p class="source-status">${badge(source.status)}</p></div>
      ${source.note ? `<p class="source-note">${esc(source.note)}</p>` : ""}
      <p class="source-tally">${all.length} video · ${all.filter((i) => i.linkState !== "unverified").length} có URL · ${hidden} đang ẩn · cập nhật ${date(source.updatedAt)}</p>
      ${body}${actions}
    </article>`;
  }

  function videoRow(item) {
    const thumb = thumbOf(item);
    const isActive = item.status === "active";
    return `<article class="source-video" data-item="${esc(item.key)}">
      <div class="source-video-art">${
        thumb
          ? `<span class="source-video-fallback" aria-hidden="true">${icon("video")}</span><img src="https://i.ytimg.com/vi/${thumb}/hqdefault.jpg" alt="Ảnh bìa: ${esc(item.title)}" loading="lazy" width="480" height="270" onerror="this.hidden=true">`
          : `<span class="source-video-placeholder">${icon("video")}<small>Chưa có URL đã xác minh</small></span>`
      }${item.duration ? `<span class="source-video-duration">${esc(item.duration)}</span>` : ""}</div>
      <div class="source-video-body"><h3>${esc(item.title)}</h3><p class="source-video-meta">${badge(item.linkState, linkLabel(item))}${badge(isActive ? "active" : "hidden", itemStatusName[item.status] || item.status)}${item.url ? ` <a class="source-link inline" href="${esc(item.url)}" target="_blank" rel="noopener">Mở YouTube${icon("arrow-right")}</a>` : ""}</p></div>
      <div class="source-video-actions">
        <button class="btn sm ${isActive ? "" : "primary"}" data-item-toggle="${esc(item.key)}">${isActive ? "Ẩn khỏi thư viện" : "Hiện lại"}</button>
        <button class="btn sm" data-item-url="${esc(item.key)}">${item.url ? "Sửa URL" : "Nhập URL"}</button>
        <button class="btn sm" data-item-preview="${esc(item.key)}" ${thumb ? "" : 'disabled title="Chỉ xem trước được video đã có liên kết YouTube hợp lệ"'}>Xem trước</button>
        <button class="btn sm" data-development>Tạo phụ đề</button>
      </div>
    </article>`;
  }

  async function syncChannel(channel, sourceId) {
    if (api.syncChannel) {
      const {name,count} = await api.syncChannel(channel,sourceId);
      render();
      toast(`Đã đọc ${count} video gần đây từ ${name}.`);
      return;
    }
    const response = await fetch("/api/youtube/channel?" + new URLSearchParams({ channel }));
    if (!response.headers.get("content-type")?.includes("application/json"))
      throw Error("Trang này cần máy chủ LinguaFlow để nhập kênh. Bạn có thể thêm nguồn thủ công.");
    const feed = await response.json();
    if (!response.ok) throw Error(feed.error || "Không tải được kênh.");
    await api.transaction((state, put) => importChannelFeed(state, put, feed, sourceId));
    render();
    toast(`Đã đọc ${feed.videos.length} video gần đây từ ${feed.name}.`);
  }

  function editSource(row = {}) {
    const origin = row.id
      ? row.origin === "catalog"
        ? "Snapshot danh mục (mã kênh đã ghi nhận)"
        : "Nhóm tự thêm"
      : "Nhóm tự thêm";
    showModal(
      row.id ? "Sửa thông tin nguồn" : "Thêm nguồn học liệu",
      field("name", "Tên kênh / nguồn", row.name || "", "text", 'required maxlength="80"') +
        field("channelUrl", "Liên kết kênh YouTube", row.channelUrl || "", "url", 'required maxlength="300" placeholder="https://www.youtube.com/channel/… hoặc /@handle" inputmode="url"') +
        `<div class="grid two">${select("status", "Trạng thái", sourceStatuses, row.status || "pending")}<label>Loại nguồn<input value="${esc(origin)}" readonly></label></div>` +
        textarea("note", "Ghi chú kiểm duyệt", row.note || "", 'maxlength="300"') +
        '<p class="note">Nguồn được lưu trong kho học liệu. Dùng nút Đồng bộ video từ kênh để đọc danh sách video gần đây.</p>',
      async (data) => {
        const draft = validateSourceDraft(data, db(), row.id ? row : undefined);
        if (row.id) draft.id = row.id;
        await api.save("contentSources", draft);
        toast(row.id ? "Đã cập nhật nguồn." : `Đã thêm nguồn · ${sourceStatusName[draft.status] || draft.status}.`);
        render();
      },
      row.id ? "Lưu thay đổi" : "Thêm nguồn",
    );
  }

  function editItemUrl(item) {
    showModal(
      "Cập nhật liên kết video",
      `<p class="small muted">${esc(item.title)}</p>` +
        field("url", "Liên kết YouTube của video", item.url || "", "url", 'required maxlength="1000" placeholder="https://www.youtube.com/watch?v=…" inputmode="url"') +
        '<p class="note">Chỉ nhập liên kết bạn đã mở và kiểm tra. Nguyên mẫu không tự dò ID video.</p>',
      async (data) => {
        const id = youtubeVideoId(data.url);
        if (!id) throw Error("Hãy dán liên kết YouTube HTTPS hợp lệ.");
        if (
          db().contentSourceItems.some(
            (row) => row.youtubeId === id && row.key !== item.key,
          )
        )
          throw Error("Video này đã có trong danh mục nguồn.");
        await api.save("contentSourceItems", {
          id: item.id,
          url: `https://www.youtube.com/watch?v=${id}`,
          youtubeId: id,
          linkState: "declared",
        });
        toast("Đã lưu liên kết do nhóm nhập.");
        render();
      },
      "Lưu liên kết",
    );
  }

  function previewItem(item) {
    const id = thumbOf(item);
    if (!id) {
      toast("Chưa có liên kết hợp lệ để xem trước.");
      return;
    }
    const source = db().contentSources.find((row) => row.id === item.sourceId);
    showModal(
      "Xem trước video nguồn",
      `<h3 class="source-preview-title">${esc(item.title)}</h3><p class="source-video-meta">${badge(item.linkState, linkLabel(item))}${badge(item.status, itemStatusName[item.status] || item.status)}<a class="source-link inline" href="${esc(item.url)}" target="_blank" rel="noopener">Mở YouTube${icon("arrow-right")}</a></p><p class="small muted">Thời lượng khai báo: ${esc(item.duration || "chưa rõ")} · Kênh: ${esc(source?.name || "chưa rõ")}</p><div id="source-preview-player" class="source-preview-player"></div><p class="note" id="source-preview-note" role="status">Khung nhúng cần kết nối mạng. Nếu video không cho nhúng, hãy ghi chú ở kênh nguồn rồi tắt nguồn này.</p>`,
      async () => render(),
      "Đóng",
    );
    preview?.dispose();
    preview = mountVideoPlayer($("#source-preview-player"), {
      title: item.title,
      sourceUrl: item.url,
      duration_sec: 0,
      segments: [],
    });
    $("#modal").addEventListener("close", () => preview?.dispose(), { once: true });
  }

  function changeStatus(source, status) {
    confirmAction(
      status === "active" ? "Bật nguồn này?" : "Ngừng dùng nguồn này?",
      status === "active"
        ? `${source.name}: video của kênh sẽ hiện lại trong mục Khám phá video.`
        : `${source.name}: toàn bộ video của kênh ẩn khỏi Học qua video; thông tin nguồn vẫn được giữ.`,
      async () => {
        try {
          await api.save("contentSources", nextSourceStatus(source, status));
          toast("Đã cập nhật trạng thái nguồn.");
          render();
        } catch (error) {
          toast(error.message);
        }
      },
    );
  }

  function bind() {
    $$("[data-source-toggle]", root).forEach((b) => {
      const source = db().contentSources.find(
        (row) => row.id === Number(b.dataset.sourceToggle),
      );
      b.onclick = () =>
        changeStatus(source, source.status === "active" ? "disabled" : "active");
    });
    $$("[data-source-archive]", root).forEach((b) => {
      const source = db().contentSources.find(
        (row) => row.id === Number(b.dataset.sourceArchive),
      );
      b.onclick = () =>
        confirmAction(
          source.status === "archived" ? "Bỏ lưu trữ nguồn?" : "Lưu trữ nguồn?",
          "Trạng thái lưu trữ giữ thông tin kênh nhưng ẩn toàn bộ video khỏi thư viện.",
          async () => {
            await api.save("contentSources", {
              id: source.id,
              key: source.key,
              status: source.status === "archived" ? "disabled" : "archived",
            });
            toast("Đã cập nhật trạng thái nguồn.");
            render();
          },
        );
    });
    $$("[data-source-sync]", root).forEach(button => {
      const source = db().contentSources.find(row => row.id === Number(button.dataset.sourceSync));
      button.onclick = () => busy(button, () => syncChannel(source.channelUrl, source.id));
    });
    $$("[data-source-edit]", root).forEach((b) => {
      const source = db().contentSources.find(
        (row) => row.id === Number(b.dataset.sourceEdit),
      );
      b.onclick = () => editSource(source);
    });
    $$("[data-source-delete]", root).forEach((b) => {
      const source = db().contentSources.find(
        (row) => row.id === Number(b.dataset.sourceDelete),
      );
      b.onclick = () =>
        confirmAction(
          "Xóa nguồn này?",
          `Xóa "${source.name}" khỏi danh sách nguồn. Video đã nhập lại từ snapshot danh mục sẽ xuất hiện trở lại khi tải trang.`,
          async () => {
            try {
              await api.remove("contentSources", source.id);
              toast("Đã xóa nguồn.");
              render();
            } catch (error) {
              toast(error.message);
            }
          },
        );
    });
    $$("[data-source-expand]", root).forEach((b) => {
      const source = db().contentSources.find(
        (row) => row.id === Number(b.dataset.sourceExpand),
      );
      b.onclick = () => {
        expanded = expanded === source.key ? "" : source.key;
        render();
        $(`[data-source-expand="${source.id}"]`, root)?.focus();
      };
    });
    $$("[data-item-toggle]", root).forEach((b) => {
      const item = db().contentSourceItems.find(
        (row) => row.key === b.dataset.itemToggle,
      );
      b.onclick = () =>
        busy(b, async () => {
          const status = item.status === "active" ? "hidden" : "active";
          await api.save("contentSourceItems", { id: item.id, status });
          toast(
            status === "hidden"
              ? "Đã ẩn video khỏi thư viện Học qua video."
              : "Đã cho video xuất hiện lại.",
          );
          render();
          $$("[data-item-toggle]", root).find((el) => el.dataset.itemToggle === item.key)?.focus();
        });
    });
    $$("[data-item-url]", root).forEach((b) => {
      const item = db().contentSourceItems.find(
        (row) => row.key === b.dataset.itemUrl,
      );
      b.onclick = () => editItemUrl(item);
    });
    $$("[data-item-preview]", root).forEach((b) => {
      const item = db().contentSourceItems.find(
        (row) => row.key === b.dataset.itemPreview,
      );
      b.onclick = () => previewItem(item);
    });
    $$("[data-development]", root).forEach(
      (b) => (b.onclick = () => toast(DEVELOPMENT)),
    );
  }

  $("#import-channel").onclick = () => showModal("Nhập kênh YouTube",
    field("channel", "Liên kết, @handle hoặc ID kênh", "", "text", 'required maxlength="300"') +
    '<p class="note">Đọc các video gần đây từ YouTube. Kênh mới sẽ chờ duyệt trước khi sinh viên thấy.</p>',
    data => syncChannel(data.channel), "Nhập video");
  $("#add-source").onclick = () => editSource();
  $("#source-clear").onclick = () => {
    $("#source-search").value = "";
    ["#status-filter", "#link-filter", "#origin-filter"].forEach(
      (id) => ($(id).value = ""),
    );
    render();
  };
  $("#source-search").oninput = render;
  ["#status-filter", "#link-filter", "#origin-filter"].forEach(
    (id) => ($(id).onchange = render),
  );
  render();
  cleanup(() => preview?.dispose());
}
