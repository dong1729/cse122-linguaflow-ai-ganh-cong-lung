import {ipaSession} from "./ipa-session.js";
import {dayOf} from "../domain/reward-engine.js";
import { skillBanner } from "../components/learning-art.js";
import {
  $,
  $$,
  esc,
  toast,
  empty,
  icon,
  speak,
  busy,
  progress,
  searchable,
} from "../ui.js";
import { createSentenceRecorder } from "../domain/sentence-recorder.js";
import { refreshGamify } from "../components/gamify.js";

const TYPES = {
  noun: "Danh từ",
  verb: "Động từ",
  adj: "Tính từ",
  adv: "Trạng từ",
  phrase: "Cụm từ",
};
const LEVELS = ["A2", "B1", "B2", "C1"];
const ONSETS = ["tʃ", "dʒ", "ʃ", "ʒ", "θ", "ð", "ŋ"];

/** Âm đầu lấy trực tiếp từ chuỗi IPA của thẻ, không gán nhãn âm mới. */
function onsetOf(card) {
  const raw = String(card.phonetic || "")
    .replace(/^[/[]+|[/\]]+$/g, "")
    .replace(/^[ˈˌ]+/, "");
  return ONSETS.find((onset) => raw.startsWith(onset)) || raw.charAt(0);
}

