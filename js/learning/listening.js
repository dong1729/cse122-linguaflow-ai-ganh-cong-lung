import { dayKey } from "../domain/week.js";
import {
  $,
  $$,
  esc,
  options,
  empty,
  date,
  toast,
  speak,
  icon,
  searchable,
} from "../ui.js";
import { gapInputs } from "../components/learning-views.js";
import { words, maskFirstLetters, studyMinutes, cueMinutes } from "../domain/assessment.js";
import { alignDictation, normalizeTokens } from "../domain/video-exercises.js";
import { lookupWord } from "../domain/ai-mock.js";
import { mountPlayer } from "../components/player.js";
import { refreshGamify } from "../components/gamify.js";
import { topicCover } from "../components/learning-art.js";

function renderWordDiff(operations) {
  return `<div class="dict-diff" aria-label="Đối chiếu từng từ">${operations
    .map((op) => {
      if (op.type === "match")
        return `<span class="dict-tok is-match">${esc(op.expected)}</span>`;
      if (op.type === "substitute")
        return `<span class="dict-tok is-wrong"><del>${esc(op.actual)}</del> → <ins>${esc(op.expected)}</ins></span>`;
      if (op.type === "delete")
        return `<span class="dict-tok is-missing" title="Từ bị thiếu">[thiếu: ${esc(op.expected)}]</span>`;
      return `<span class="dict-tok is-extra" title="Từ thừa">[thừa: ${esc(op.actual)}]</span>`;
    })
    .join(" ")}</div>`;
}

