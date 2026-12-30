import { dayKey } from "../domain/week.js";
import {sources} from "../domain/youtube-sources.js";
import {sourceCover} from "../components/video-cover.js";
import { normalize } from "../domain/lesson-catalog.js";
import { attachShelves } from "../components/shelves.js";
import { mountStudio } from "./video-studio.js";
import { sharedBackend } from "../services/shared-backend.js";
import { skillBanner } from "../components/learning-art.js";
import { mountVideoPractice } from "./video-practice.js";
import {
  $,
  $$,
  esc,
  options,
  empty,
  toast,
  showModal,
  field,
  href,
  icon,
  progress as progressLine,
} from "../ui.js";
import {
  mountVideoPlayer,
} from "../components/video-player.js?v=20261204-word-cue";
import { transcriptView,bindTranscript } from "./transcript-view.js";
import { mountVideoWordCard } from "./video-word-card.js";
import {
  addWatchSample,
  gradeVideo,
  saveVideoProgress,
  youtubeVideoId,
} from "../domain/video.js";
import { formatVideoDuration } from "../domain/video-time.js";
import { applySourcePolicy } from "../domain/content-sources.js";
import { syncVideoBackend } from "../services/video-backend.js";
// A small verified map keeps thumbnails visible in older LocalStorage catalogs too.
const verifiedYoutubeVideos = {
  "Ghosting hurts so much! ⏲️ 6 Minute English": "https://www.youtube.com/watch?v=f2FlKi3GNvQ",
  "A win for Spain's far right? | Learning English from the News": "https://www.youtube.com/watch?v=Y8AsgoNhAv8",
  "Election victory for Spain's Conservatives | Learning English from the News": "https://www.youtube.com/watch?v=Y8AsgoNhAv8",
  "🫖🧋🥛How do you take your tea? | Improve your listening with Real Easy English": "https://www.youtube.com/watch?v=KLf25wR7bNQ",
  "Is Gen Z getting less intelligent? ⏲️ 6 Minute English": "https://www.youtube.com/watch?v=Q0Cgk4kKDfQ",
  "COP31 talks end with no agreement | Learning English from the News": "https://www.youtube.com/watch?v=ssEOLoy8hcw",
  "🌪️ How climate change affects tropical storms | Weather words": "https://www.youtube.com/watch?v=HluezYEss_E",
  "English Level Test: B1, B2, C1, C2 Level (12 Questions Only)": "https://www.youtube.com/watch?v=GE8qKjV2fpU",
  "The mystery behind one of the world’s deadliest diseases - Cella Wright": "https://www.youtube.com/watch?v=y5uNG-0_HpA",
  "5,000,000 - Q&A": "https://www.youtube.com/watch?v=nx4V9Uh_FW0",
};
export function videos({ api, user, cleanup, sharedLibrary }) {
  const root = $("#content");
  let practice;
  let wordCard, unbindTranscript, practiceSync;
  const syncPractice = () => syncVideoBackend(api, user).catch(() => {
    if (!disposed) $("#video-storage-status").textContent = "Đã lưu bài luyện trên máy này. Sẽ đồng bộ khi có kết nối.";
  });
  function schedulePracticeSync() {
    clearTimeout(practiceSync);
    practiceSync = setTimeout(syncPractice, 900);
  }
  async function beforeDictionary() {
    if (practice && !(await practice.flush())) {
      toast("Chưa lưu được câu đang luyện. Bấm Lưu lại rồi thử mở từ điển.");
      return false;
    }
    clearTimeout(practiceSync);
    // Bản nháp đã có trên thiết bị. Không để mạng chậm khóa đường tra từ.
    await Promise.race([syncPractice(), new Promise(resolve => setTimeout(resolve, 1200))]);
    return true;
  }
  let player,
    lesson,
    watched = [],
    lastTime = null,
    lastWall = 0,
    pending = null,
    dirty = false,
    exercise,
    disposed = false,
    opening = 0;
  let channel = "";
  root.innerHTML =
    `<div id="video-library-view" class="video-library-view">` +
    (sharedBackend ? '<h1 class="sr-only">Học qua video</h1><section id="studio" aria-label="Tạo bài học từ video"></section>' : skillBanner({
      skill: "video",
      label: "Thư viện video",
      title: "Nghe từng câu, nói theo Lumi",
      description: "Chọn đoạn phim để nghe, chép lời và lưu từ.",
    })) +
    `<p id="video-storage-status" class="small muted" role="status">Tiến độ được lưu trên thiết bị. Đang kiểm tra máy chủ đồng bộ…</p>`
    + `<div id="video-resume"></div>
    <div class="toolbar video-filters"><input id="video-search" type="search" aria-label="Tìm video" placeholder="Tìm tên video, kênh…" maxlength="100">
      <button id="video-filter-toggle" type="button" aria-controls="video-choices" aria-expanded="false" class="btn">Bộ lọc</button>
      <div id="video-choices"><select id="video-level" aria-label="Cấp độ"><option value="">Mọi cấp độ</option>${options(["A2", "B1", "B2", "C1"])}</select><select id="video-topic" aria-label="Chủ đề"><option value="">Mọi chủ đề</option>${options(api.snapshot().topics.filter((t) => t.status === "active"))}</select><select id="video-scope" aria-label="Danh sách video"><option value="">Tất cả video</option><option value="saved">Đã lưu</option><option value="learning">Đang học</option></select><button class="btn" id="video-clear">Đặt lại</button></div></div>
    <div class="channel-pills" id="video-channels" role="group" aria-label="Lọc theo kênh"></div>
    <div id="video-picks"></div><div class="video-section-head"><h2>Video của bạn</h2><span class="badge gray" id="video-count"></span></div>
    <div id="video-library" class="video-library"></div><section class="video-added-library" id="video-added-library" hidden aria-labelledby="video-added-title"><div class="video-section-head"><h2 id="video-added-title">Video đã thêm</h2><span class="badge gray" id="video-added-count"></span></div><div id="video-added-list" class="video-library"></div></section>
    <section class="video-recommendations" aria-labelledby="video-recommendations-title"><h2 id="video-recommendations-title">Khám phá video</h2><p class="small muted">Chọn video để bắt đầu tạo bài học cá nhân.</p><div id="video-recommendations"></div></section></div>
    <div id="video-study" class="video-study" hidden></div>`;
  const catalogFor = db => sharedLibrary ?? applySourcePolicy(db.videoRecommendations, db);
  const studio=sharedBackend && mountStudio($("#studio"),{open,
    catalog:catalogFor(api.snapshot()),
    onRemove:async id=>{
      const record=api.snapshot().videoProgress.find(r=>r.studentId===user.id&&r.lessonId===id);
      if(record)await api.remove("videoProgress",record.id);
    },
    progress:id=>api.snapshot().videoProgress.find(p=>p.studentId===user.id && p.lessonId===id)});
  const progress = () =>
    api
      .snapshot()
      .videoProgress.find(
        (p) => p.studentId === user.id && p.lessonId === lesson?.id,
      );
  const channelOf = (item) =>
    item.channelName ||
    (youtubeVideoId(item.sourceUrl) ? "YouTube" : "LinguaFlow");
  const percentOf = (item, p) =>
    Math.min(
      100,
      Math.round(
        ((p?.watchedSeconds?.length || 0) /
          Math.max(1, Math.floor(item.duration_sec))) *
          100,
      ),
    );
  const parseDuration = (text) => String(text || "").split(":").reduce((total, part) => total * 60 + Number(part || 0), 0);
  function thumbMarkup(item) {
    return `<button class="video-thumb" type="button" data-poster="${item.id}" aria-label="Phát ${esc(item.title)}">
      ${sourceCover(item.sourceUrl,item.title)}
      <span aria-hidden="true" class="lf-video-text">${esc(channelOf(item))}<strong>${esc(item.title)}</strong></span>
      <span class="video-thumb-play" aria-hidden="true">${icon("play")}</span>
      <span class="video-thumb-level">${esc(item.level)}</span><span class="video-thumb-time">${formatVideoDuration(item.duration_sec)}</span></button>`;
  }
  $("#video-library").addEventListener("click",e=>{
    const poster=e.target.closest("[data-poster]");
    if(poster)open(Number(poster.dataset.poster));
  });
  function renderChannels() {
    const labels = [
      ...new Set(
        api
          .snapshot()
          .videoLessons.filter((item) => item.status === "active")
          .map(channelOf),
      ),
    ];
    $("#video-channels").innerHTML =
      `<button type="button" class="channel-pill" data-channel="" aria-pressed="${channel === ""}">Tất cả</button>` +
      labels
        .map(
          (label) =>
            `<button type="button" class="channel-pill" data-channel="${esc(label)}" aria-pressed="${channel === label}">${esc(label)}</button>`,
        )
        .join("");
    $$("#video-channels .channel-pill", root).forEach(
      (button) =>
        (button.onclick = () => {
          channel = button.dataset.channel;
          renderChannels();
          list();
        }),
    );
  }
  function resumeLesson() {
    const db = api.snapshot();
    const rows = db.videoProgress
      .filter(
        (p) =>
          p.studentId === user.id &&
          p.status === "in_progress" &&
          (p.position > 0 || p.practiceCue || p.watchedSeconds?.length),
      )
      .sort((a, b) =>
        String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")),
      );
    for (const p of rows) {
      const found = db.videoLessons.find(
        (item) => item.id === p.lessonId && item.status === "active",
      );
      if (found) return { p, item: found };
    }
    return null;
  }
  function renderResume() {
    const host = $("#video-resume"),
      current = resumeLesson();
    if (!current) {
      host.innerHTML = "";
      return;
    }
    const percent = percentOf(current.item, current.p),
      topic = api
        .snapshot()
        .topics.find((t) => t.id === current.item.topicId)?.name;
    host.innerHTML = `<section class="resume-card" aria-label="Video đang xem dở"><div class="resume-art">${sourceCover(current.item.sourceUrl,current.item.title)}<span class="resume-play" aria-hidden="true">${icon("play")}</span></div><div class="resume-body"><p class="eyebrow">Đang xem dở</p><h2>${esc(current.item.title)}</h2><p class="small">${esc(topic || "Video bài học")} · ${esc(current.item.level)} · ${current.item.segments.length} câu · đã xem ${percent}%</p>${progressLine(percent, "Tiến độ video đang học")}</div><button class="btn resume-cta" data-resume-open="${current.item.id}">Xem tiếp ${icon("arrow-right")}</button></section>`;
    $("[data-resume-open]", host).onclick = () =>
      open(Number(current.item.id));
  }
  let previousCatalog;
  function list() {
    const filters = ["level","topic","scope"].filter(id=>$("#video-"+id).value);
    $("#video-filter-toggle").textContent = filters.length ? "Bộ lọc · "+filters.length : "Bộ lọc";
    const db = api.snapshot(),
      term = normalize($("#video-search").value),
      scope = $("#video-scope").value;
    const rows = db.videoLessons.filter(
      (item) =>
        item.status === "active" &&
        (!channel || channelOf(item) === channel) &&
        (!scope ||
          db.videoProgress.some(
            (p) =>
              p.studentId === user.id &&
              p.lessonId === item.id &&
              (scope === "saved"
                ? p.bookmarked
                : p.status === "in_progress" &&
                  (p.position > 0 || p.practiceCue || p.exercise)),
          )) &&
        (!$("#video-level").value || item.level === $("#video-level").value) &&
        (!$("#video-topic").value ||
          item.topicId === Number($("#video-topic").value)) &&
        normalize(`${item.title} ${channelOf(item)} ${item.description || ""}`).includes(term),
    );
    $("#video-count").textContent = `${rows.length} video`;
    const shelves = [...new Set(rows.map(channelOf))].map((name) => {
      const videos = rows.filter((item) => channelOf(item) === name);
      return `<section class="video-library-shelf"><div class="video-section-head"><h3>${esc(name)}</h3><span class="small muted">${videos.length} video</span></div><div class="video-shelf-track">${videos.map((item) => {
        const p = db.videoProgress.find((row) => row.studentId === user.id && row.lessonId === item.id);
        const percent = percentOf(item, p);
        const topic = db.topics.find((t) => t.id === item.topicId)?.name;
        return `<article class="card video-tile" data-lesson-card="${item.id}">${thumbMarkup(item)}<div class="video-tile-body"><h2>${esc(item.title)}</h2><p class="video-tile-sub">${item.segments.length ? item.segments.length+" câu phụ đề" : "Chưa có phụ đề"} · ${esc(topic || "Video bài học")} · <span class="video-tile-progress">${p?.status === "completed" ? "Đã hoàn thành" : `Đã xem ${percent}%`}</span></p><progress max="100" value="${percent}" aria-label="Tiến độ ${esc(item.title)}"></progress><div class="video-tile-actions"><button class="btn primary sm" data-open-video="${item.id}">${p?.status === "in_progress" ? "Học tiếp" : "Bắt đầu học"}</button><button class="btn sm" data-bookmark="${item.id}" aria-pressed="${Boolean(p?.bookmarked)}">${p?.bookmarked ? "Bỏ lưu" : "Lưu video"}</button></div></div></article>`;
      }).join("")}</div></section>`;
    }).join("");
    $("#video-library").innerHTML = rows.length
      ? shelves
      : empty(
          "Chưa có video phù hợp",
          "Xóa bộ lọc hoặc chờ giảng viên công bố bài học.",
        );
    attachShelves($("#video-library"));
    $$("[data-lesson-card]",root).forEach(card=>{
      card.onclick=event=>{
        if(!event.target.closest("button,a")&&!window.getSelection()?.toString())open(Number(card.dataset.lessonCard));
      };
    });
    $$("[data-bookmark]", root).forEach(button => button.onclick = async () => {
      button.disabled = true;
      try {
        await api.transaction((db, put) => {
          const lessonId = Number(button.dataset.bookmark);
          const old = db.videoProgress.find(p => p.studentId === user.id && p.lessonId === lessonId);
          put("videoProgress", { ...old, studentId: user.id, lessonId,
            watchedSeconds: old?.watchedSeconds || [], position: old?.position || 0,
            status: old?.status || "saved", bookmarked: !old?.bookmarked });
        });
        await syncVideoBackend(api, user).catch(() => {});
        list();
        renderResume();
      } catch (error) { toast(error.message); button.disabled = false; }
    });
    $$("[data-open-video]", root).forEach(
      (b) => (b.onclick = () => open(Number(b.dataset.openVideo))),
    );
    // Áp kiểm duyệt từ trang Nguồn học liệu: kênh tắt và video ẩn bị loại khỏi danh mục.
    const catalog = catalogFor(db);
    const identity=JSON.stringify([term,catalog]);
    if (previousCatalog!==identity) {
      previousCatalog=identity;
      renderRecommendations(catalog,term);
    }
    renderAddedVideos();
  }
  function renderRecommendations(catalog,term="") {
    const host = $("#video-recommendations");
    $("#video-picks").replaceChildren();
    if (!catalog?.channels) { host.innerHTML = empty("Chưa tải được danh mục tham khảo", "Thử tải lại trang khi có mạng."); return; }
    const resolve=(video)=>video[2]||verifiedYoutubeVideos[video[1]]||
      (Object.hasOwn(sources,video[1])?"https://www.youtube.com/watch?v="+sources[video[1]]:"");
    const missing=[];
    const videoCard = (video, channelName, channelId, index) => {
      const [duration, rawTitle, rawUrl] = video;
      const title = rawTitle === "A win for Spain's far right? | Learning English from the News" ? "Election victory for Spain's Conservatives | Learning English from the News" : rawTitle;
      const url=resolve(video);
      if(!youtubeVideoId(url)){missing.push({title,channel:channelName});return "";}
      return `<article class="video-recommendation-card"><div class="video-recommendation-art">${sourceCover(url,title)}<span class="video-recommendation-duration">${esc(duration)}</span><button class="btn primary video-recommendation-add" type="button" aria-label="${studio?"Phân tích phụ đề":"Thêm video"} · ${esc(title)}" data-add-recommended="${esc(channelName)}" data-title="${esc(title)}" data-duration="${esc(duration)}" data-url="${esc(url)}" data-index="${index}">${studio?"Phân tích phụ đề":"Thêm video"}</button></div><div class="video-recommendation-card-copy"><h3>${esc(title)}</h3><p>${esc(channelName)}</p></div></article>`;
    };
    const channels = catalog.channels.map(item=>({...item,
      videos:item.videos.filter(v=>{
        if(!normalize(item.name+" "+v[1]).includes(term))return false;
        if(youtubeVideoId(resolve(v)))return true;
        missing.push({title:v[1],channel:item.name});return false;
      })
    })).filter(item=>item.videos.length);
    const rows = channels.map((item, index) => `<section class="video-recommendation-channel" aria-labelledby="video-recommendation-channel-${index}"><div class="video-recommendation-channel-head"><div class="video-recommendation-brand"><span class="video-recommendation-avatar" aria-hidden="true">${item.avatar ? `<img src="${esc(item.avatar)}" alt="" width="32" height="32" loading="lazy">` : esc(item.name.slice(0, 1))}</span><h3 id="video-recommendation-channel-${index}">${esc(item.name)}</h3></div></div><div class="video-recommendation-track" id="video-recommendation-track-${index}">${item.videos.map((video, videoIndex) => videoCard(video, item.name, item.youtubeChannelId, `${index}-${videoIndex}`)).join("")}</div></section>`).join("");
    const recommended = (catalog.recommendations||[]).filter(item=>normalize(item.title+" "+item.channel).includes(term)).map((item, index) => videoCard([item.duration, item.title,item.sourceUrl||item.url], item.channel || "Đề xuất", "", `recommended-${index}`)).join("");
    host.innerHTML = rows + (recommended ? `<section class="video-recommendation-channel"><div class="video-recommendation-channel-head"><div class="video-recommendation-brand"><span class="video-recommendation-avatar" aria-hidden="true">★</span><h3>Đề xuất cho bạn</h3></div></div><div class="video-recommendation-track">${recommended}</div></section>` : "");
    if(missing.length)host.insertAdjacentHTML("beforeend",`<details class="card video-search-links">
      <summary>Tìm thêm trên YouTube · ${missing.length} video chưa có liên kết gốc</summary>
      ${missing.map(v=>`<a href="https://www.youtube.com/results?search_query=${encodeURIComponent(v.channel+" "+v.title)}" target="_blank" rel="noreferrer">${esc(v.channel)} · ${esc(v.title)} ↗</a>`).join("")}</details>`);
    host.closest(".video-recommendations").hidden=!host.childElementCount;
    $$('[data-add-recommended]', host).forEach(button=>{
      button.onclick=()=>openRecommendationModal(button);
      button.parentElement.onclick=event=>{
        if(!button.contains(event.target))button.click();
      };
    });
    const first=host.querySelector(".video-recommendation-channel");
    if(first&&studio)$("#video-picks").append(first);
    attachShelves($("#video-picks"));
    attachShelves(host);
    host.closest(".video-recommendations").hidden=!host.childElementCount;
  }
  function openRecommendationModal(button) {
    const title = button.dataset.title;
    const url = button.dataset.url;
    if (studio) return studio.show({url,title,quick:true});
    showModal("Thêm video của bạn", `<p class="video-add-modal-subtitle">Video cần có phụ đề tiếng Anh để học được. Mở bản máy chủ để phân tích phụ đề.</p><div class="video-add-tabs" role="tablist" aria-label="Cách thêm video"><button class="active" type="button" role="tab" aria-selected="true">${icon("video")} Nhập liên kết YouTube</button><button type="button" role="tab" aria-selected="false" data-development>Chia sẻ từ YouTube</button></div>${field("title", "Tên video", title, "text", 'required maxlength="120"')}<label>Dán liên kết video<input name="sourceUrl" type="url" value="${esc(url)}" placeholder="https://www.youtube.com/watch?v=..." required maxlength="1000"></label><p class="small muted">Video thuộc thư viện tài khoản demo. Khi máy chủ cục bộ hoạt động, dữ liệu lưu trong tệp riêng trên máy này. Nguồn: ${esc(button.dataset.addRecommended)}.</p>`, async (data) => {
      const youtubeId = youtubeVideoId(data.sourceUrl);
      if (!youtubeId) throw Error("Hãy nhập liên kết YouTube HTTPS hợp lệ.");
      const snapshot = api.snapshot();
      if (snapshot.personalVideoLibrary.some((item) => item.studentId === user.id && item.youtubeId === youtubeId)) throw Error("Video này đã có trong thư viện của bạn.");
      await api.save("personalVideoLibrary", {
        studentId: user.id,
        title: String(data.title || "").trim(),
        sourceUrl: `https://www.youtube.com/watch?v=${youtubeId}`,
        youtubeId,
        channelName: button.dataset.addRecommended,
        durationSec: parseDuration(button.dataset.duration),
        analysisStatus: "not_started",
      });
      await syncVideoBackend(api, user).catch(() => {});
      renderAddedVideos();
      toast("Đã lưu video vào thư viện riêng. Mở bản máy chủ để tạo bài tập.");
    }, "Thêm video");
    const tabs = $$('.video-add-tabs [role="tab"]');
    tabs.forEach((tab) => tab.onclick = () => {
      if (tab.hasAttribute("data-development")) { toast("Tính năng đang phát triển."); return; }
      tabs.forEach((item) => { item.classList.toggle("active", item === tab); item.setAttribute("aria-selected", String(item === tab)); });
    });
  }
  function renderAddedVideos() {
    const host = $("#video-added-library");
    if (!host) return;
    const items = api.snapshot().personalVideoLibrary.filter((item) => item.studentId === user.id);
    host.hidden = !items.length;
    $("#video-added-count").textContent = `${items.length} video`;
    $("#video-added-list").innerHTML = items.map((item) => `<article class="card video-tile"><div class="video-thumb">${sourceCover(item.sourceUrl,item.title)}<span class="video-thumb-level">${esc(item.channelName)}</span></div><div class="video-tile-body"><h2>${esc(item.title)}</h2><p class="video-tile-sub">${item.position ? "Đã lưu vị trí xem" : "Đã lưu riêng"} · Chưa có transcript</p><div class="video-tile-actions"><button type="button" class="btn primary sm" data-open-personal="${esc(item.youtubeId)}">${item.position ? "Xem tiếp" : "Xem video"}</button><button type="button" class="btn sm" data-development>Phân tích phụ đề</button></div></div></article>`).join("");
    $$("[data-development]", host).forEach((b,i) => {
      if(studio)b.textContent="Tạo bài học";
      b.onclick=()=>studio?studio.show({url:items[i].sourceUrl,title:items[i].title,quick:true}):toast("Cần chạy bản máy chủ.");
    });
    $$('[data-open-personal]', host).forEach((button) => button.onclick = () => open(`yt:${button.dataset.openPersonal}`));
  }
  function updateMeter() {
    if (!lesson || !$("#video-meter")) return;
    const percent = Math.min(
      100,
      Math.round(
        (watched.length / Math.max(1, Math.floor(lesson.duration_sec))) * 100,
      ),
    );
    $("#video-meter").textContent =
      `Tiến độ bài học · ${percent}%${progress()?.status==="completed"?" · Hoàn thành":""}`;
    if ($("#video-meter-bar")) $("#video-meter-bar").value = percent;
  }
  async function save() {
    if (pending) return pending;
    if (!lesson || !dirty) return;
    const activeLesson=lesson;
    const id = lesson.id,
      snapshot = [...watched],
      pos = player?.video.currentTime || 0,
      result = exercise;
    dirty = false;
    if ($("#video-save-state"))
      $("#video-save-state").textContent = "Đang lưu tiến độ…";
    pending = lesson.personalVideo
      ? api.save("personalVideoLibrary", {
          ...api.snapshot().personalVideoLibrary.find((item) => item.studentId === user.id && item.youtubeId === lesson.personalYoutubeId),
          position: pos,
          watchedSeconds: snapshot,
          updatedAt: new Date().toISOString(),
        }).then(() => syncVideoBackend(api, user).catch(() => false))
      : api
      .transaction((db, put) =>
        saveVideoProgress(activeLesson.studio ? {...db,videoLessons:[activeLesson]} : db, put, {
          studentId: user.id,
          lessonId: id,
          watchedSeconds: snapshot,
          position: pos,
          exercise: result,
          day: dayKey(Date.now()),
        }),
      )
      .then(() => syncVideoBackend(api, user).catch(() => false))
      .then(() => {
        if (!disposed) {
          $("#video-save-state").textContent = "Đã lưu tiến độ";
          updateMeter();
          if (lesson.personalVideo) renderAddedVideos();
          else updateVisibleLessonProgress(id, snapshot, pos);
        }
      })
      .catch((error) => {
        dirty = true;
        if (!disposed)
          $("#video-save-state").textContent =
            `Chưa lưu: ${error.message} Bấm Lưu tiến độ để thử lại.`;
        throw error;
      })
      .finally(() => (pending = null));
    return pending;
  }
  function updateVisibleLessonProgress(id, seconds, position) {
    const button = $(`[data-open-video="${id}"]`, root);
    const tile = button?.closest(".video-tile");
    if (!tile) return;
    const item = api.snapshot().videoLessons.find((row) => row.id === id);
    const percent = item ? percentOf(item, { watchedSeconds: seconds }) : 0;
    const label = $(".video-tile-progress", tile);
    if (label) label.textContent = `Đã xem ${percent}%`;
    const progressBar = $("progress", tile);
    if (progressBar) progressBar.value = percent;
    if (button) button.textContent = position > 0 ? "Học tiếp" : "Bắt đầu học";
  }
  async function open(id, cueTime=null) {
    if (opening) return;
    opening = 1;
    try {
      if (dirty || pending) await save();
      practice?.dispose();
      unbindTranscript?.();
      wordCard?.dispose();
      player?.dispose();
      const personalId = typeof id === "string" && id.startsWith("yt:") ? id.slice(3) : null;
      const personal = personalId && api.snapshot().personalVideoLibrary.find((item) => item.studentId === user.id && item.youtubeId === personalId);
      lesson = studio?.find?.(id) || (personal ? {
        id: 1000000000 + [...personal.youtubeId].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 1000000000, 7),
        title: personal.title, sourceUrl: personal.sourceUrl, sourceCredit: "Video YouTube do bạn thêm. Transcript và bài luyện chưa được cung cấp.",
        channelName: personal.channelName, level: "A2", duration_sec: Math.max(1, personal.durationSec || 1),
        segments: [], questions: [], personalVideo: true, personalYoutubeId: personal.youtubeId,
      } : api.snapshot().videoLessons.find((l) => l.id === id && l.status === "active"));
      if (!lesson) throw Error("Video chưa công bố hoặc đã lưu trữ.");
      const old = lesson.personalVideo ? personal : progress();
      const target = lesson.segments.find(s => s.start === cueTime);
      const lastCue = lesson.segments.find(s => String(s.id) === old?.practiceCue);
      const position = target?.start ?? (old?.position || lastCue?.start || 0);
      watched = [...(old?.watchedSeconds || [])];
      exercise = old?.exercise;
      lastTime = null;
      $("#video-study").innerHTML =
        `<section class="video-lesson"><div class="lesson-breadcrumb"><button class="back-link" type="button" id="video-back">← Thư viện video</button></div><div class="lesson-head"><div class="lesson-title"><h2 id="video-title" tabindex="-1">${esc(lesson.title)}</h2><p class="small muted">${esc(channelOf(lesson))} · ${esc(lesson.level)} · ${lesson.personalVideo ? "Chưa có transcript" : `${lesson.segments.length} câu`} · ${lesson.studio&&youtubeVideoId(lesson.sourceUrl)?"Phụ đề đến ":""}${formatVideoDuration(lesson.duration_sec)}</p></div><a class="btn sm" href="${href("student-flashcard")}">Mở Cần ôn</a></div><div class="lesson-progress"><span id="video-meter" role="status"></span><progress id="video-meter-bar" max="100" value="0" aria-label="Tiến độ bài học"></progress></div><div class="video-layout"><div class="stack"><section class="card player-card"><div class="screen-heading"><span>${youtubeVideoId(lesson.sourceUrl)?"YouTube":"▶"}</span><b>${esc(lesson.title)}</b>
        <button type="button" id="focus-video" aria-pressed="false" title="Đổi kích thước khung phát" aria-label="Mở rộng video">⛶</button></div><div id="video-player"></div><p class="small muted player-credit">${esc(lesson.sourceCredit)}</p><div class="row"><button class="btn" id="save-video">Lưu tiến độ</button><span id="video-save-state" role="status">Tiến độ tự lưu định kỳ và khi tạm dừng.</span></div><section id="video-word-card" class="video-word-card" aria-label="Từ điển theo ngữ cảnh" hidden></section></section><details class="card video-saved-details"><summary>Từ đã lưu từ video</summary><div id="video-saved-words"></div></details></div><section class="card lesson-side"><div id="video-practice"></div>${transcriptView(lesson)}</section></div><details class="card mt video-exercises-details"><summary>Kiểm tra mức độ hiểu</summary><p>Chọn đáp án để xem giải thích; dùng Làm lại nếu muốn luyện thêm.</p><form id="video-exercises">${lesson.questions.map((q) => `<fieldset><legend>${esc(q.question)}</legend>${q.type === "mcq" ? q.options.map((o, i) => `<label class="video-option"><input type="radio" name="q${q.id}" value="${i}" required> ${esc(o)}</label>`).join("") : `<label>Từ còn thiếu<input name="q${q.id}" required maxlength="160" autocomplete="off"></label>`}<div data-explain="${q.id}" aria-live="polite"></div></fieldset>`).join("")}<p id="video-exercise-error" class="error-note" role="alert"></p><button class="btn primary" type="submit">Chấm & lưu bài tập</button> <button class="btn" type="reset">Làm lại</button><p id="video-score" role="status"></p></form></details></section></section>`;
      $("#video-library-view").hidden = true;
      $("#video-study").hidden = false;
      $("#video-back").onclick = () => closeStudy();
      $("#focus-video").onclick=e=>{
        const large=$("#video-study .video-layout").classList.toggle("expanded-video");
        e.currentTarget.setAttribute("aria-pressed",String(large));
        e.currentTarget.setAttribute("aria-label",large?"Thu nhỏ video":"Mở rộng video");
        e.currentTarget.textContent=large?"↙":"⛶";
        $("#video-study .player-card").scrollIntoView({block:"nearest"});
      };
      $("#video-title").focus({ preventScroll: true });
      const resumeExercise = (target || lastCue) && !lesson.personalVideo &&
        matchMedia("(max-width: 900px)").matches;
      if (!resumeExercise) $("#video-study").scrollIntoView({
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
        block: "start",
      });
      player = mountVideoPlayer($("#video-player"), lesson, {
        position,
        onPause: () => save().catch(() => {}),
        onSample: (v) => {
          if(!v.paused && window.speechSynthesis?.speaking)window.speechSynthesis.cancel();
          const now = performance.now();
          if (
            lastTime !== null &&
            !document.hidden &&
            !v.seeking &&
            !v.paused &&
            !v.ended
          )
            watched = addWatchSample(
              watched,
              lastTime,
              v.currentTime,
              (now - lastWall) / 1000,
              v.playbackRate,
              true,
            );
          if (lastTime !== v.currentTime) {
            dirty = true;
          }
          lastTime = v.seeking || v.paused || v.ended ? null : v.currentTime;
          lastWall = now;
          updateMeter();
        },
      });
      const replay=$("[data-replay]",$("#video-player"));
      if(replay&&lesson.segments.length){
        const playLabel=i=>{if(i>=0)replay.textContent="▶ Phát câu "+(i+1)};
        playLabel(Math.max(0,lesson.segments.findIndex(s=>s.start<=position&&s.end>position)));
        $("#video-player").addEventListener("videocue",e=>playLabel(e.detail));
      }
      if (lesson.personalVideo) {
        $("#video-practice").innerHTML = '<div class="video-personal-notice"><strong>Video đã thêm</strong><p>Video phát được. Transcript, bản dịch và bài luyện chưa được cung cấp.</p><button type="button" class="btn sm" data-development>Phân tích phụ đề</button></div>';
        const create=$("[data-development]", $("#video-practice"));
        if(studio)create.textContent="Tạo bài từ phụ đề";
        create.onclick=async()=>{if(!studio)return toast("Cần chạy bản máy chủ."); await closeStudy();studio.show({url:personal.sourceUrl,title:personal.title,quick:true});};
        $("#video-transcript").innerHTML = '<p class="muted">Transcript sẽ xuất hiện khi có phụ đề được phép sử dụng.</p>';
        $("#video-study .card.mt")?.remove();
        $("#save-video").onclick = () => save().catch((error) => toast(error.message));
        updateMeter();
        return;
      }
      wordCard = mountVideoWordCard($("#video-word-card"), { api, user, lessonId: lesson.id, onSaved: savedWords, beforeLeave: beforeDictionary });
      if (!lesson.personalVideo) {
        unbindTranscript = bindTranscript({ root, lesson, player, wordCard,
          cueTime: target?.start ?? lastCue?.start, onSelect: index => practice?.selectCue(index) });
        practice = mountVideoPractice($("#video-practice"), { api, user, lesson, player, wordCard,
          cueTime: target?.start, transcript: $("#video-transcript"), onSaved: schedulePracticeSync });
      }
      if(lesson.studio) {
        const a=lesson.analysis;
        $(".player-card").insertAdjacentHTML("afterend",`<section class="card vs-review-words"><h3>Từ khóa trong bài</h3>
          <p>${a.count} từ · ${a.wpm} từ/phút · ${lesson.level} ước tính</p>
          <p>Chọn từ để nghe câu chứa từ đó.</p>
          ${a.keywords.map(k=>`<button class="btn sm" data-key-cue="${k.index}">${esc(k.word)} · ${k.count}</button>`).join(" ")}</section>`);
        $$("[data-key-cue]",root).forEach(b=>b.onclick=()=>player.seek(Number(b.dataset.keyCue)));
        if(!lesson.segments.some(s=>s.translation)) $("#toggle-video-translation").hidden=true;
      }
      $("#save-video").onclick = () => save().catch((e) => toast(e.message));
      const answers = () =>
        Object.fromEntries(
          lesson.questions.map((q) => [
            q.id,
            new FormData($("#video-exercises")).get(`q${q.id}`) ?? "",
          ]),
        );
      function feedback(q) {
        const answer = answers()[q.id];
        const correct =
          q.type === "mcq"
            ? Number(answer) === q.answer
            : String(answer).trim().toLowerCase() === q.answer.toLowerCase();
        $(`[data-explain="${q.id}"]`, root).innerHTML =
          `<p class="${correct ? "correct" : "incorrect"}">${correct ? "Đúng" : "Chưa đúng"} · Đáp án: ${esc(q.type === "mcq" ? q.options[q.answer] : q.answer)}<br>${esc(q.explain)}</p>`;
      }
      $("#video-exercises").onchange = (e) => {
        const q = lesson.questions.find((q) => `q${q.id}` === e.target.name);
        if (q?.type==="mcq" && e.target.value.trim()) feedback(q);
      };
      $("#video-exercises").onreset = () => {
        $$("[data-explain]", root).forEach((el) => (el.innerHTML = ""));
        $("#video-score").textContent = "";
        $("#video-exercise-error").textContent = "";
      };
      $("#video-exercises").onsubmit = async (e) => {
        e.preventDefault();
        const button = $("[type=submit]", e.currentTarget);
        button.disabled = true;
        try {
          const all = answers();
          exercise = { ...gradeVideo(lesson, all), answers: all };
          lesson.questions.forEach(feedback);
          dirty = true;
          await save();
          // If another autosave was in flight, flush this new exercise in a second transaction.
          if (dirty) await save();
          $("#video-score").textContent =
            `Đúng ${exercise.correct}/${exercise.total} · Kết quả đã lưu.`;
        } catch (error) {
          $("#video-exercise-error").textContent = error.message;
        } finally {
          button.disabled = false;
        }
      };
      if (exercise?.answers) {
        for (const q of lesson.questions) {
          const val = exercise.answers[q.id];
          const input =
            q.type === "mcq"
              ? $(`[name="q${q.id}"][value="${Number(val)}"]`)
              : $(`[name="q${q.id}"]`);
          if (input) {
            q.type === "mcq" ? (input.checked = true) : (input.value = val);
            feedback(q);
          }
        }
        $("#video-score").textContent =
          `Kết quả đã lưu: ${exercise.correct}/${exercise.total}`;
      }
      savedWords();
      updateMeter();
      if (resumeExercise) {
        const panel = $("#video-practice");
        const active = $("[data-mode][aria-pressed=true]", panel);
        active?.focus({ preventScroll: true });
        panel.scrollIntoView({ block: panel.offsetHeight > innerHeight * .75 ? "start" : "center", behavior: "instant" });
      }
    } catch (e) {
      toast(e.message);
    } finally {
      opening = 0;
    }
  }
  async function closeStudy() {
    try {
      if (dirty || pending) await save();
    } catch {
      // Lỗi lưu đã hiện ở #video-save-state; vẫn cho quay lại thư viện.
    }
    practice?.dispose();
    unbindTranscript?.();
    wordCard?.dispose();
    player?.dispose();
    practice = wordCard = player = undefined;
    lesson = undefined;
    dirty = false;
    lastTime = null;
    $("#video-study").innerHTML = "";
    $("#video-study").hidden = true;
    $("#video-library-view").hidden = false;
    renderResume();
    list();
    if(studio)studio.render();
    $("#video-search")?.focus();
  }
  function savedWords() {
    const db = api.snapshot(),
      rows = db.personalWords.filter(
        (w) => w.studentId === user.id && w.sourceVideoId === lesson.id,
      );
    $("#video-saved-words").innerHTML = rows.length
      ? rows
          .map(
            (w) => `<p><strong>${esc(w.word)}</strong> · ${esc(w.meaning)}</p>`,
          )
          .join("")
      : '<p class="muted">Bấm vào từ trong phụ đề để xem nghĩa và lưu vào đây.</p>';
  }
  const filterToggle=$("#video-filter-toggle");
  function showFilters(open) {
    filterToggle.setAttribute("aria-expanded",String(open));
    $("#video-choices").classList.toggle("open",open);
  }
  filterToggle.onclick=()=>showFilters(filterToggle.getAttribute("aria-expanded")!=="true");
  $("#video-choices").onkeydown=e=>{
    if(e.key==="Escape"){showFilters(false);filterToggle.focus();}
  };
  $("#video-search").oncompositionend=list;
  $("#video-search").oninput=e=>{if(!e.isComposing)list()};
  $("#video-level").onchange = list;
  $("#video-topic").onchange = list;
  $("#video-scope").onchange = list;
  $("#video-clear").onclick = () => {
    $("#video-search").value = "";
    $("#video-level").value = "";
    $("#video-topic").value = "";
    $("#video-scope").value = "";
    channel = "";
    renderChannels();
    list();
  };
  const timer = setInterval(() => {
    if (dirty && !pending) save().catch(() => {});
  }, 5000);
  const visibility = () => {
    lastTime = null;
    if (document.hidden) save().catch(() => {});
  };
  document.addEventListener("visibilitychange", visibility);
  const pauseForVoice=()=>player?.pause();
  window.addEventListener("lf-stop-media",pauseForVoice);
  cleanup(() => {
    window.removeEventListener("lf-stop-media",pauseForVoice);
    disposed = true;
    clearInterval(timer);
    document.removeEventListener("visibilitychange", visibility);
    save().catch(() => {});
    practice?.dispose();
    unbindTranscript?.();
    wordCard?.dispose();
    player?.dispose();
  });
  renderChannels();
  renderResume();
  list();
  const initialSync = syncVideoBackend(api, user).then((synced) => {
    if (!disposed) {
      $("#video-storage-status").textContent = synced
        ? "Đã đồng bộ thư viện và tiến độ học."
        : "Thư viện và tiến độ học được lưu trên trình duyệt này.";
      renderResume(); list();
    }
  }).catch(() => {
    // Offline/static hosting keeps using the existing Mock API and LocalStorage.
    if (!disposed) $("#video-storage-status").textContent = "Chưa kết nối máy chủ — vẫn lưu tiến độ trên trình duyệt này.";
  });
  const requested = Number(new URLSearchParams(location.search).get("lesson"));
  const at=new URLSearchParams(location.search).get("at");
  if (requested) Promise.all([studio?.ready,
    Promise.race([initialSync, new Promise(resolve => setTimeout(resolve, 1500))])]).then(()=>{
    if(!disposed)open(requested,at===null?null:Number(at));
  });
  if(studio && location.hash==="#create")studio.show();
}
