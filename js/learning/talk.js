import { dayKey } from "../domain/week.js";
import {recordPanel} from "./pronunciation-audio.js";
import {coachPanel} from "../services/coach.js";
import {mountTutor} from "./tutor.js";
import {providerName,sharedBackend} from "../services/shared-backend.js";
import {
  $,
  $$,
  esc,
  heading,
  empty,
  toast,
  busy,
  icon,
  speak,
  searchable,
} from "../ui.js";



function buildScenarios(db) {
  const cardsOf = (setId) =>
    (db.flashcards || [])
      .filter(
        (card) =>
          card.setId === setId &&
          (card.publicationStatus || "active") === "active",
      )
      .slice(0, 3);
  const featuredCards = cardsOf(
    db.vocabSets.find((set) => set.topicId === 101 && set.status === "active")?.id,
  );
  const featured = {
    id: "demo-neighbor",
    resourceId: 900,
    title: "Làm quen hàng xóm mới",
    level: "A2",
    context:
      "Bạn vừa chuyển đến chung cư và gặp hàng xóm ở hành lang. Hãy chào hỏi và làm quen.",
    tasks: [
      "Chào và nói tên của bạn",
      "Nói bạn đến từ đâu",
      "Hỏi hàng xóm một câu về tòa nhà",
    ],
    cards: featuredCards,
  };
  const fromTopics = (db.topics || [])
    .filter((topic) => topic.status === "active")
    .map((topic) => {
      const set = (db.vocabSets || []).find(
        (item) => item.topicId === topic.id && item.status === "active",
      );
      const cards = cardsOf(set?.id);
      return {
        id: `topic-${topic.id}`,
        resourceId: topic.id,
        title: topic.name,
        level: topic.level,
        context: topic.description,
        tasks: cards.length
          ? cards.map(
              (card) =>
                `Dùng “${card.word}” trong một câu hỏi hoặc câu trả lời.`,
            )
          : ["Kể một tình huống quen thuộc trong chủ đề này."],
        cards,
      };
    });
  return [featured, ...fromTopics];
}

