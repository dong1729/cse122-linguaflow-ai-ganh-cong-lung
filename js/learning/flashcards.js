import {
  $,
  $$,
  esc,
  options,
  empty,
  toast,
  textarea,
  celebrate,
  icon,
  searchable,
  dateTime,
} from "../ui.js";
import { skillArt, skillBanner, topicCover } from "../components/learning-art.js";
import { flashcardFace } from "../components/learning-views.js";
import {
  schedule,
  reviewQueue,
  RATINGS,
  summarizeSrs,
  cardProgressTag,
  buildQuizChoices,
  checkTypedRecall,
  maskWordHint,
} from "../domain/srs.js";
import { sense,uniqueCards,projected,rateCard } from "../domain/review-hub.js";
import { draftVocabulary } from "../domain/ai-mock.js";
import { mountAI } from "../components/ai-panel.js";
import { mountPlayer } from "../components/player.js";
import { refreshGamify } from "../components/gamify.js";

const WAV_WORDS = new Set([
  "routine",
  "deadline",
  "destination",
  "collaborate",
  "sustainable",
  "hypothesis",
  "curious",
  "habit",
]);

export function flashcards(ctx) {
  const { api, user, cleanup } = ctx,
    root = $("#content");
  let currentKey=null, currentDate=null, currentId = null,
    back = false,
    studyMode = "flip",
    quizPicked = null,
    typeDraft = "",
    typeResult = null,
    typeHinted = false,
    sessionRated = 0,
    player,
    working = false;

  const round = new Map();
  const initialSet = new URLSearchParams(location.search).get("set") || "";
  const planIds = new URLSearchParams(location.search)
    .get("cards")
    ?.split(",")
    .map(Number)
    .filter(Number.isFinite);

  const personalCards = (db) =>
    (db.personalWords || [])
      .filter((w) => w.studentId === user.id)
      .map((w) => ({
        ...w,
        isPersonal: true,
        meaning: w.meaning || "",
        example: w.example || "",
        phonetic: w.phonetic || "",
        type: "personal",
        level: "Cá nhân",
      }));

  const activeDeckCards = (db) =>
    (db.flashcards || []).filter(
      (c) =>
        c.status === "active" &&
        db.vocabSets.some((s) => s.id === c.setId && s.status === "active"),
    );

  function renderScaffold() {
    const db = projected(api.snapshot(),user.id);
    const sets = db.vocabSets.filter((s) => s.status === "active");
    const personalCount = personalCards(db).length;
    root.innerHTML =
      skillBanner({
        skill: "flashcards",
        label: "Từ vựng SRS",
        title: "Học đúng lúc, nhớ lâu hơn",
        description: "Chọn bộ từ, lật thẻ và đánh giá mức ghi nhớ để lên lịch ôn tiếp.",
        detail: "Space để lật thẻ · Phím 1–4 để đánh giá",
      }) +
      // Thẻ học đứng ngay dưới bộ lọc; số liệu và danh sách bộ từ xem sau.
      `<div class="toolbar">
        <input id="fc-search" aria-label="Tìm từ" placeholder="Tìm từ hoặc nghĩa…">
        <select id="fc-set" aria-label="Bộ từ">
          <option value="">Tất cả bộ từ</option>
          ${options(sets)}
          <option value="personal">Từ cá nhân đã lưu (${personalCount})</option>
        </select>
        <select id="fc-mode" aria-label="Lịch ôn">
          <option value="due">Đến hạn & từ mới</option>
          <option value="review">Cần ôn</option>
          <option value="all">Tất cả thẻ</option>
        </select>
      </div>
      <div class="study-layout">
        <div class="stack">
          <section class="card" id="fc-study"></section>
          <section class="card" aria-labelledby="fc-decks-title">
            <h2 id="fc-decks-title">Tiến độ và bộ từ</h2>
            <div class="srs-summary" id="fc-srs-bar" aria-live="polite"></div>
            <div class="srs-deck-pills" id="fc-decks" role="group" aria-label="Chọn nhanh bộ từ"></div>
          </section>
        </div>
        <aside class="stack">
          <section class="card">
            <h2>Nghe phát âm</h2>
            <label>Giọng đọc<select id="fc-voice"><option value="en-US">English · US</option><option value="en-GB">English · UK</option></select></label>
            <div id="fc-player"></div>
          </section>
          <section class="card">
            <label>Ngữ cảnh ví dụ<select id="fc-context"><option value="study">Học tập</option><option value="work">Công việc</option></select></label>
            <div id="fc-ai"></div>
          </section>
          <section class="card">
            <div class="card-head"><h2>Từ lưu từ transcript & từ điển</h2><button type="button" class="btn sm" id="fc-open-personal-deck">Ôn tất cả</button></div>
            <div id="personal-list"></div>
          </section>
        </aside>
      </div>`;
    $("#fc-set").value = initialSet;
    // Bộ từ trong đường dẫn đã gỡ: quay về "Tất cả bộ từ" thay vì để ô chọn trống.
    if ($("#fc-set").selectedIndex < 0) {
      $("#fc-set").value = "";
      toast("Bộ từ này không còn mở. Đang hiện tất cả bộ từ.");
    }
    // Thẻ trong gói ôn có thể đã hẹn ngày mai (mức Khó), nên không lọc theo lịch đến hạn.
    if(initialSet==="personal"||planIds?.length)$("#fc-mode").value="all";
  }

  function resetCardExercise() {
    back = false;
    quizPicked = null;
    typeDraft = "";
    typeResult = null;
    typeHinted = false;
  }

  function pool() {
    const db = projected(api.snapshot(),user.id),
      term = searchable($("#fc-search").value),
      selectedSet = $("#fc-set").value,
      mode = $("#fc-mode").value;

    if (selectedSet === "personal") {
      const pCards = personalCards(db).filter((c) =>
        searchable(`${c.word} ${c.meaning}`).includes(term),
      );
      const pseudoReviews = pCards.map((c) => ({ ...c, cardId: c.id }));
      return reviewQueue(
        pCards,
        pseudoReviews,
        user.id,
        new Date(),
        mode === "due",
      ).filter((c) => mode !== "review" || c.status === "review");
    }

    const cards = activeDeckCards(db).filter(
      (c) =>
        (!selectedSet || c.setId === Number(selectedSet)) &&
        (!planIds?.length || planIds.includes(c.id)) &&
        searchable(`${c.word} ${c.meaning}`).includes(term),
    );
    return reviewQueue(
      uniqueCards(cards),
      db.cardReviews,
      user.id,
      new Date(),
      mode === "due",
    ).filter(
      (c) =>
        mode !== "review" ||
        db.cardReviews.some(
          (r) =>
            r.studentId === user.id &&
            r.cardId === c.id &&
            r.status === "review",
        ),
    );
  }

  function renderOverviewAndDecks() {
    const db = projected(api.snapshot(),user.id);
    const allCards = activeDeckCards(db);
    const overall = summarizeSrs(uniqueCards(allCards), db.cardReviews, user.id);
    const pCards = personalCards(db);
    $("#fc-srs-bar").innerHTML = `<div class="srs-metrics">
        <div class="srs-metric"><strong>${overall.dueCount}</strong><span>Đến hạn hôm nay</span></div>
        <div class="srs-metric"><strong>${overall.newCount}</strong><span>Từ mới</span></div>
        <div class="srs-metric"><strong>${overall.learningCount + overall.reviewCount}</strong><span>Đang ôn</span></div>
        <div class="srs-metric"><strong>${overall.masteredCount}/${overall.total}</strong><span>Thành thạo (≥7 ngày)</span></div>
        <div class="srs-metric"><strong>${pCards.length}</strong><span>Từ cá nhân</span></div>
      </div>
      <div class="srs-session-meta">
        <span class="badge ${sessionRated ? "green" : "gray"}">Phiên này: ${sessionRated} thẻ đã ôn</span>
        ${planIds?.length ? `<span class="badge amber">Đang lọc theo gói ôn (${planIds.length} thẻ)</span>` : ""}
      </div>`;

    const selectedSet = $("#fc-set").value;
    const sets = db.vocabSets.filter((s) => s.status === "active");
    const deckButtons = [
      `<button type="button" class="deck-pill ${selectedSet === "" ? "active" : ""}" data-deck-pick="" aria-pressed="${selectedSet === ""}">
        <strong>Tất cả</strong><span>${overall.dueCount} đến hạn</span>
      </button>`,
      ...sets.map((s) => {
        const setCards = allCards.filter((c) => c.setId === s.id);
        const sum = summarizeSrs(uniqueCards(setCards), db.cardReviews, user.id);
        return `<button type="button" class="deck-pill ${selectedSet === String(s.id) ? "active" : ""}" data-deck-pick="${s.id}" aria-pressed="${selectedSet === String(s.id)}">
          ${topicCover(s.topicId) || skillArt("flashcards")}
          <strong>${esc(s.level)} · ${esc(s.title)}</strong>
          <span>${sum.masteredCount}/${sum.total} nhớ · ${sum.dueCount} đến hạn</span>
        </button>`;
      }),
      `<button type="button" class="deck-pill ${selectedSet === "personal" ? "active" : ""}" data-deck-pick="personal" aria-pressed="${selectedSet === "personal"}">
        <strong>Từ cá nhân</strong><span>${pCards.length} từ đã lưu</span>
      </button>`,
    ];
    $("#fc-decks").innerHTML = deckButtons.join("");
    $$("[data-deck-pick]", $("#fc-decks")).forEach((btn) => {
      btn.onclick = () => {
        $("#fc-set").value = btn.dataset.deckPick;
        currentId = null;
        resetCardExercise();
        show();
        $(".toolbar", root).scrollIntoView({ block: "start" });
      };
    });

    const personalOpt = $('#fc-set option[value="personal"]');
    if (personalOpt) personalOpt.textContent = `Từ cá nhân đã lưu (${pCards.length})`;
  }

  function renderStageMarkup(card, review, cards, index, db) {
    const tag = cardProgressTag(review);
    const setObj = !card.isPersonal
      ? db.vocabSets.find((s) => s.id === card.setId)
      : null;
    const sourceBadge = card.isPersonal
      ? `<span class="badge amber">Từ cá nhân</span>`
      : `<span class="badge gray">${esc(setObj?.level || "B1")} · ${esc(setObj?.title || "Bộ từ")}</span>`;

    const modeTabs = `<div class="srs-mode-tabs" role="tablist" aria-label="Chế độ ôn thẻ">
      ${[
        ["flip", "Lật thẻ SRS"],
        ["quiz", "Trắc nghiệm nhanh"],
        ["type", "Gõ nhớ từ"],
      ]
        .map(
          ([id, label]) =>
            `<button type="button" role="tab" aria-selected="${studyMode === id}" class="btn sm ${studyMode === id ? "primary" : ""}" data-fc-study-mode="${id}">${label}</button>`,
        )
        .join("")}
    </div>`;

    let stage = "";
    if (studyMode === "flip") {
      stage = `<button class="flashcard" id="flip" style="width:100%" aria-label="Lật flashcard">${flashcardFace(card, back)}</button>
        ${
          back && (card.common_mistake || card.synonyms?.length)
            ? `<div class="fc-card-notes">
                ${card.synonyms?.length ? `<p class="small"><strong>Gần nghĩa:</strong> ${esc(card.synonyms.join(", "))}</p>` : ""}
                ${card.common_mistake ? `<p class="small"><strong>Lưu ý lỗi hay gặp:</strong> ${esc(card.common_mistake)}</p>` : ""}
              </div>`
            : ""
        }`;
    } else if (studyMode === "quiz") {
      const distractorPool = [
        ...activeDeckCards(db),
        ...personalCards(db),
      ].filter((c) => !(c.id === card.id && Boolean(c.isPersonal) === Boolean(card.isPersonal)));
      const { choices, answerIndex } = buildQuizChoices(card, distractorPool, 4);
      if (choices.length < 2) {
        stage = `<div class="note">Cần ít nhất 2 thẻ có nghĩa để tạo trắc nghiệm. Hãy chuyển sang <strong>Lật thẻ SRS</strong> hoặc thêm từ cá nhân.</div>`;
      } else {
        stage = `<div class="fc-exercise-box">
          <p class="eyebrow">Chọn nghĩa đúng cho từ</p>
          <h2 class="fc-exercise-word" lang="en">${esc(card.word)}</h2>
          ${card.phonetic ? `<p class="studio-ipa">${esc(card.phonetic)}</p>` : ""}
          <div class="fc-quiz-grid">
            ${choices
              .map((opt, idx) => {
                const stateCls =
                  quizPicked === null
                    ? ""
                    : idx === answerIndex
                      ? "correct"
                      : idx === quizPicked
                        ? "incorrect"
                        : "";
                return `<button type="button" class="fc-quiz-opt ${stateCls}" data-fc-opt="${idx}" ${quizPicked !== null ? "disabled" : ""}>
                  <strong>${String.fromCharCode(65 + idx)}.</strong> <span>${esc(opt)}</span>
                </button>`;
              })
              .join("")}
          </div>
          ${
            quizPicked !== null
              ? `<div class="${quizPicked === answerIndex ? "correct" : "incorrect"} mt">
                  <strong>${quizPicked === answerIndex ? "Chính xác!" : "Chưa khớp"}</strong>
                  <p>${esc(card.word)} — ${esc(card.meaning)}${card.example ? ` · “${esc(card.example)}”` : ""}</p>
                </div>`
              : ""
          }
        </div>`;
      }
    } else {
      const hintLine = typeHinted ? maskWordHint(card.word) : "";
      const maskedExample = card.example
        ? card.example.replace(
            new RegExp(card.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "ig"),
            "_____",
          )
        : "";
      stage = `<div class="fc-exercise-box">
        <p class="eyebrow">Nhớ lại & gõ từ tiếng Anh</p>
        <h2 class="fc-exercise-meaning">${esc(card.meaning || "Chưa có nghĩa")}</h2>
        <p class="small muted">${esc(card.type || "word")}${card.phonetic ? ` · ${esc(card.phonetic)}` : ""}</p>
        ${maskedExample ? `<p class="fc-masked-ex" lang="en">“${esc(maskedExample)}”</p>` : ""}
        <div class="fc-type-row">
          <label class="sr-only" for="fc-type-input">Nhập từ tiếng Anh</label>
          <input id="fc-type-input" autocomplete="off" spellcheck="false" maxlength="80" placeholder="Gõ từ tiếng Anh tương ứng…" value="${esc(typeDraft)}" ${typeResult ? "disabled" : ""}>
          ${
            typeResult
              ? `<button type="button" class="btn" id="fc-type-retry">Thử lại</button>`
              : `<button type="button" class="btn primary" id="fc-type-check">Kiểm tra</button><button type="button" class="btn" id="fc-type-hint">Gợi ý</button>`
          }
        </div>
        ${hintLine && !typeResult ? `<p class="small muted mt">Gợi ý chữ đầu: <code>${esc(hintLine)}</code></p>` : ""}
        ${
          typeResult
            ? `<div class="${typeResult.correct ? "correct" : "incorrect"} mt">
                <strong>${typeResult.correct ? "Chính xác!" : `Đáp án đúng: ${esc(typeResult.expected)}`}</strong>
                ${card.example ? `<p lang="en">“${esc(card.example)}”</p>` : ""}
              </div>`
            : ""
        }
      </div>`;
    }

    return `<div class="row between">
        <div class="row">${sourceBadge}<span class="badge ${tag.tone}">${esc(tag.label)}</span><span class="badge gray">${cards.length} thẻ trong lượt</span></div>
        ${studyMode === "type" && !typeResult ? "" : `<button type="button" class="btn sm" id="fc-speak">${icon("volume")} Nghe</button>`}
      </div>
      ${modeTabs}
      ${stage}
      <p class="center small muted">${studyMode === "flip" && !back ? "Lật thẻ, rồi chọn mức ghi nhớ để lên lịch ôn." : "Bạn nhớ từ này đến mức nào?"}${review?.nextReviewAt ? ` Lịch hiện tại: ${dateTime(review.nextReviewAt)}.` : ""}</p>
      <div class="rating-grid">${RATINGS.map((r, i) => {
        const next = schedule(review || {}, r);
        return `<button class="btn rating ${r}" data-rating="${r}" ${studyMode==="flip"&&!back?"disabled":""}><strong>${i + 1} · ${["Quên","Khó","Nhớ","Dễ"][i]}</strong><small>${r === "again" ? "10 phút" : `${next.intervalDays.toLocaleString("vi-VN")} ngày`}</small></button>`;
      }).join("")}</div>
      <div class="row between mt">
        <button class="btn" id="fc-prev" ${index === 0 ? "disabled" : ""}>Thẻ trước</button>
        <span>${index + 1}/${cards.length}</span>
        <button class="btn" id="fc-next" ${index === cards.length - 1 ? "disabled" : ""}>Thẻ tiếp</button>
      </div>`;
  }

  function show() {
    // Gõ ở ô tìm kiếm cũng vẽ lại thẻ, khi đó không kéo con trỏ sang chỗ khác.
    const searching = document.activeElement === $("#fc-search");
    player?.dispose();
    renderOverviewAndDecks();
    const db = projected(api.snapshot(),user.id),
      queue = pool();
    const remaining=queue.filter(c=>!round.has(sense(c)));
    const cards=remaining;
    if(round.size>=5 || (!remaining.length&&round.size)){
      currentId=null;
      const upcoming=[...db.cardReviews.map(r=>({...db.flashcards.find(c=>c.id===r.cardId),...r})),...db.personalWords]
        .filter(r=>round.has(sense(r))&&r.nextReviewAt).map(r=>Date.parse(r.nextReviewAt)).filter(Number.isFinite);
      const date=upcoming.length?dateTime(Math.min(...upcoming)):"Đang cập nhật";
      const learned=[...round.values()].filter(x=>x==="good"||x==="easy").length;
      $("#fc-study").innerHTML=`<section class="card" tabindex="-1" id="round-recap"><p class="eyebrow">Tổng kết lượt ôn</p><h2>Đã ôn ${round.size} thẻ</h2><p>${learned} thẻ đã nhớ · ${round.size-learned} thẻ cần luyện thêm</p><p>Ôn tiếp sớm nhất · ${esc(date)}</p><button class="btn primary" id="round-next">Tiếp tục ôn</button> <a class="btn" href="student-dashboard.html">Hôm nay</a></section>`;
      $("#fc-player").replaceChildren();
      $("#fc-ai").replaceChildren();
      $("#round-next").onclick=()=>{round.clear();sessionRated=0;show()};
      if (!searching) $("#round-recap").focus();
      renderPersonal();
      return;
    }
    if (!cards.length) {
      currentId = null;
      $("#fc-study").innerHTML = empty(
        "Đã xong lượt ôn hiện tại",
        $("#fc-set").value === "personal"
          ? "Chưa có từ cá nhân phù hợp hoặc đã ôn hết lịch. Hãy tra thêm từ ở Luyện nghe/Video/Từ điển hoặc chọn “Tất cả thẻ”."
          : "Chọn “Tất cả thẻ” để tiếp tục, hoặc chọn bộ từ khác ở phía trên.",
      );
      $("#fc-player").innerHTML = "";
      $("#fc-ai").innerHTML = empty("Chọn một thẻ để xem ngữ cảnh", "Câu ví dụ của thẻ đang học sẽ hiện ở đây.");
      renderPersonal();
      return;
    }
    const card = remaining.find((c) => c.id === currentId) || remaining[0];
    currentId = card.id;
    const review = card.isPersonal
        ? card
        : db.cardReviews.find(
            (r) => r.studentId === user.id && r.cardId === card.id,
          ),
      index = cards.indexOf(card);

    currentDate=review?.reviewedAt||null;
    currentKey=sense(card);
    $("#fc-study").innerHTML = renderStageMarkup(card, review, cards, index, db)+
      `<div class="row mt">
       <a class="btn sm" data-memory-link href="student-personal-learning.html?deck=${card.isPersonal?"personal":Number(card.setId)}#/flashcards">Hộp ghi nhớ</a>
       <a class="btn sm" href="student-dictionary.html?word=${encodeURIComponent(card.word)}">Tra từ này</a></div>`;

    $$("[data-fc-study-mode]", $("#fc-study")).forEach((btn) => {
      btn.onclick = () => {
        studyMode = btn.dataset.fcStudyMode;
        resetCardExercise();
        show();
      };
    });

    const flipBtn = $("#flip");
    if (flipBtn) {
      flipBtn.onclick = () => {
        if(working)return;
        const restoreFocus = document.activeElement === flipBtn;
        back = !back;
        show();
        const nextFace = $("#flip");
        nextFace?.classList.add("flashcard-turn");
        if (restoreFocus) nextFace?.focus({ preventScroll: true });
      };
    }

    $$("[data-fc-opt]", $("#fc-study")).forEach((btn) => {
      btn.onclick = () => {
        if (quizPicked !== null) return;
        quizPicked = Number(btn.dataset.fcOpt);
        show();
      };
    });

    const typeInput = $("#fc-type-input");
    if (typeInput) {
      typeInput.oninput = () => {
        typeDraft = typeInput.value;
      };
      typeInput.onkeydown = (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          $("#fc-type-check")?.click();
        }
      };
      if (!typeResult && !searching) typeInput.focus();
    }
    if ($("#fc-type-hint")) {
      $("#fc-type-hint").onclick = () => {
        typeHinted = true;
        show();
      };
    }
    if ($("#fc-type-check")) {
      $("#fc-type-check").onclick = () => {
        if (!typeDraft.trim()) {
          toast("Hãy nhập từ trước khi kiểm tra.", "error");
          return;
        }
        typeResult = checkTypedRecall(card.word, typeDraft);
        show();
      };
    }
    if ($("#fc-type-retry")) {
      $("#fc-type-retry").onclick = () => {
        typeDraft = "";
        typeResult = null;
        typeHinted = false;
        show();
      };
    }

    $("#fc-prev").onclick = () => {
      currentId = cards[index - 1].id;
      resetCardExercise();
      show();
    };
    $("#fc-next").onclick = () => {
      currentId = cards[index + 1].id;
      resetCardExercise();
      show();
    };
    $$("[data-rating]").forEach(
      (b) => (b.onclick = () => rate(b.dataset.rating, card.isPersonal)),
    );

    const wordKey = String(card.word || "").toLowerCase();
    player = mountPlayer($("#fc-player"), {
      text: card.example ? `${card.word}. ${card.example}` : card.word,
      lang: $("#fc-voice").value,
      fallbackUrl: WAV_WORDS.has(wordKey)
        ? new URL(
            `../../assets/audio/word-${wordKey}.wav`,
            import.meta.url,
          ).href
        : "",
      label: card.word,
    });

    if ($("#fc-speak")) $("#fc-speak").onclick = () => player.play();

    mountAI($("#fc-ai"), {
      remote:input=>({name:"vocab",text:JSON.stringify(input),apply:r=>({example:r.example})}),
      title: "AI-1 · Từ vựng theo ngữ cảnh",
      getInput: () => ({
        word: card.word,
        level: card.isPersonal
          ? user.level || "B1"
          : db.vocabSets.find((s) => s.id === card.setId)?.level || "B1",
        context: $("#fc-context").value,
      }),
      validate: (input) =>
        draftVocabulary(input.word, input.level, input.context, api.snapshot()),
      generate: (input) =>
        draftVocabulary(input.word, input.level, input.context, api.snapshot()),
      renderResult: (r) =>
        `<p><strong>${esc(r.word)}</strong> · ${esc(r.phonetic || "Chưa có IPA")}</p><p>${esc(r.meaning)}</p>${textarea("aiExample", "Ví dụ có thể chỉnh", r.example)}<p class="small"><strong>Đồng nghĩa:</strong> ${esc(r.synonyms)}<br><strong>Trái nghĩa:</strong> ${esc(r.antonyms)}<br><strong>Dễ nhầm:</strong> ${esc(r.confusion)}</p>`,
      acceptLabel: "Lưu ghi chú cá nhân",
      acceptedMessage:
        "Đã lưu ghi chú cá nhân. Không thay đổi nội dung thẻ của giảng viên.",
      onAccept: async (_r, state) => {
        const example = $("[name=aiExample]", state).value.trim();
        if (!example) throw Error("Ví dụ không được trống.");
        if (card.isPersonal) {
          const old = api
            .snapshot()
            .personalWords.find((w) => w.id === card.id);
          await api.save("personalWords", {
            ...old,
            contextNote: example,
          });
        } else {
          const old = api
            .snapshot()
            .cardReviews.find(
              (r) => r.studentId === user.id && r.cardId === card.id,
            );
          await api.save("cardReviews", {
            ...old,
            studentId: user.id,
            cardId: card.id,
            status: old?.status || "review",
            contextNote: example,
          });
        }
        toast("Đã lưu ví dụ vào ghi chú cá nhân.");
      },
    });
    if (review?.contextNote)
      $("#fc-study").insertAdjacentHTML(
        "beforeend",
        `<p class="note"><strong>Ghi chú của bạn:</strong> ${esc(review.contextNote)}</p>`,
      );
    renderPersonal();
  }

  async function rate(rating, isPersonal = false) {
    if (working || !currentId || (studyMode==="flip"&&!back)) return;
    working = true;
    if($("#flip"))$("#flip").disabled=true;
    $$("[data-rating]").forEach((b) => (b.disabled = true));
    try {
      const id = currentId;
      await rateCard(api,user.id,isPersonal?"personal":"set",id,rating,currentDate);
      round.set(currentKey,rating);
      sessionRated=round.size;
      currentId = null;
      resetCardExercise();
      refreshGamify();
      toast("Đã lưu mức ghi nhớ và lịch ôn tiếp theo.", "success");
      if (rating === "easy") celebrate(10);
      show();
    } catch (e) {
      toast(e.message);
      if($("#flip"))$("#flip").disabled=false;
      $$("[data-rating]").forEach((b) => (b.disabled = false));
    } finally {
      working = false;
    }
  }

  function renderPersonal() {
    const rows = projected(api.snapshot(),user.id).personalWords.filter((w) => w.studentId === user.id);
    const openBtn = $("#fc-open-personal-deck");
    if (openBtn) openBtn.disabled = !rows.length;
    $("#personal-list").innerHTML = rows.length
      ? rows
          .map(
            (w) =>
              `<div class="task"><div class="task-main"><div class="row between"><strong>${esc(w.word)}</strong><button type="button" class="btn sm" data-focus-personal="${w.id}">Ôn thẻ</button></div><p>${esc(w.meaning)}</p><small>${w.nextReviewAt ? `Ôn tiếp: ${dateTime(w.nextReviewAt)}` : "Cần ôn"}</small></div></div>`,
          )
          .join("")
      : empty(
          "Chưa lưu từ transcript",
          "Bấm một từ trong bài nghe, video hoặc từ điển để lưu Cần ôn.",
        );
    $$("[data-focus-personal]").forEach(
      (b) =>
        (b.onclick = () => {
          $("#fc-set").value = "personal";
          $("#fc-mode").value = "all";
          currentId = Number(b.dataset.focusPersonal);
          resetCardExercise();
          show();
        }),
    );
  }

  function keydown(event) {
    if (
      $("#modal").open ||
      event.target.closest("input,select,textarea,[contenteditable]") ||
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      event.isComposing || event.repeat
    )
      return;
    if (
      event.code === "Space" &&
      studyMode === "flip" &&
      !event.target.closest("button,a")
    ) {
      event.preventDefault();
      $("#flip")?.click();
    }
    if (/^[1-4]$/.test(event.key)) {
      event.preventDefault();
      rate(RATINGS[Number(event.key) - 1], $("#fc-set").value === "personal");
    }
  }

  renderScaffold();
  document.addEventListener("keydown", keydown);
  cleanup(() => {
    document.removeEventListener("keydown", keydown);
    player?.dispose();
  });
  $("#fc-open-personal-deck").onclick = () => {
    $("#fc-set").value = "personal";
    $("#fc-mode").value = "all";
    currentId = null;
    resetCardExercise();
    show();
  };
  $("#fc-search").oninput = () => {
    currentId = null;
    resetCardExercise();
    show();
  };
  ["#fc-set", "#fc-mode", "#fc-voice", "#fc-context"].forEach(
    (s) =>
      ($(s).onchange = () => {
        currentId = null;
        resetCardExercise();
        show();
      }),
  );
  show();
}