export function pronunciation({ api, user, cleanup }) {
  const root = $("#content");
  const db = api.snapshot();
  // Thẻ giảng viên tự thêm không có cấp độ riêng: lấy theo bộ từ chứa thẻ.
  const setLevels = new Map((db.vocabSets || []).map((set) => [set.id, set.level]));
  const words = (db.flashcards || [])
    .filter((card) => (card.publicationStatus || "active") === "active")
    .map((card) => (card.level ? card : { ...card, level: setLevels.get(card.setId) || "B1" }))
    .sort((a, b) => a.level.localeCompare(b.level) || a.word.localeCompare(b.word));
  const wordIds=new Set(words.map(w=>w.id));
  const wordLogs=()=>api.snapshot().progressLogs.filter(l=>l.studentId===user.id&&l.kind==="pronunciation");
  const todayIds=()=>new Set(wordLogs().filter(l=>l.date===dayOf(new Date())).map(l=>l.resourceId));
  const doneIds = new Set(
    (db.progressLogs || [])
      .filter((log) => log.studentId === user.id && log.kind === "pronunciation" && wordIds.has(log.resourceId))
      .map((log) => log.resourceId),
  );
  let selected = words[0] || null;
  let selectedGroup = "";
  let recorder = null;

  root.innerHTML = `<div class="ipa-lab ipa-app" id="ipa-course"></div><div id="ipa-bank">`+
    skillBanner({
      skill: "pronunciation",
      label: "Luyện phát âm",
      title: "Kho từ theo cấp độ",
      section: true, // Trang đã có tiêu đề "Luyện phát âm" ở trên.
      description: "Nghe mẫu, xem IPA, thu giọng và tự đối chiếu.",
      detail: `${words.length} từ có IPA`,
    }) +
    `<div class="pronounce-overview" id="pronounce-overview"></div>` +
    `<div class="study-layout pronounce-layout">
      <section class="card study-side">
        <div class="card-head"><h2>Chọn từ để luyện</h2><span class="small muted" id="pronounce-done">${doneIds.size}/${words.length} đã luyện</span></div>
        <div class="study-filters">
          <label class="sr-only" for="pronounce-search">Tìm từ</label>
          <input id="pronounce-search" type="search" placeholder="Tìm từ hoặc nghĩa…" autocomplete="off">
          <div class="row">
            <label class="sr-only" for="pronounce-level">Cấp độ</label>
            <select id="pronounce-level"><option value="">Mọi cấp độ</option>${LEVELS.map((level) => `<option value="${level}">${level}</option>`).join("")}</select>
            <label class="sr-only" for="pronounce-type">Từ loại</label>
            <select id="pronounce-type"><option value="">Mọi từ loại</option>${Object.entries(TYPES).map(([value, label]) => `<option value="${value}">${label}</option>`).join("")}</select>
          </div>
        </div>
        <div class="study-list" id="pronounce-list"></div>
      </section>
      <section class="card pronounce-studio pronounce-artwork" id="pronounce-studio" aria-live="polite"></section>
    </div></div>`;

  const disposeCourse=ipaSession($("#ipa-course"),{
    student:user.id,logs:wordLogs,bank:$("#ipa-bank"),
    onLeaveBank:()=>{recorder?.reset();},
    save:async data=>{
      const date=dayOf(new Date());
      await api.transaction((current,put)=>{
        const resourceId=data.resourceId;
        const eventId=data.eventId||`pair:${date}:${resourceId}`;
        if(current.progressLogs.some(l=>l.studentId===user.id&&l.eventId===eventId))return;
        put("progressLogs",{...data,studentId:user.id,kind:"pronunciation",eventId,
          minutes:data.minutes??1,date,status:"completed"});
      });
      refreshGamify();
    }
  });

  function groupStats() {
    const map = new Map();
    for (const card of words) {
      const group = onsetOf(card);
      const row = map.get(group) || { group, total: 0, done: 0 };
      row.total++;
      if (doneIds.has(card.id)) row.done++;
      map.set(group, row);
    }
    return [...map.values()].sort((a, b) =>
      a.group.localeCompare(b.group, "en"),
    );
  }

  function renderOverview() {
    const groups = groupStats();
    const pct = words.length ? Math.round((doneIds.size / words.length) * 100) : 0;
    const remaining = words.filter((card) => !doneIds.has(card.id));
    const next = remaining[0];
    $("#pronounce-overview").innerHTML = `<section class="card pronounce-progress">
      <div>
        <p class="eyebrow">Tiến độ tự luyện</p>
        <h2>${doneIds.size}/${words.length} từ đã đánh dấu</h2>
        <p class="small muted">Chỉ tính lượt bạn tự nghe lại và xác nhận; không phải điểm phát âm tự động.</p>
      </div>
      <div class="pronounce-meter"><span class="badge ${pct === 100 ? "green" : "gray"}">${pct}%</span>${progress(pct, "Tiến độ tự luyện phát âm")}</div>
      <div class="row">
        <button class="btn sm primary" type="button" id="pronounce-next" ${next ? "" : "disabled"}>Luyện từ chưa đánh dấu</button>
        <span class="small muted">${remaining.length} từ còn lại</span>
      </div>
    </section>
    <section class="card pronounce-groups">
      <div class="row between">
        <div><h2>Nhóm âm đầu</h2><p class="small muted">Tính từ ký hiệu IPA của ${words.length} từ, không phải điểm phát âm.</p></div>
        <span class="badge gray">${groups.length} nhóm</span>
      </div>
      <div class="group-chips" role="group" aria-label="Lọc theo âm đầu">
        <button class="group-chip ${selectedGroup ? "" : "active"}" type="button" data-group="" aria-pressed="${!selectedGroup}">Tất cả<span>${doneIds.size}/${words.length}</span></button>
        ${groups
          .map(
            (row) => `<button class="group-chip ${selectedGroup === row.group ? "active" : ""}" type="button" data-group="${esc(row.group)}" aria-pressed="${selectedGroup === row.group}" title="Từ bắt đầu bằng âm /${esc(row.group)}/"><strong>/${esc(row.group)}/</strong><span>${row.done}/${row.total}</span></button>`,
          )
          .join("")}
      </div>
    </section>`;
    $$("[data-group]", $("#pronounce-overview")).forEach((button) => {
      button.onclick = () => {
        selectedGroup = button.dataset.group;
        const rows = visibleWords();
        if (!selected || !rows.some((card) => card.id === selected.id)) {
          selected = rows[0] || null;
          renderStudio();
        }
        renderOverview();
        renderList();
      };
    });
    const nextButton = $("#pronounce-next");
    if (nextButton)
      nextButton.onclick = () => {
        if (!next) return;
        selectedGroup = "";
        $("#pronounce-search").value="";
        $("#pronounce-level").value="";
        $("#pronounce-type").value="";
        selected = next;
        renderOverview();
        renderList();
        renderStudio();
      };
  }

  function visibleWords() {
    const query = searchable($("#pronounce-search").value);
    const level = $("#pronounce-level").value;
    const type = $("#pronounce-type").value;
    return words.filter(
      (card) =>
        (!selectedGroup || onsetOf(card) === selectedGroup) &&
        (!level || card.level === level) &&
        (!type || card.type === type) &&
        // Thẻ cũ trên máy chủ có thể chỉ có trường meaning.
        searchable(`${card.word} ${card.meaning_vi || card.meaning || ""}`).includes(query),
    );
  }

  function renderList() {
    const rows = visibleWords();
    $("#pronounce-list").innerHTML = rows.length
      ? rows
          .map(
            (card) => `<button type="button" class="study-item ${selected?.id === card.id ? "active" : ""}" data-word="${card.id}" aria-pressed="${selected?.id === card.id}">
              <span class="study-letter">${esc(card.word[0].toUpperCase())}</span>
              <span class="study-item-main"><strong>${esc(card.word)}</strong><small>${esc(card.phonetic)} · ${esc(TYPES[card.type] || card.type)}</small></span>
              <span class="study-item-tail"><span class="badge gray">${esc(card.level)}</span>${doneIds.has(card.id) ? `<span class="study-done" title="Đã luyện">${icon("checks")}</span>` : ""}</span>
            </button>`,
          )
          .join("")
      : empty("Không có từ phù hợp", "Thử bỏ bộ lọc hoặc tìm bằng nghĩa tiếng Việt.");
    $$("[data-word]", $("#pronounce-list")).forEach((button) => {
      button.onclick = () => {
        selected = words.find((card) => card.id === Number(button.dataset.word));
        renderList();
        renderStudio();
      };
    });
  }

  function updateDone() {
    $("#pronounce-done").textContent = `${doneIds.size}/${words.length} đã luyện`;
  }

  function sentenceToggle(card) {
    return `<div class="studio-sentence"><p lang="en">${esc(card.example || card.example_en)}</p><p>${esc(card.example_vi)}</p></div>`;
  }

  function renderStudio() {
    if (recorder) {
      recorder.dispose();
      recorder = null;
    }
    const host = $("#pronounce-studio");
    if (!selected) {
      host.innerHTML = empty("Chọn một từ", "Danh sách bên trái có các từ theo cấp độ.");
      return;
    }
    const card = selected;
    const doneToday=todayIds().has(card.id);
    host.innerHTML = `<div class="studio-hero">
        <div class="row between studio-topline"><span class="studio-kicker">Từ đang luyện</span><span class="badge">${esc(card.level)} · ${esc(TYPES[card.type] || card.type)}</span></div>
        <h2 class="studio-word" lang="en">${esc(card.word)}</h2>
        <p class="studio-ipa">${esc(card.phonetic)} <span>· ${esc(card.phonetic_variant || "en-GB")}</span></p>
        <p class="studio-meaning">${esc(card.meaning || card.meaning_vi)}</p>
        <div class="row studio-speak">
          <button type="button" class="btn sm" data-say-word>${icon("volume")} Nghe từ</button>
          <button type="button" class="btn sm" data-say-sentence>${icon("headphones")} Nghe câu</button>
        </div>
      </div>
      ${sentenceToggle(card)}
      <div class="studio-practice">
        <div class="studio-practice-head"><div><p class="eyebrow">Tự luyện</p><h3>Thu giọng và nghe lại</h3></div><span class="badge ${doneIds.has(card.id) ? "green" : "gray"}">${doneIds.has(card.id) ? "Đã luyện" : "Chưa luyện"}</span></div>
        <div class="mic-stage">
          <div class="mic-orb" data-mic-orb>${icon("mic")}</div>
          <div class="wave-bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
          <strong data-recorder-state role="status">Sẵn sàng thu âm</strong>
          <p class="small muted">Bản thu tối đa 30 giây, chỉ lưu tạm trong RAM của trang. Không gửi lên máy chủ.</p>
          <audio data-recording controls hidden aria-label="Nghe lại bản thu của bạn"></audio>
        </div>
        <div class="row studio-actions">
          <button type="button" class="btn primary" data-record>${icon("mic")} Thu âm</button>
          <button type="button" class="btn" data-stop disabled>Dừng</button>
          <button type="button" class="btn" data-reset disabled>Xóa bản thu</button>
        </div>
        <div class="studio-mark">
          <p class="small muted">Chỉ đánh dấu khi bạn đã nghe lại và tự thấy rõ hơn. Hoạt động này không được tính như điểm phát âm.</p>
          <button type="button" class="btn soft" data-mark ${doneToday ? "disabled" : ""}>${doneToday ? "Đã luyện hôm nay" : "Đánh dấu đã luyện"}</button>
        </div>
        <details class="studio-details"><summary>Không có microphone?</summary><p>Nghe từ và câu mẫu, đọc to theo nhịp, sau đó so sánh với IPA. Bạn vẫn có thể đánh dấu đã luyện thủ công.</p></details>
      </div>`;
    const audio = $("[data-recording]", host);
    const stateEl = $("[data-recorder-state]", host);
    const orb = $("[data-mic-orb]", host);
    const labels = {
      idle: "Sẵn sàng thu âm",
      requesting: "Đang xin quyền microphone…",
      recording: "Đang thu âm",
      stopping: "Đang hoàn tất bản thu…",
      ready: "Đã thu xong — nghe lại và tự đối chiếu",
      error: "Không thu được âm thanh",
    };
    function draw(snapshot) {
      if (!stateEl.isConnected) return;
      const busyState = ["requesting", "recording", "stopping"].includes(
        snapshot.state,
      );
      stateEl.textContent = `${labels[snapshot.state] || "Sẵn sàng"} · ${Math.min(30, Math.floor(snapshot.elapsedMs / 1000))}/30 giây${snapshot.error ? ` · ${snapshot.error.message}` : ""}`;
      orb.classList.toggle("is-recording", snapshot.state === "recording");
      $("[data-record]", host).disabled = busyState;
      // Giọng mẫu phát lúc đang thu sẽ lẫn vào bản thu của người học.
      $$("[data-say-word],[data-say-sentence]", host).forEach((b) => (b.disabled = busyState));
      $("[data-record]", host).innerHTML =
        snapshot.url ? `${icon("mic")} Thu lại` : `${icon("mic")} Thu âm`;
      $("[data-stop]", host).disabled = !["requesting", "recording"].includes(
        snapshot.state,
      );
      $("[data-reset]", host).disabled = busyState || !snapshot.url;
      audio.hidden = busyState || !snapshot.url;
      if (snapshot.url && audio.getAttribute("src") !== snapshot.url) {
        audio.pause();
        audio.src = snapshot.url;
      } else if (!snapshot.url && audio.hasAttribute("src")) {
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
      }
    }
    const instance = createSentenceRecorder({ onChange: draw });
    recorder = instance;
    draw(instance.getState());
    $("[data-say-word]", host).onclick = () => speak(card.word);
    $("[data-say-sentence]", host).onclick = () => speak(card.example || card.example_en);
    $("[data-record]", host).onclick = () => {
      if (["requesting", "recording", "stopping"].includes(instance.getState().state))
        return;
      globalThis.speechSynthesis?.cancel();
      audio.pause();
      void instance.start();
    };
    $("[data-stop]", host).onclick = () => void instance.stop();
    $("[data-reset]", host).onclick = () => {
      audio.pause();
      instance.reset();
    };
    audio.onplay = () => {
      if (["requesting", "recording", "stopping"].includes(instance.getState().state))
        audio.pause();
    };
    $("[data-mark]", host).onclick = (event) =>
      busy(event.currentTarget, async () => {
        const date = dayOf(new Date());
        await api.transaction((current, put) => {
          const exists = current.progressLogs.some(
            (log) =>
              log.studentId === user.id &&
              log.kind === "pronunciation" &&
              log.resourceId === card.id &&
              log.date === date,
          );
          if (exists) return;
          put("progressLogs", {
            studentId: user.id,
            kind: "pronunciation",
            resourceId: card.id,
            eventId: `word-ipa:${date}:${card.id}`,
            minutes: 1,
            date,
            status: "completed",
          });
        });
        doneIds.add(card.id);
        updateDone();
        renderOverview();
        renderList();
        renderStudio();
        refreshGamify();
        toast("Đã ghi nhận lượt tự luyện phát âm. Không tạo điểm phát âm.");
      });
  }

  $("#pronounce-search").oninput = ()=>{
    const rows=visibleWords();
    if(!rows.includes(selected)){selected=rows[0]||null;renderStudio()}
    renderList();
  };
  $("#pronounce-level").onchange = () => {
    const rows = visibleWords();
    if (!selected || !rows.some((card) => card.id === selected.id)) {
      selected = rows[0] || null;
      renderStudio();
    }
    renderList();
  };
  $("#pronounce-type").onchange = () => {
    const rows = visibleWords();
    if (!selected || !rows.some((card) => card.id === selected.id)) {
      selected = rows[0] || null;
      renderStudio();
    }
    renderList();
  };
  cleanup(() => {
    disposeCourse();
    globalThis.speechSynthesis?.cancel();
    recorder?.dispose();
    recorder = null;
  });
  renderOverview();
  renderList();
  renderStudio();
}