export function talk({ api, user, cleanup }) {
  const plans = buildScenarios(api.snapshot());
  let selected = null, release=()=>{};
  // Giữ bộ lọc và câu đang gõ của từng kịch bản khi người học đổi qua lại.
  const filter = { query: "", level: "" }, answers = new Map();
  cleanup(()=>release());

  function scenarioLogs(scenario) {
    return (api.snapshot().progressLogs || []).filter(
      (log) =>
        log.studentId === user.id &&
        log.kind === "speaking" &&
        log.resourceId === scenario.resourceId,
    );
  }

  function showLibrary() {
    release();
    selected = null;
    speechSynthesis.cancel();
    $("#content").innerHTML =
      heading(
        "Nói tiếng Anh theo tình huống",
        "Chọn một kịch bản demo, nghe câu mẫu và tự luyện nói theo gợi ý.",
        `<span class="badge gray">${plans.length} kịch bản demo</span>`,
        "Talk with LinguaFlow",
      ) +
      `<div class="talk-library">
        <section class="talk-hero card">
          <div class="talk-hero-copy">
            <p class="eyebrow">Luyện nói theo tình huống</p>
            <h2>Nghe mẫu, thu âm và luyện phản xạ</h2>
            <p>Chọn kịch bản để luyện từng lượt. Bạn quyết định khi nào gửi bản thu hoặc câu trả lời.</p>
            <span class="badge">${esc(providerName||"Luyện tập trên thiết bị")}</span>
          </div>
          <div class="talk-hero-note">
            <strong>Kịch bản demo</strong>
            <p class="small muted">Tiêu đề, mô tả và câu mẫu lấy từ chủ đề, thẻ từ đã có trong dữ liệu mẫu. Đây không phải bài kiểm tra nói.</p>
          </div>
        </section>
        <div class="toolbar talk-toolbar">
          <label class="sr-only" for="talk-search">Tìm kịch bản</label>
          <input id="talk-search" type="search" placeholder="Tìm kịch bản hoặc chủ đề…" autocomplete="off">
          <label class="sr-only" for="talk-level">Lọc cấp độ</label>
          <select id="talk-level"><option value="">Mọi cấp độ</option>${["A2", "B1", "B2", "C1"].map((level) => `<option value="${level}">${level}</option>`).join("")}</select>
        </div>
        <div class="talk-grid" id="talk-grid" aria-live="polite"></div>
        <p class="talk-footnote small muted">Kịch bản và câu mẫu được đánh dấu demo để nhóm kiểm chứng trước khi dùng cho đánh giá thật.</p>
      </div>`;

    function renderGrid() {
      filter.query = $("#talk-search").value;
      const query = searchable(filter.query);
      const level = filter.level = $("#talk-level").value;
      const rows = plans.filter(
        (plan) =>
          (!level || plan.level === level) &&
          (!query ||
            searchable(`${plan.title} ${plan.context}`).includes(query)),
      );
      $("#talk-grid").innerHTML = rows.length
        ? rows
            .map(
              (plan) => `<article class="talk-card">
                <div class="talk-card-media" aria-hidden="true"><span>${esc(plan.level)}</span>${icon("mic")}</div>
                <div class="row between"><span class="badge">${esc(plan.level)}</span><span class="badge gray">Demo</span></div>
                <h3>${esc(plan.title)}</h3>
                <p>${esc(plan.context)}</p>
                <div class="talk-card-foot"><span class="small muted">${plan.cards.length} câu mẫu · ~5 phút ước tính</span><button class="btn sm primary" type="button" data-open="${plan.id}">Mở kịch bản</button></div>
              </article>`,
            )
            .join("")
        : empty("Không có kịch bản phù hợp", "Thử bỏ bộ lọc hoặc tìm bằng mô tả khác.");
      $$("[data-open]").forEach((button) => {
        button.onclick = () =>
          showSession(plans.find((plan) => plan.id === button.dataset.open));
      });
    }
    $("#talk-search").value = filter.query;
    $("#talk-level").value = filter.level;
    $("#talk-search").oninput = renderGrid;
    $("#talk-level").onchange = renderGrid;
    renderGrid();
  }

  function showSession(plan) {
    release();
    if (!plan) return showLibrary();
    selected = plan;
    speechSynthesis.cancel();
    const logs = scenarioLogs(plan);
    const today = dayKey(Date.now());
    const practicedToday = logs.some((log) => log.date === today);
    $("#content").innerHTML = `<div class="talk-page">
      <nav class="talk-breadcrumb" aria-label="Đường dẫn">
        <button class="btn sm" type="button" data-back>${icon("arrow-left")} Thư viện kịch bản</button>
        <span aria-hidden="true">/</span>
        <strong>${esc(plan.title)}</strong>
      </nav>
      <div class="talk-heading">
        <div>
          <p class="talk-meta">${esc(plan.level)} · Luyện tập · ~5 phút ước tính · ${logs.length} lượt đã lưu</p>
          <h1>${esc(plan.title)}</h1>
          <p class="talk-context">${esc(plan.context)}</p>
        </div>
        <div class="talk-modes" role="group" aria-label="Chế độ luyện nói">
          <button class="btn primary sm" type="button" aria-pressed="true">Nói theo lượt</button>

          <button class="btn sm" type="button" data-back>Đổi kịch bản</button>
        </div>
      </div>
      <div class="talk-banner" role="note">Luyện từng lượt. Không tự nộp bản ghi hoặc ghi điểm.</div>
      <div class="talk-workspace">
        <section class="card talk-stage-card" aria-label="Khung luyện nói mô phỏng">
          <div class="talk-scene-head">
            <div class="talk-ai">
              <span class="avatar talk-ai-avatar">AI</span>
              <div>
                <strong>Lumi · ${esc(plan.title)}</strong>
                <small>${esc(plan.context)}</small>
              </div>
            </div>
            <div class="row talk-scene-tools">
              <span class="talk-status"><i aria-hidden="true"></i>${esc(providerName||"Tự luyện")}</span>
              <span class="badge gray">Bản demo</span>
            </div>
          </div>
          <section class="stack" id="talk-recorder"></section>
          <label>Câu trả lời của bạn<textarea id="talk-answer" maxlength="1200" placeholder="Gõ câu trả lời hoặc dùng lời nhận dạng"></textarea></label>
          <div id="talk-coach"></div>
          <div id="talk-tutor"></div>
          <section class="talk-samples">
            <div class="row between"><h3>Câu mẫu để luyện</h3><span class="badge gray">${plan.cards.length} câu</span></div>
            ${
              plan.cards.length
                ? `<ul>${plan.cards
                    .map(
                      (card, index) => `<li>
                        <div><strong lang="en">${esc((card.example || card.example_en))}</strong><small>${esc(card.example_vi)}</small></div>
                        <button class="btn sm" type="button" data-say-index="${index}">${icon("volume")} Nghe mẫu</button>
                      </li>`,
                    )
                    .join("")}</ul>`
                : `<p class="small muted">Kịch bản này chưa có câu mẫu khớp với bộ thẻ hiện tại. Hãy dùng danh sách việc cần làm bên phải.</p>`
            }
            <p class="small muted">Đọc to theo câu mẫu, sau đó tự đối chiếu.</p>
          </section>
          <div class="talk-foot">

            <div class="talk-wave" aria-hidden="true">
              ${Array.from({ length: 28 }, (_, i) => `<i style="height:${8 + ((i * 7) % 13)}px"></i>`).join("")}
            </div>
            <button class="btn primary" type="button" id="talk-mark" ${practicedToday ? "disabled" : ""}>${practicedToday ? "Đã luyện hôm nay" : "Đánh dấu đã luyện"}</button>
          </div>
        </section>
        <aside class="stack talk-side">
          <figure class="talk-photo">
            <svg viewBox="0 0 480 240" role="img" aria-label="Minh họa hành lang chung cư">
              <defs>
                <linearGradient id="talk-sky" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stop-color="#1a5fe0" />
                  <stop offset="1" stop-color="#0c3b91" />
                </linearGradient>
              </defs>
              <rect width="480" height="240" fill="url(#talk-sky)" />
              <rect x="0" y="150" width="480" height="90" fill="#0a2f74" opacity=".65" />
              <g fill="#ffffff" opacity=".85">
                <rect x="34" y="34" width="56" height="46" rx="4" opacity=".28" />
                <rect x="106" y="34" width="56" height="46" rx="4" opacity=".16" />
                <rect x="178" y="34" width="56" height="46" rx="4" opacity=".32" />
                <rect x="250" y="34" width="56" height="46" rx="4" opacity=".16" />
                <rect x="322" y="34" width="56" height="46" rx="4" opacity=".28" />
                <rect x="394" y="34" width="52" height="46" rx="4" opacity=".14" />
                <rect x="66" y="96" width="56" height="46" rx="4" opacity=".14" />
                <rect x="138" y="96" width="56" height="46" rx="4" opacity=".26" />
                <rect x="210" y="96" width="56" height="46" rx="4" opacity=".14" />
                <rect x="282" y="96" width="56" height="46" rx="4" opacity=".3" />
                <rect x="354" y="96" width="56" height="46" rx="4" opacity=".16" />
              </g>
              <path d="M0 196h480v44H0z" fill="#07265f" opacity=".8" />
              <path d="M40 196h400" stroke="#8fb4ff" stroke-width="2" opacity=".45" />
            </svg>
            <figcaption>Ảnh minh họa nội bộ · Không dùng hình ảnh Studee</figcaption>
          </figure>
          <section class="card talk-task">
            <h3>Việc cần làm</h3>
            <ul>${plan.tasks.map((task) => `<li>${esc(task)}</li>`).join("")}</ul>
          </section>
          <section class="card talk-hint">
            <h3>Gợi ý khi bí</h3>
            <p>Đọc câu mẫu hai lần, gạch chân từ khóa rồi nói lại bằng lời của bạn.</p>
          </section>
          <section class="card talk-fix">
            <h3>Tự đối chiếu</h3>
            <p>Bản mô phỏng không chấm lỗi. Ghi lại câu bạn thấy khó và hỏi giảng viên hoặc dùng phần Luyện phát âm để nghe lại IPA.</p>
          </section>
        </aside>
      </div>
    </div>`;

    if(sharedBackend)mountTutor($("#talk-tutor"),plan);

    const answer=$("#talk-answer");
    const reset=coachPanel($("#talk-coach"),{task:"chat",
      read:()=>answer.value.trim()?plan.title+" · "+answer.value.trim():"",
      format:r=>r.reply+" · "+r.hint});
    answer.value=answers.get(plan.id)||"";
    answer.oninput=reset;
    const dispose=recordPanel($("#talk-recorder"),{member:sharedBackend,
      clear:reset,stopSample:()=>speechSynthesis.cancel(),
      compare:text=>{if(!answer.value||confirm("Thay câu đang viết bằng lời vừa đối chiếu?")){answer.value=text;reset()}}
    });
    release=()=>{answers.set(plan.id,answer.value);dispose();reset();release=()=>{}};
    $$("[data-back]").forEach((button) => (button.onclick = showLibrary));
    $$("[data-say-index]").forEach((button) => {
      button.onclick = () => {
        const card = plan.cards[Number(button.dataset.sayIndex)];
        if (card) speak((card.example || card.example_en));
      };
    });
    $("#talk-mark").onclick = async (event) => {
      const mark = event.currentTarget;
      let saved = false;
      await busy(mark, async () => {
        await api.save("progressLogs", {
          studentId: user.id,
          kind: "speaking",
          resourceId: plan.resourceId,
          minutes: 5,
          date: today,
          status: "completed",
        });
        toast(
          "Đã lưu lượt tự luyện nói (ước tính 5 phút). Đây không phải điểm nói.",
        );
        // Chỉ đổi nút và số lượt, vẽ lại cả trang sẽ xóa câu trả lời và bản thu đang có.
        saved = true;
        if (!mark.isConnected) return; // Đã đổi kịch bản trong lúc lưu.
        mark.textContent = "Đã luyện hôm nay";
        $(".talk-meta").textContent = $(".talk-meta").textContent.replace(/\d+ lượt đã lưu/, `${scenarioLogs(plan).length} lượt đã lưu`);
      });
      mark.disabled = saved;
    };
  }

  cleanup(() => speechSynthesis.cancel());
  showLibrary();
}