import { plans } from "./plans.js";
export function listening({ api, user, cleanup }) {
  if(new URLSearchParams(location.search).get("lesson")==="plans")return plans({api,user,cleanup});
  const root = $("#content");
  let player,
    lesson,
    started,
    completed = false,
    topicFilter = "",
    listenMode = "step",
    stepIndex = 0,
    playFull = false;

  root.innerHTML =
    `<section class="listening-banner" aria-labelledby="listening-title">
      <div>
        <p class="eyebrow">LUYỆN NGHE</p>
        <h1 id="listening-title">Chép chính tả tiếng Anh</h1>
        <p>Chọn “Nghe ngắn” để luyện 5 kiểu, từ nghe hiểu chọn đáp án đến viết lại cả đoạn.</p>
        <a class="btn primary" href="?lesson=plans">A change of plans · 5 phút →</a>
        <span class="badge gray">${api.snapshot().listeningLessons.filter((lesson) => lesson.status === "active").length} bài · giọng đọc tổng hợp</span>
      </div>
      <div class="listen-clay" aria-hidden="true"><i class="clay-icon clay-1"></i></div>
    </section>` +
    `<div id="listen-catalog-view">
      <div class="listen-hub" role="group" aria-label="Kho luyện nghe">
        <button class="btn" data-source-listen="local" aria-pressed="true">${icon("headphones")} Bài LinguaFlow</button>
        <button class="btn" data-source-listen="dd" aria-pressed="false">DailyDictation ↗</button>
        <a class="btn" href="student-video.html#create">＋ Từ video của bạn</a></div>
      <section id="listen-dd" hidden>
        <div class="card-head"><h2>Luyện thêm với DailyDictation</h2>
        <a class="btn" href="https://dailydictation.com/exercises" target="_blank" rel="noopener noreferrer">Tất cả chủ đề ↗</a></div>
        <p>Chọn bộ bài để mở trang gốc trong thẻ mới. Tài khoản, điểm và lịch sử học trên DailyDictation được quản lý riêng.</p>
        <div class="dd-topics">${[
          ["english-conversations","Hội thoại","A1 – B1","Luyện phản xạ theo tình huống",1],
          ["short-stories","Truyện ngắn","A1 – C1","Nghe kể chuyện theo chủ đề",0],
          ["toeic","TOEIC Listening","A2 – C1","Luyện nghe cho môi trường làm việc",2],
          ["ielts-listening","IELTS Listening","B1 – C1","Làm quen bối cảnh học thuật",3]
        ].map(([path,title,level,desc,i])=>`<a class="campus-block" href="https://dailydictation.com/exercises/${path}" target="_blank" rel="noopener noreferrer"><i class="clay-icon clay-${i}"></i><span><small>${level}</small><strong>${title}</strong><small>${desc}</small></span><b>↗</b></a>`).join("")}</div>
        <a class="btn primary" href="https://dailydictation.com/exercises/english-conversations/1-at-home-1.399/listen-and-type" target="_blank" rel="noopener noreferrer">Thử bài A1 · At home ↗</a>
      </section>
      <div id="listen-local"><section class="listen-resume card" id="listen-resume"></section>
      <div class="toolbar">
        <select id="listen-length" aria-label="Loại bài nghe"><option value="">Tất cả bài nghe</option><option value="short">Nghe ngắn · 3 câu</option></select>
        <input id="listen-search" aria-label="Tìm bài nghe" placeholder="Tìm bài nghe…">
        <select id="listen-level" aria-label="Cấp độ bài nghe"><option value="">Tất cả cấp độ</option>${options(["A2", "B1", "B2", "C1"])}</select>
      </div>
      <div class="channel-pills mb" id="listen-topics" role="group" aria-label="Lọc theo chủ đề"></div>
      <div class="listen-hub">
        <button class="btn sm" id="listen-random">Chọn bài ngẫu nhiên</button>
        <button class="btn sm" id="listen-weak">Ôn câu hay sai</button>
        <button class="btn sm" id="listen-view" aria-pressed="false">Dạng danh sách</button>
        <span id="listen-count" class="small muted" role="status"></span></div>
      <div class="lesson-catalog" id="listen-list"></div>
      <p class="listen-note small muted">Giọng đọc được tổng hợp bằng Web Speech của trình duyệt. Thời lượng và mốc câu là ước tính theo 130 từ/phút, không phải bản thu đã thu sẵn.</p></div>
    </div>
    <section class="card listen-work dictation-studio" id="listen-work" hidden></section>`;

  $$("[data-source-listen]").forEach(b=>b.onclick=()=>{
    $$("[data-source-listen]").forEach(tab=>tab.setAttribute("aria-pressed",String(tab===b)));
    $("#listen-dd").hidden=b.dataset.sourceListen!=="dd";
    $("#listen-local").hidden=!$("#listen-dd").hidden;
  });
  $("#listen-view").onclick=e=>{
    const active=$("#listen-list").classList.toggle("compact");
    e.currentTarget.setAttribute("aria-pressed",String(active));
    e.currentTarget.textContent=active?"Dạng thẻ":"Dạng danh sách";
  };
  $("#listen-random").onclick=()=>{
    const buttons=$$("[data-lesson]",$("#listen-list"));
    if(!buttons.length)return toast("Đổi bộ lọc để tìm thêm bài.");
    buttons[Math.floor(Math.random()*buttons.length)].click();
  };
  $("#listen-weak").onclick=()=>{
    const snap=api.snapshot();
    const weak=snap.listeningProgress.filter(p=>p.studentId===user.id).flatMap(p=>{
      const item=snap.listeningLessons.find(l=>l.id===p.lessonId&&l.status==="active");
      return item?segmentsOf(item).map((s,index)=>({id:p.lessonId,index,accuracy:p.segments?.[s.id]?.lastResult?.accuracy??100})):[];
    }).filter(q=>q.accuracy<100).sort((a,b)=>a.accuracy-b.accuracy);
    if(!weak.length)return toast("Chưa có câu cần ôn. Hãy thử chép một câu trước.");
    open(weak[0].id,weak[0].index);
  };
  function duration(item) {
    const sec = Number(item.duration_sec) || 0;
    if (!sec) return "Chưa có thời lượng";
    return `~${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")} ước tính`;
  }

  function segmentsOf(item) {
    return item.transcript_segments?.length
      ? item.transcript_segments
      : [{ id: 1, text: item.transcript, speaker: "Speaker" }];
  }

  function lessonProgress(db, lessonId) {
    return (db.listeningProgress || []).find(
      (p) => p.studentId === user.id && p.lessonId === lessonId,
    );
  }

  function renderTopics() {
    const db = api.snapshot();
    const lessons = db.listeningLessons.filter((l) => l.status === "active");
    const topicIds = [...new Set(lessons.map((l) => l.topicId).filter(Boolean))];
    const topics = topicIds
      .map((id) => db.topics.find((t) => t.id === id))
      .filter(Boolean);
    $("#listen-topics").innerHTML =
      `<button type="button" class="channel-pill" data-listen-topic="" aria-pressed="${topicFilter === ""}">Tất cả chủ đề</button>` +
      topics
        .map(
          (t) =>
            `<button type="button" class="channel-pill" data-listen-topic="${t.id}" aria-pressed="${topicFilter === String(t.id)}">${esc(t.name)}</button>`,
        )
        .join("");
    $$("[data-listen-topic]", $("#listen-topics")).forEach((btn) => {
      btn.onclick = () => {
        topicFilter = btn.dataset.listenTopic;
        renderTopics();
        list();
      };
    });
  }

  function renderResume() {
    const db = api.snapshot();
    const lessons = db.listeningLessons.filter((l) => l.status === "active");
    const logs = db.progressLogs
      .filter((log) => log.studentId === user.id && log.kind === "listening")
      .sort(
        (a, b) =>
          String(b.date).localeCompare(String(a.date)) ||
          String(b.createdAt || "").localeCompare(String(a.createdAt || "")) ||
          (b.id || 0) - (a.id || 0),
      );
    const latest = logs.find((log) =>
      lessons.some((item) => item.id === log.resourceId),
    );
    // Chưa luyện bài nào thì banner đã có nút bắt đầu, không lặp lại thêm một thẻ gợi ý khác.
    $("#listen-resume").hidden = !latest;
    if (!latest) return;
    const target = lessons.find((item) => item.id === latest.resourceId);
    $("#listen-resume").innerHTML =
      `<div class="listen-resume-main">
          <span class="listen-resume-icon">${icon("headphones")}</span>
          <div>
            <p class="eyebrow">Bài luyện gần nhất</p>
            <h2>${esc(target.title)}</h2>
            <p class="small muted">${esc(target.level)} · lần luyện ${esc(date(latest.date))}${latest.total ? ` · ${latest.correct}/${latest.total} đạt` : ""}</p>
          </div>
        </div>
        <button class="btn primary" type="button" data-resume="${target.id}">Mở lại bài</button>`;
    $("[data-resume]", $("#listen-resume")).onclick = () => open(target.id);
  }

  function list() {
    const db = api.snapshot(),
      done = new Set(
        db.progressLogs
          .filter((log) => log.studentId === user.id && log.kind === "listening")
          .map((log) => log.resourceId),
      ),
      rows = db.listeningLessons.filter(
        (l) =>
          l.status === "active" &&
          (!$("#listen-length").value || l.source === "campus-v1") &&
          searchable(`${l.title} ${db.topics.find((t) => t.id === l.topicId)?.name || ""}`)
            .includes(searchable($("#listen-search").value)) &&
          (!$("#listen-level").value || l.level === $("#listen-level").value) &&
          (!topicFilter || l.topicId === Number(topicFilter)),
      );
    $("#listen-count").textContent=rows.length+" bài phù hợp";
    $("#listen-list").innerHTML = rows.length
      ? rows
          .map((l) => {
            const segs = segmentsOf(l);
            const prog = lessonProgress(db, l.id);
            const doneSegs = Object.values(prog?.segments || {}).filter(
              (s) => s.status === "done",
            ).length;
            const topic = db.topics.find((t) => t.id === l.topicId);
            return `<article class="lesson-card ${done.has(l.id) ? "is-done" : ""}">
              ${topicCover(l.topicId)}
              <div class="row between">
                <div class="row"><span class="badge">${esc(l.level)}</span>${topic ? `<span class="badge gray">${esc(topic.name)}</span>` : ""}</div>
                ${doneSegs ? `<span class="badge green">${doneSegs}/${segs.length} câu</span>` : done.has(l.id) ? '<span class="badge green">Đã luyện</span>' : ""}
              </div>
              <h3>${esc(l.title)}</h3>
              <p class="small muted">${segs.length} câu · ${words(l.transcript).length} từ · ${duration(l)}</p>
              <div class="row between"><span class="small muted">${l.check ? "5 kiểu luyện · Có trắc nghiệm" : l.questions.length+" chỗ trống"}</span><button class="btn sm primary" type="button" data-lesson="${l.id}">${doneSegs ? "Luyện tiếp" : "Mở bài"}</button></div>
            </article>`;
          })
          .join("")
      : empty("Không có bài phù hợp", "Thử bỏ bộ lọc hoặc chọn cấp độ khác.");
    $$("[data-lesson]").forEach(
      (b) => (b.onclick = () => open(Number(b.dataset.lesson))),
    );
  }

  function open(id,focusIndex) {
    player?.dispose();
    const db = api.snapshot();
    lesson = db.listeningLessons.find((l) => l.id === id);
    if (!lesson) return;
    $(".listening-banner").hidden=true;
    const segs = segmentsOf(lesson);
    const savedProg = lessonProgress(db, id);
    stepIndex = Math.max(
      0,
      Math.min(segs.length - 1, focusIndex ?? Number(savedProg?.currentIndex || 0)),
    );
    listenMode = "step";
    playFull = false;
    started = Date.now();
    completed = false;

    $("#listen-catalog-view").hidden = true;
    const work = $("#listen-work");
    work.hidden = false;
    work.classList.add("lesson-work-card", "lf:rounded-xl");

    const topic = db.topics.find((t) => t.id === lesson.topicId);
    let rate = 1;
    let repeatSentence = false;
    work.innerHTML =
      `<div class="listen-work-head">
        <div>
          <p class="eyebrow">Luyện nghe · ${esc(lesson.level)}${topic ? ` · ${esc(topic.name)}` : ""}</p>
          <h2>${esc(lesson.title)}</h2>
          <p class="small muted">${segs.length} câu · ${words(lesson.transcript).length} từ · ${duration(lesson)} · audio tổng hợp bằng Web Speech</p>
        </div>
        <button class="btn sm" type="button" id="back-to-catalog">${icon("arrow-left")} Danh sách bài</button>
      </div>
      <div class="dict-mode-tabs" role="tablist" aria-label="Chế độ luyện nghe">
        <button type="button" role="tab" class="btn sm primary" data-listen-tab="step" aria-selected="true">Nghe viết lại câu</button>
        ${lesson.check ? '<button type="button" role="tab" class="btn sm" data-listen-tab="choice" aria-selected="false">Nghe hiểu · Chọn đáp án</button>' : ""}
        ${segs.length>1 ? '<button type="button" role="tab" class="btn sm" data-listen-tab="order" aria-selected="false">Sắp xếp câu</button>' : ""}
        <button type="button" role="tab" class="btn sm" data-listen-tab="gap" aria-selected="false">Điền từ khuyết</button>
        <button type="button" role="tab" class="btn sm" data-listen-tab="dictation" aria-selected="false">Chép toàn đoạn</button>
      </div>
      <label class="sr-only" for="listen-mode">Chế độ luyện</label>
      <select id="listen-mode" class="sr-only">
        <option value="step" selected>Chép từng câu</option>
        <option value="gap">Điền từ khuyết</option>
        ${lesson.check ? '<option value="choice">Nghe hiểu</option>' : ""}
        ${segs.length>1 ? '<option value="order">Sắp xếp câu</option>' : ""}
        <option value="dictation">Dictation · chép chính tả</option>
      </select>
      <div class="row between mt" id="step-toolbar">
        <div class="dict-step-pills" id="step-pills" role="group" aria-label="Chọn câu luyện"></div>
        <button type="button" class="btn sm" id="listen-play-full">Nghe toàn bài</button>
      </div>
      <div class="lesson-workspace">
      <section class="lesson-controls lf:min-w-0" aria-label="Bài tập nghe">
      <div id="listening-player" class="mt"></div>
      <div class="listen-keys"><button class="btn sm" type="button" id="listen-replay">↻ Nghe lại</button>
        <span><kbd>Alt</kbd> + <kbd>R</kbd> nghe lại · <kbd>Ctrl / ⌘</kbd> + <kbd>Enter</kbd> kiểm tra</span></div>
      <form id="listen-form" class="mt">
        <div id="listen-input"></div>
        <div id="listen-hint-box" aria-live="polite"></div>
        <div class="row mt" id="listen-actions"></div>
      </form>
      <div id="listen-feedback" aria-live="polite"></div>
      <div class="row mt">
        <button class="btn" type="button" id="new-listen">Lượt luyện mới</button>
      </div>
      </section>
      <aside class="lesson-transcript lf:min-w-0" aria-label="Transcript và từ vựng">
        <div class="row between"><h3>Transcript</h3><button class="btn sm" type="button" id="transcript-toggle" aria-controls="transcript" aria-expanded="false">Hiện transcript</button></div>
        <p class="small muted lesson-transcript-note">Chọn câu để nghe lại hoặc bấm vào một từ để tra IPA và nghĩa.</p>
        <div class="row between"><button class="btn sm" type="button" id="listen-full-transcript">Phát toàn bài</button></div>
        <div id="transcript" class="transcript mt" hidden>${segs.map((segment, idx) =>
          `<section class="sentence-segment" data-cue="${idx}">
            <div class="row between">
              <span class="lesson-speaker"><img src="../assets/images/brand/${idx % 2 ? "speaker-2" : "speaker-1"}.svg" width="32" height="32" alt=""><span>Câu ${idx + 1} · ${esc(segment.speaker || "Speaker")}</span></span>
              <button type="button" class="btn sm" data-segment="${idx}" aria-label="Nghe câu ${idx + 1}">${icon("play")} Nghe</button>
            </div>
            <p lang="en">${segment.text.split(/([\p{L}]+(?:[’'-][\p{L}]+)*)/gu).map((token) =>
              /^\p{L}/u.test(token)
                ? `<button type="button" class="lesson-word" data-word="${esc(token)}" aria-haspopup="dialog">${esc(token)}</button>`
                : esc(token)).join("")}</p>
          </section>`).join("")}</div>
      </aside>
      </div>
      <section id="lesson-word-popover" class="lesson-word-popover" popover role="dialog" aria-labelledby="lesson-word-title"></section>`;

    function highlight(index) {
      for (const cue of $$("[data-cue]", work)) {
        const current = Number(cue.dataset.cue) === index;
        cue.classList.toggle("is-current", current);
        if (current) cue.setAttribute("aria-current", "true");
        else cue.removeAttribute("aria-current");
      }
    }

    function mountActivePlayer(singleIndex) {
      player?.dispose();
      $("#listen-play-full").textContent = playFull ? "Nghe câu hiện tại" : "Nghe toàn bài";
      const index = singleIndex ?? (listenMode === "step" && !playFull ? stepIndex : null);
      const segment = index === null ? null : segs[index];
      if (index !== null) highlight(index);
      player = mountPlayer($("#listening-player"), {
        text: segment ? segment.text : lesson.transcript,
        audioUrl: segment ? "" : lesson.audioUrl || "",
        speechParts: segment ? [segment.text] : segs.map((cue) => cue.text),
        initialRate: rate,
        allowLoop: Boolean(segment),
        initialLoop: repeatSentence,
        onRateChange: (value) => { rate = value; },
        onLoopChange: (value) => { repeatSentence = value; },
        onPart: (part) => highlight(index ?? part),
        onTime: (seconds) => {
          const cue = segs.findIndex((item) => Number.isFinite(item.start_sec) &&
            Number.isFinite(item.end_sec) && seconds >= item.start_sec && seconds < item.end_sec);
          if (cue >= 0) highlight(cue);
        },
        label: segment ? `Câu ${index + 1}/${segs.length} · ${segment.speaker || "Speaker"}` : "Nghe toàn bài",
      });
    }

    function segmentRecord(seg) {
      const prog = lessonProgress(api.snapshot(), id);
      return prog?.segments?.[String(seg.id)] || {};
    }

    $("#listen-replay").onclick=()=>{playFull=false;mountActivePlayer();player.play();};
    work.onkeydown=e=>{
      if(e.altKey && e.code==="KeyR"){e.preventDefault();$("#listen-replay").click();}
      if((e.metaKey||e.ctrlKey)&&e.key==="Enter"){e.preventDefault();$("#listen-form").requestSubmit();}
    };
    let draftTimer;
    async function saveStepState(seg, patch, log) {
      await api.transaction((current, put) => {
        const old = (current.listeningProgress || []).find(
          (p) => p.studentId === user.id && p.lessonId === id,
        );
        const key = String(seg.id);
        const prevSeg = old?.segments?.[key] || {};
        const nextSeg = { ...prevSeg, ...patch };
        put("listeningProgress", {
          ...old,
          studentId: user.id,
          lessonId: id,
          currentIndex: stepIndex,
          segments: {
            ...(old?.segments || {}),
            [key]: nextSeg,
          },
          status: segs.every(s=>(s.id===seg.id?nextSeg:old?.segments?.[String(s.id)])?.status==="done") ? "completed" : "in_progress",
        });
        if(log)put("progressLogs",log);
      });
    }

    const form=$("#listen-form");
    let saving=false;
    form.oninput=()=>{completed=false;};
    form.onsubmit=async event=>{
      event.preventDefault();
      if(saving || completed)return;
      clearTimeout(draftTimer);
      const button=$("[type=submit]",form), data=new FormData(form);
      const mode=listenMode, seg=segs[stepIndex];
      saving=true;
      button.disabled=true;
      try {
        if (mode==="choice" || mode==="order") {
          const choice=mode==="choice";
          const picks=data.getAll("pick").map(Number);
          const total=choice?1:segs.length;
          if(picks.length!==total || new Set(picks).size!==total)
            throw Error("Hãy chọn mỗi câu đúng một lần.");
          const correct=picks.filter((value,i)=>value===(choice?lesson.check.answer:i)).length;
          const accuracy=Math.round(100*correct/total);
          const explanation=choice
            ? `<p lang="en"><b>${esc(lesson.check.choices[lesson.check.answer])}</b> · “${esc(lesson.check.evidence)}”</p>`
            : `<ol lang="en">${segs.map((seg,i)=>`<li>${picks[i]===i?"✓":"✗"} ${esc(seg.text)}</li>`).join("")}</ol>`;
          await api.save("progressLogs",{studentId:user.id,kind:"listening",resourceId:id,mode,correct,total,accuracy,
            date:dayKey(Date.now()),minutes:studyMinutes(started,30),status:"completed"});
          if(!button.isConnected)return;
          completed=true;
          started=Date.now();
          refreshGamify();
          $("#listen-feedback").innerHTML=`<div class="result-summary"><strong>${correct}/${total} đúng · Đã lưu</strong>${explanation}</div>`;
          return;
        }
        const step=mode==="step", gap=mode==="gap";
        const draft=step?data.get("stepDictation"):gap?lesson.questions.map((_,i)=>data.get("gap"+i)).join(" "):data.get("dictation");
        const reference=step?seg.text:gap?lesson.questions.map(q=>q.answer).join(" "):lesson.transcript||segs.map(s=>s.text).join(" ");
        if(!normalizeTokens(draft).length)throw Error("Hãy nhập câu trả lời trước khi kiểm tra.");
        const result=alignDictation(reference,draft);
        let correct=result.operations.filter(op=>op.type==="match").length,total=result.expectedWordCount;
        if(gap) {
          correct=lesson.questions.filter((q,i)=>normalizeTokens(data.get("gap"+i)).join(" ")===normalizeTokens(q.answer).join(" ")).length;
          total=lesson.questions.length;
        }
        const accuracy=Math.round(gap?100*correct/total:result.accuracy);
        const log={studentId:user.id,kind:"listening",resourceId:id,mode,correct,total,accuracy,
          date:dayKey(Date.now()),minutes:step?cueMinutes(started):studyMinutes(started,30),status:"completed"};
        if(step) {
          const prev=segmentRecord(seg);
          await saveStepState(seg,{draft,lastResult:{correct,total,accuracy,operations:result.operations},
            status:accuracy===100?"done":prev.status||"practicing",bestAccuracy:Math.max(prev.bestAccuracy||0,accuracy)},log);
        } else await api.save("progressLogs",log);
        if(!button.isConnected)return;
        started=Date.now();completed=true;
        renderStepPills();
        refreshGamify();
        $("#listen-feedback").innerHTML=`<div class="result-summary"><strong>${accuracy}% · ${correct}/${total} ${gap?"ô":"từ"} khớp · Đã lưu</strong>${renderWordDiff(result.operations)}</div>`;
      } catch(error){toast(error.message,"error");}
      finally{saving=false;button.disabled=false;}
    };

    function renderStepPills() {
      const showStep = listenMode === "step";
      $("#step-toolbar").hidden = !showStep;
      if (!showStep) return;
      const prog = lessonProgress(api.snapshot(), id);
      const segMap = prog?.segments || {};
      $("#step-pills").innerHTML = segs
        .map((s, idx) => {
          const st = segMap[String(s.id)]?.status || "";
          const cls = [
            "step-pill",
            idx === stepIndex ? "is-current" : "",
            st === "done" ? "is-done" : st === "assisted" ? "is-assisted" : "",
          ]
            .filter(Boolean)
            .join(" ");
          return `<button type="button" class="${cls}" data-step-jump="${idx}" aria-label="Câu ${idx + 1}">${idx + 1}</button>`;
        })
        .join("");
      $$("[data-step-jump]", $("#step-pills")).forEach((btn) => {
        btn.onclick = () => {
          stepIndex = Number(btn.dataset.stepJump);
          playFull = false;
          renderModeBody();
        };
      });
    }

    function renderModeBody() {
      completed = false;
      $("#listen-feedback").innerHTML = "";
      $("#listen-hint-box").innerHTML = "";
      $$("[data-listen-tab]", work).forEach((tab) => {
        const active = tab.dataset.listenTab === listenMode;
        tab.classList.toggle("primary", active);
        tab.setAttribute("aria-selected", String(active));
      });
      $("#listen-mode").value = listenMode;
      renderStepPills();
      mountActivePlayer();

      if (listenMode === "step") {
        const seg = segs[stepIndex];
        const rec = segmentRecord(seg);
        $("#listen-input").innerHTML = `<div class="dict-step-head">
            <span class="badge">${esc(seg.speaker || "Speaker")}</span>
            <span class="small muted">Câu ${stepIndex + 1}/${segs.length}${rec.bestAccuracy != null ? ` · Tốt nhất ${rec.bestAccuracy}%` : ""}</span>
          </div>
          <label class="mt">Gõ lại câu bạn nghe được
            <textarea name="stepDictation" required maxlength="1500" rows="3" placeholder="Nghe câu mẫu rồi gõ chính xác từng từ…">${esc(rec.draft || "")}</textarea>
          </label>`;
        $("#listen-actions").innerHTML = `<button class="btn primary" type="submit">Kiểm tra câu này</button>
          <button class="btn" type="button" id="hint">Gợi ý chữ đầu</button>
          <button class="btn" type="button" id="reveal-step">Hiện đáp án</button>
          <button class="btn" type="button" id="step-prev" ${stepIndex === 0 ? "disabled" : ""}>← Câu trước</button>
          <button class="btn" type="button" id="step-next" ${stepIndex === segs.length - 1 ? "disabled" : ""}>Câu tiếp →</button>`;

        const area = $("[name=stepDictation]", $("#listen-form"));

        area.oninput = () => {
          completed = false;
          $("#listen-feedback").innerHTML = "";
          $("[type=submit]", $("#listen-form")).disabled = false;
          clearTimeout(draftTimer);
          const value = area.value;
          draftTimer = setTimeout(() => {
            saveStepState(seg, { draft: value }).catch(() => {});
          }, 350);
        };
        $("#step-prev").onclick = () => {
          stepIndex = Math.max(0, stepIndex - 1);
          playFull = false;
          renderModeBody();
        };
        $("#step-next").onclick = () => {
          stepIndex = Math.min(segs.length - 1, stepIndex + 1);
          playFull = false;
          renderModeBody();
        };
        $("#reveal-step").onclick = async () => {
          // Câu đã chép đúng thì xem lại đáp án không làm mất dấu hoàn thành.
          const done = segmentRecord(seg).status === "done";
          try {
            await saveStepState(seg, { revealed: true, ...(done ? {} : { status: "assisted" }) });
          } catch (error) {
            toast(error.message, "error");
          }
          renderStepPills();
          $("#listen-feedback").innerHTML =
            `<div class="note"><strong>Đáp án câu ${stepIndex + 1}:</strong> <span lang="en">${esc(seg.text)}</span><p class="small muted mt">${done ? "Câu này bạn đã chép đúng trước đó." : "Đã gắn nhãn “Xem đáp án”. Hãy thử gõ lại và nghe câu kế tiếp."}</p></div>`;
        };
        if (rec.lastResult) {
          const r = rec.lastResult;
          $("#listen-feedback").innerHTML =
            `<div class="result-summary"><strong>${r.accuracy}% · ${r.correct}/${r.total} từ khớp</strong>${renderWordDiff(r.operations)}</div>`;
        }
      } else if (listenMode==="choice" || listenMode==="order") {
        const check=lesson.check;
        const shuffled=segs.map((_,i)=>i);
        for(let i=shuffled.length-1;i>0;i--){
          const j=Math.floor(Math.random()*(i+1));
          [shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];
        }
        if(shuffled.every((v,i)=>v===i))shuffled.reverse();
        $("#listen-input").innerHTML=listenMode==="choice"
          ? `<fieldset><legend lang="en">${esc(check.prompt)}</legend>${check.choices.map((text,i)=>
            `<label class="row mt"><input style="width:auto" required type="radio" name="pick" value="${i}"><span lang="en">${esc(text)}</span></label>`).join("")}</fieldset>`
          : `<p>Nghe toàn bài và chọn mỗi câu một lần theo thứ tự bạn nghe được.</p>${segs.map((_,i)=>
            `<label class="mt">Vị trí ${i+1}<select required name="pick"><option value="">Chọn câu…</option>${shuffled.map(j=>`<option value="${j}">${esc(segs[j].text)}</option>`).join("")}</select></label>`).join("")}`;
        $("#listen-actions").innerHTML='<button type="submit" class="btn primary">Kiểm tra và lưu</button><button type="button" class="btn" id="retry-mode">Làm lại</button>';
        $("#retry-mode").onclick=renderModeBody;
        form.oninput=()=>{completed=false;$("#listen-feedback").innerHTML="";};
        return;
      } else if (listenMode === "gap") {
        $("#listen-input").innerHTML = gapInputs(lesson.questions);
        $("#listen-actions").innerHTML =
          `<button class="btn primary" type="submit">Kiểm tra & lưu buổi luyện</button><button class="btn" type="button" id="hint">Gợi ý chữ đầu</button>`;
      } else {
        $("#listen-input").innerHTML =
          `<label>Những gì bạn nghe được<textarea name="dictation" required maxlength="4000" rows="6" placeholder="Nghe, dừng và ghi lại toàn bộ nội dung…"></textarea></label>`;
        $("#listen-actions").innerHTML =
          `<button class="btn primary" type="submit">Kiểm tra & lưu buổi luyện</button><button class="btn" type="button" id="hint">Gợi ý chữ đầu</button>`;
      }

      $("#hint").onclick = () => {
        if (listenMode === "step") {
          const seg = segs[stepIndex];
          $("#listen-hint-box").innerHTML =
            `<p class="note"><strong>Gợi ý chữ đầu (Câu ${stepIndex + 1}):</strong> <code lang="en">${esc(maskFirstLetters(seg.text))}</code></p>`;
        } else if (listenMode === "gap") {
          const hints = lesson.questions
            .map((q, i) => `Câu ${i + 1}: ${q.hint || q.answer[0]}…`)
            .join(" · ");
          $("#listen-hint-box").innerHTML = `<p class="note"><strong>Gợi ý:</strong> ${esc(hints)}</p>`;
          toast(hints);
        } else {
          const hints = (lesson.sentences || [lesson.transcript])
            .map((s, i) => `Câu ${i + 1}: ${words(s)[0]?.[0] || ""}…`)
            .join(" · ");
          $("#listen-hint-box").innerHTML = `<p class="note"><strong>Mỗi câu bắt đầu bằng:</strong> ${esc(hints)}</p>`;
          toast(hints);
        }
      };
    }

    $$("[data-listen-tab]", work).forEach((tab) => {
      tab.onclick = () => {
        listenMode = tab.dataset.listenTab;
        playFull = false;
        renderModeBody();
      };
    });
    $("#listen-mode").onchange = () => {
      listenMode = $("#listen-mode").value;
      playFull = false;
      renderModeBody();
    };
    $("#listen-play-full").onclick = () => {
      playFull = !playFull;
      mountActivePlayer();
      player.play();
    };
    $("#back-to-catalog").onclick = () => {
      player?.dispose();
      player = null;
      work.hidden = true;
      $(".listening-banner").hidden=false;
      $("#listen-catalog-view").hidden = false;
      renderResume();
      list();
      requestAnimationFrame(() =>
        $("#listen-list").scrollIntoView({ behavior: "smooth", block: "start" }),
      );
    };
    work.scrollIntoView({ behavior: "smooth", block: "start" });
    $("#new-listen").onclick = () => open(id);
    $("#transcript-toggle").onclick = (e) => {
      const t = $("#transcript");
      t.hidden = !t.hidden;
      e.currentTarget.setAttribute("aria-expanded", String(!t.hidden));
      e.currentTarget.textContent = t.hidden
        ? "Hiện transcript"
        : "Ẩn transcript";
    };
    $("#listen-full-transcript").onclick = () => {
      playFull = true;
      mountActivePlayer();
      player.play();
    };
    $$("[data-segment]", work).forEach((button) => {
      button.onclick = () => {
        const index = Number(button.dataset.segment);
        if (listenMode === "step") {
          stepIndex = index;
          playFull = false;
          renderModeBody();
        } else mountActivePlayer(index);
        player.play();
      };
    });
    $$("[data-word]", work).forEach((button) => {
      button.onclick = () => lookup(button, lesson.id);
    });
    renderModeBody();
  }

  function lookup(button, lessonId) {
    const word = button.dataset.word.replace(/’/g, "'");
    const db = api.snapshot();
    const entry = lookupWord(word, db);
    const saved = db.personalWords?.find((item) => item.studentId === user.id &&
      item.word.toLowerCase() === word.toLowerCase());
    const panel = $("#lesson-word-popover");
    if (panel.matches(":popover-open")) panel.hidePopover();
    panel.innerHTML = `<div class="row between"><h3 id="lesson-word-title" lang="en">${esc(word)}</h3><button type="button" class="btn sm" data-close-word>Đóng</button></div>
      <p class="lesson-ipa">${esc(saved?.phonetic || entry.phonetic || "Chưa có IPA")}</p>
      <button type="button" class="btn sm" data-say-word>${icon("volume")} Nghe phát âm</button>
      <form>
        <label>Nghĩa tiếng Việt<input name="meaning" required maxlength="200" value="${esc(saved?.meaning || (entry.known ? entry.meaning : ""))}" placeholder="Nhập nghĩa bạn đã kiểm chứng"></label>
        <button type="submit" class="btn primary">Lưu vào sổ từ</button>
        <p role="status" data-save-state></p>
      </form>`;
    $("[data-close-word]", panel).onclick = () => { panel.hidePopover(); button.focus(); };
    $("[data-say-word]", panel).onclick = () => { player?.stop(); speak(word); };
    const form = $("form", panel);
    form.onsubmit = async (event) => {
      event.preventDefault();
      const meaning = new FormData(form).get("meaning").trim();
      const status = $("[data-save-state]", form);
      if (!meaning) { status.textContent = "Hãy nhập nghĩa tiếng Việt."; return; }
      const submit = $("[type=submit]", form);
      submit.disabled = true;
      try {
        await api.transaction((current, put) => {
          const card = current.flashcards.find((item) =>
            item.status === "active" && item.word.toLowerCase() === word.toLowerCase());
          // Đọc lại từ kho: từ có thể vừa được lưu hoặc ôn sau khi mở hộp này.
          const old = current.personalWords.find((item) =>
            item.studentId === user.id && item.word.toLowerCase() === word.toLowerCase());
          if (card && meaning === entry.meaning && !old) {
            const reviewed = current.cardReviews.some((item) =>
              item.studentId === user.id && item.cardId === card.id);
            if (!reviewed) put("cardReviews", { studentId: user.id, cardId: card.id, status: "review", nextReviewAt: new Date().toISOString() });
          } else {
            // Từ đã có thì chỉ đổi nghĩa, giữ lịch ôn và ví dụ.
            put("personalWords", { ...old, studentId: user.id, word: word.toLowerCase(), meaning,
              phonetic: old?.phonetic || entry.phonetic || "", status: old?.status || "review",
              sourceLessonId: lessonId, nextReviewAt: old?.nextReviewAt || new Date().toISOString() });
          }
        });
        status.textContent = "Đã lưu vào sổ từ.";
      } catch (error) { status.textContent = error.message; }
      finally { submit.disabled = false; }
    };
    panel.showPopover();
    $("[data-close-word]", panel).focus();
  }

  $("#listen-length").onchange = () => {
    topicFilter = "";
    renderTopics();
    list();
  };
  $("#listen-search").oninput = list;
  $("#listen-level").onchange = list;
  cleanup(() => player?.dispose());
  renderTopics();
  renderResume();
  list();
  const requested = Number(new URLSearchParams(location.search).get("lesson"));
  if (
    api
      .snapshot()
      .listeningLessons.some((l) => l.id === requested && l.status === "active")
  )
    open(requested);
  else if (requested) toast("Bài nghe này không còn mở. Hãy chọn bài khác trong danh sách.");
}
