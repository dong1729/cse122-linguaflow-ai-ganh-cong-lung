import {
  $,
  $$,
  esc,
  href,
  heading,
  options,
  empty,
  badge,
  textarea,
  toast,
  busy,
  celebrate,
  showFormError,
  isWide,
  showDetail,
  searchable,
  dateTime,
} from "../ui.js";
import { acceptsWork, analyzeDraft, isLate, words } from "../domain/assessment.js";
import { preliminaryGrade } from "../domain/ai-mock.js";
import { SKILLS } from "../domain/analytics.js";
import { mountAI } from "../components/ai-panel.js";
import { mountDraftReview } from "./draft-review.js";
import { sharedBackend } from "../services/shared-backend.js";
import { recordingBox, mountRecording } from "../components/recording.js";
import { mountPlayer } from "../components/player.js";
import { refreshGamify } from "../components/gamify.js";
export function submissions(ctx) {
  const { api, user, cleanup } = ctx,
    root = $("#content");
  const when = date => dateTime(date);
  // Validate again on the server. A device with a fast clock should still let
  // the learner open and submit an assignment that is accepting responses.
  const stamp=Number(document.querySelector('meta[name="lf-clock"]')?.content);
  const received=performance.now();
  const now=()=>sharedBackend&&Number.isFinite(stamp)?stamp+(performance.now()-received):Date.now();
  const freeWrite=href("student-personal-learning")+"#/write";
  let real,disposeDraft,submitting=false;
  let timer,
    recording = false,
    recordSeconds = 0,
    player,
    recordId,
    selectedFile;
  root.innerHTML =
    heading(
      "Bản nháp hôm nay, bài làm tự tin hơn",
      "Kiểm tra từ khóa trước khi nộp. Điểm chính thức luôn do giảng viên công bố.",
    ) +
    `<div class="toolbar"><input id="sub-search" aria-label="Tìm bài tập" placeholder="Tìm bài tập…"><select id="sub-skill" aria-label="Kỹ năng"><option value="">Tất cả kỹ năng</option>${options(Object.entries(SKILLS).map(([id, name]) => ({ id, name })))}</select></div>
    <div class="row lf-inbox" role="group" aria-label="Lọc theo tình trạng bài">
    ${[["","Tất cả"],["new","Cần làm"],["draft","Nháp"],["pending","Đã nộp"],["graded","Đã chấm"]].map(([v,label])=>`<button type="button" class="btn" data-sub-state="${v}" aria-pressed="${!v}">${label}</button>`).join("")}
    </div><div class="grid two lf-submit-grid"><section class="stack" id="assignment-list"></section><section class="card" id="submission-detail">${empty("Chọn bài được giao", "Bấm một bài trong danh sách để xem yêu cầu, viết nháp và nộp.")}</section></div>`;
  let tab="";
  $$("[data-sub-state]").forEach(button=>button.onclick=()=>{
    tab=button.dataset.subState;
    $$("[data-sub-state]").forEach(b=>b.setAttribute("aria-pressed",String(b===button)));
    list();
  });
  function list() {
    const db = api.snapshot(),
      visible = a => a.studentIds.includes(user.id) && (a.status === "active" ||
        db.submissions.some(s => s.studentId === user.id && s.assignmentId === a.id)),
      state=id=>{
        const match=r=>r.studentId===user.id&&r.assignmentId===id;
        const s=db.submissions.find(match);
        if(s?.status==="graded")return "graded";
        return db.drafts.some(match)?"draft":s?.status||"new";
      },
      rows = db.assignments.filter(
        (a) =>
          visible(a) &&
          (!tab||tab===state(a.id)) &&
          searchable(a.title).includes(searchable($("#sub-search").value)) &&
          (!$("#sub-skill").value || a.type === $("#sub-skill").value),
      )
      // Bài còn làm được đứng trước, bài gần hạn nhất ở trên cùng. Bài đã khóa xếp sau.
      .map((a) => ({ a, todo: acceptsWork(a, now()) && ["new", "draft"].includes(state(a.id)) }))
      .sort((x, y) => y.todo - x.todo || (Date.parse(x.a.dueAt) - Date.parse(y.a.dueAt)) * (x.todo ? 1 : -1))
      .map(({ a }) => a);
    $("#assignment-list").innerHTML = rows.length
      ? rows
          .map((a) => {
            const s = db.submissions.find(
              (s) => s.assignmentId === a.id && s.studentId === user.id,
            );
            return `<button class="card lesson-choice" data-assignment="${a.id}"><div class="row between"><span class="badge">${esc(a.level)} · ${SKILLS[a.type]}</span>${state(a.id)==="draft"?`<span class="badge amber">Nháp${s?" cập nhật":""}</span>`:s ? badge(s.status) : badge("notSubmitted")}</div><h3 class="mt">${esc(a.title)}</h3><span class="small muted">${esc(a.teacherName||db.users.find(t=>t.id===a.teacherId)?.name||"Giảng viên")}<br>Hạn ${when(a.dueAt)} · ${a.allowLate?"Cho nộp muộn":"Khóa khi hết hạn"} ${s?.score != null ? `· Điểm ${s.score}/10` : ""}</span>${isLate(s, s?.brief || a) ? '<span class="badge amber">Nộp muộn</span>' : ""}</button>`;
          })
          .join("")
      : db.assignments.some(visible)?empty("Chưa có bài phù hợp", "Thử từ khóa khác hoặc chọn lại Tất cả.")
        : empty("Hồ sơ này chưa được giao bài", "Bài mới sẽ hiện ở đây khi giảng viên giao. Trong lúc chờ, bạn có thể viết tự do.")+`<a class="btn primary" href="${freeWrite}">Viết tự do</a>`;
    $$("[data-assignment]").forEach(
      (b) => (b.onclick = async () => {
        await open(Number(b.dataset.assignment));
        showDetail($("#submission-detail"));
      }),
    );
  }
  function stopRecording() {
    clearInterval(timer);
    recording = false;
  }
  let turn=0;
  async function open(id) {
    if(submitting)return;
    if(real?.pending?.()&&!confirm("Bản ghi chưa đính kèm sẽ mất. Vẫn chuyển bài?"))return;
    const mine=++turn;
    // Đợi nháp đang lưu xong rồi mới đọc lại, nếu không form mới giữ số phiên bản cũ và không lưu được nữa.
    const leaving=disposeDraft?.();
    if(leaving)await leaving;
    if(mine!==turn)return;
    real?.dispose();
    real=null;
    stopRecording();
    player?.dispose();
    selectedFile = null;
    recordSeconds = 0;
    recordId = id;
    const db = api.snapshot(),
      a = db.assignments.find((a) => a.id === id),
      sub = db.submissions.find(
        (s) => s.studentId === user.id && s.assignmentId === id,
      ),
      draft = db.drafts.find(
        (d) => d.studentId === user.id && d.assignmentId === id,
      ),
      graded = sub?.status === "graded",
      past = Date.parse(a.dueAt) < now(),
      unopened=a.opensAt&&Date.parse(a.opensAt)>now(),
      archived = a.status !== "active",
      locked = archived || unopened || graded || (past && !a.allowLate);
    history.replaceState(null,"","?assignment="+id);
    let draftRev=draft?.revision||0;
    let audioMeta = (draft&&!graded ? draft.audioMeta : sub?.audioMeta) || null;
    if(audioMeta?.expiresAt&&Date.parse(audioMeta.expiresAt)<=now())audioMeta=null;
    const submitted=sub?.brief||a;
    const brief=graded||archived?submitted:a;
    $("#submission-detail").innerHTML =
      `<span class="badge">${SKILLS[a.type]} · ${esc(a.level)}</span><h2 class="mt">${esc(brief.title)}</h2><details open><summary>Đề bài và tiêu chí · Hạn ${when(brief.dueAt)}</summary><p>${esc(brief.description)}</p>
      <p class="small">Mục tiêu khoảng ${brief.targetWords || 80} từ · Từ khóa <strong>${esc((brief.keywords || []).join(", ") || "Không bắt buộc")}</strong></p>
      <p class="small">Đáp ứng đề 3 · Tổ chức 2 · Ngôn ngữ 3 · Từ vựng 2</p></details><p class="note">${archived?"Đã lưu trữ. Chỉ xem lại bài nộp và phản hồi.":unopened?"Mở bài lúc "+dateTime(a.opensAt):past ? (a.allowLate ? "Đã quá hạn, giảng viên cho phép nộp muộn." : "Đã hết hạn nhận bài.") : "Đang nhận bài."} ${graded ? "Bài đã được chấm nên không thể sửa." : !locked?"Có thể nộp lại tới khi bài đóng hoặc được chấm.":""}</p>${a.resourceId ? `<a class="btn" href="${href(a.type === "listening" ? "student-listening" : "student-flashcard")}?${a.type === "listening" ? "lesson" : "set"}=${a.resourceId}">Mở học liệu được giao</a>` : ""}${sub?.status === "graded" ? `<div class="correct mt"><strong>Điểm chính thức: ${sub.score}/10</strong><p style="white-space:pre-wrap;color:inherit">${esc(sub.feedback)}</p><p>Công bố ${when(sub.gradedAt)}${sub.reason?" · "+esc(sub.reason):""}</p><a class="btn" href="${freeWrite}">Luyện lại riêng</a></div>` : ""}${sub?`<p class="note" role="status">Biên nhận #${sub.id} · Lần nộp ${sub.attempt||1} · ${dateTime(sub.submittedAt)} · ${new Date(sub.submittedAt)>new Date(submitted.dueAt)?"Nộp muộn":"Đúng hạn"}</p>`:""}<form id="submission-form">${textarea("text", a.type === "speaking" ? "Kịch bản / ghi chú bài nói" : "Nội dung bài làm", graded || archived ? sub.text : draft?.text ?? sub?.text ?? "", 'maxlength="10000" rows="7"')}<div id="draft-count" aria-live="polite"></div>${a.type === "speaking" ? sharedBackend?recordingBox(audioMeta,locked):`<div class="record-box"><h3>Audio mô phỏng</h3><p class="small muted">Ghi âm giả lập chỉ đo thời lượng, không mở micro. Tải tệp chỉ lưu metadata; dùng kịch bản để phát bản đọc mô phỏng.</p><div class="row"><button type="button" class="btn" id="record">● Bắt đầu ghi mô phỏng</button><button type="button" class="btn" id="record-stop" disabled>Dừng ghi</button><span id="record-time">0 giây</span></div><label class="mt">Chọn tệp audio (tối đa 10 MB)<input id="audio-file" type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg,.webm"></label><p id="audio-meta" class="small muted">${esc(audioMeta?.name || sub?.fileName || "Chưa chọn tệp")}</p><button class="btn" type="button" id="preview-speaking">Nghe bản đọc từ kịch bản</button><div id="speaking-player"></div></div>` : ""}<div class="row mt"><button type="button" class="btn" id="save-draft">Lưu nháp</button><button class="btn primary" type="submit" ${locked ? "disabled" : ""}>${sub ? "Cập nhật bài nộp" : "Nộp bài tập"}</button></div><small data-draft-state role="status">${draft&&!locked?"Đã lưu nháp lúc "+when(draft.updatedAt):""}</small><p class="form-error" role="alert"></p></form><div class="mt" id="draft-review"></div><div class="mt" id="draft-ai"></div>`;
    const form = $("#submission-form"),
      text = $("[name=text]", form);
    function count() {
      const r = analyzeDraft(text.value, a.keywords || [], a.targetWords || 80);
      $("#draft-count").innerHTML =
        `<div class="draft-stats"><span><strong>${r.wordCount}</strong> từ</span><span>${text.value.trim().length} ký tự · tối thiểu 30</span><span>Từ khóa: <strong>${r.found.length}/${a.keywords?.length || 0}</strong></span></div><p class="small muted">${r.missing.length ? "Còn thiếu: " + esc(r.missing.join(", ")) : "Không thiếu từ khóa yêu cầu."}</p>`;
    }
    count();
    if(a.type==="speaking"&&sharedBackend) real=mountRecording(form,id,audioMeta,meta=>{audioMeta=meta;changed()});
    if (locked) {
      $$("input,button", form).forEach((el) => (el.disabled = true));
      text.readOnly=true;
      $("#draft-ai").innerHTML =
        '<p class="note">Bài đã khóa. Bạn vẫn có thể đọc điểm và phản hồi phía trên.</p>';
      return;
    }
    if (a.type === "speaking" && !sharedBackend) {
      $("#record").onclick = () => {
        recording = true;
        recordSeconds = 0;
        $("#record").disabled = true;
        $("#record-stop").disabled = false;
        timer = setInterval(() => {
          recordSeconds++;
          $("#record-time").textContent = `${recordSeconds} giây`;
        }, 1000);
      };
      $("#record-stop").onclick = () => {
        stopRecording();
        audioMeta = {
          name: `recording-mock-${id}.webm`,
          duration: recordSeconds,
          simulated: true,
        };
        $("#audio-meta").textContent =
          `${audioMeta.name} · ${recordSeconds} giây · Mô phỏng không lời`;
        $("#record").disabled = false;
        $("#record-stop").disabled = true;
        changed();
      };
      $("#audio-file").onchange = (e) => {
        const f = e.target.files[0];
        if (!f) return;
        if (
          f.size > 10 * 1024 * 1024 ||
          !(
            f.type.startsWith("audio/") ||
            /\.(mp3|m4a|wav|ogg|webm)$/i.test(f.name)
          )
        ) {
          toast("Chọn audio hợp lệ, tối đa 10 MB.");
          e.target.value = "";
          return;
        }
        selectedFile = f;
        audioMeta = {
          name: f.name,
          size: f.size,
          type: f.type,
          simulated: true,
        };
        $("#audio-meta").textContent =
          `${f.name} · Chỉ lưu metadata, không tải nội dung lên.`;
        changed();
      };
      $("#preview-speaking").onclick = () => {
        if (!text.value.trim()) {
          toast("Nhập kịch bản để phát bản đọc mô phỏng.");
          return;
        }
        player?.dispose();
        player = mountPlayer($("#speaking-player"), {
          text: text.value,
          label: "Bản đọc từ kịch bản, không phải giọng sinh viên",
        });
      };
    }
    const key=`lf.submission.3.${LFSession.scope}.${user.id}.${id}`;
    const state=$("[data-draft-state]",form);
    let debounce,dirty=0,active=true,pending=Promise.resolve();
    let lastSave=null;
    function saveDraft(){
      clearTimeout(debounce);
      pending=pending.catch(()=>{}).then(async()=>{
        if(!dirty||submitting)return;
        const serial=dirty, content=text.value, attachment=audioMeta;
        if(content.length>10000)throw Error("Tối đa 10.000 ký tự.");
        state.textContent="Đang lưu nháp…";
        await api.transaction((db,put)=>{
          const latest=db.drafts.find(d=>d.studentId===user.id&&d.assignmentId===id);
          if((latest?.revision||0)!==draftRev)throw Error("Có nháp mới hơn. Sao chép nội dung và tải lại.");
          put("drafts",{id:latest?.id,expectedRevision:draftRev,revision:draftRev+1,
            studentId:user.id,assignmentId:id,text:content,audioMeta:attachment,status:"draft"});
        });
        draftRev++;
        if(dirty===serial){
          dirty=0;
          try{sessionStorage.removeItem(key)}catch{}
          state.textContent=`Đã lưu nháp lúc ${when(now())}${sharedBackend?" trên máy chủ":" trên máy này"}`;
        }else retain();
        if(active)list();
      }).catch(error=>{
        state.textContent="Chưa lưu được. Giữ lại nội dung, kiểm tra đăng nhập và thử lại. "+error.message;
        throw error;
      });
      return pending;
    }
    function retain(){
      try{sessionStorage.setItem(key,JSON.stringify({text:text.value,audioMeta,rev:draftRev,sent:sub?.revision||0}));return true;}
      catch{state.textContent="Không lưu tạm được. Hãy sao chép nội dung trước khi thoát."}
    }
    function changed(){
      count();dirty++;state.textContent="Có thay đổi chưa lưu.";retain();
      clearTimeout(debounce);
      debounce=setTimeout(()=>saveDraft().catch(()=>{}),700);
    }
    text.oninput=changed;
    $("#save-draft").onclick=e=>busy(e.currentTarget,async()=>{
      if(!dirty)dirty++;
      await saveDraft();
      if(!dirty)toast("Đã lưu nháp, chưa nộp cho giảng viên.");
    });
    disposeDraft=()=>{
      active=false;clearTimeout(debounce);
      if(dirty&&!submitting){text.readOnly=true;lastSave=saveDraft().catch(()=>{});}
      disposeDraft=null;
      return lastSave;
    };
    try {
      const backup=JSON.parse(sessionStorage.getItem(key));
      if(backup && backup.rev===draftRev && backup.sent===(sub?.revision||0)){
        text.value=backup.text;audioMeta=backup.audioMeta;
        if(real){
          real.dispose();
          $(".lf-recording",form).outerHTML=recordingBox(audioMeta,false);
          real=mountRecording(form,id,audioMeta,meta=>{audioMeta=meta;changed()});
        }
        count();dirty++;state.textContent="Đã khôi phục nội dung trong tab, hãy kiểm tra và lưu nháp.";
      }else if(backup&&backup.text!==text.value){
        const box=document.createElement("details");
        box.innerHTML=`<summary>Có bản khác trong tab này. Xem để sao chép</summary><p style="white-space:pre-wrap">${esc(backup.text)}</p>`;
        form.prepend(box);
      }
    }catch{}
    if(sharedBackend)mountDraftReview($("#draft-review"),{assignmentId:id,read:()=>text.value});
    mountAI($("#draft-ai"), {
      remote:input=>({name:"draft",text:JSON.stringify({instructions:brief.description,text:input.text}),
        apply:r=>({suggestions:[r.feedback]})}),
      title: "Kiểm tra nháp trước khi nộp",
      getInput: () => ({ text: text.value, assignmentId: id }),
      validate: (input) => {
        if (!words(input.text).length)
          throw Error("Hãy nhập nội dung hoặc kịch bản trước khi kiểm tra.");
      },
      generate: (input) => preliminaryGrade(input.text, a),
      renderResult: (r) =>
        `<p><strong>${r.wordCount} từ</strong> · Từ khóa ${r.found.length}/${a.keywords?.length || 0}</p><ul>${r.suggestions.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>${textarea("suggestedText", "Bản sửa của bạn", text.value, 'maxlength="10000"')}<p class="note">Chỉ gợi ý tự kiểm tra, không phải điểm giảng viên. Công cụ không xác nhận phát âm hoặc độ đúng nội dung.</p>`,
      acceptLabel: "Dùng bản đã chỉnh",
      onAccept: async (_r, state) => {
        const updated = $("[name=suggestedText]", state).value;
        if (!updated.trim()) throw Error("Bản sửa không được trống.");
        text.value = updated;
        changed();
        toast("Đã cập nhật bản nháp. Chưa nộp bài.");
      },
      manual: () => text.focus(),
    });
    form.onsubmit = (e) => {
      e.preventDefault();
      if(submitting)return;
      if(real?.pending?.())return showFormError(form,"Dừng ghi rồi đính kèm hoặc bỏ bản nghe thử trước khi nộp.");
      if (recording) {
        showFormError(form, "Dừng ghi mô phỏng trước khi nộp.");
        return;
      }
      const value = text.value.trim();
      if(value.length<30||text.value.length>10000){
        showFormError(form,"Cần 30 ký tự sau khi bỏ khoảng trắng, tối đa 10.000 ký tự. Bài nói cần kịch bản kể cả khi gửi âm thanh.");
        return;
      }
      if(!confirm(`${sub?"Thay phiên bản đã nộp":"Nộp cho giảng viên"} · ${value.length} ký tự${audioMeta?.fileId?" và bản thu":""}?${past?" Bài sẽ được đánh dấu muộn.":""}`))return;
      busy($("[type=submit]", form), async () => {
        submitting=true;
        clearTimeout(debounce);text.readOnly=true;
        try{
        await pending.catch(()=>{});
        await api.transaction((current, put) => {
          const assignment = current.assignments.find((x) => x.id === id),
            existing = current.submissions.find(
              (s) => s.assignmentId === id && s.studentId === user.id,
            );
          if (
            (current.drafts.find(r=>r.assignmentId===id&&r.studentId===user.id)?.revision||0)!==draftRev||
            (existing?.revision||0)!==(sub?.revision||0) ||
            assignment.status !== "active" ||
            !assignment.studentIds.includes(user.id) ||
            existing?.status === "graded"
          )
            throw Error(
              "Bài giao đã thay đổi hoặc đã chấm. Hãy tải dữ liệu mới.",
            );
          if (!sharedBackend && Date.parse(assignment.dueAt)<now() && !assignment.allowLate)
            throw Error("Đã hết hạn nhận bài.");
          put("submissions", {
            ...existing,assignmentRevision:a.revision||0,draftRevision:draftRev,attempt:(existing?.attempt||(existing?1:0))+1,
            brief:{title:a.title,type:a.type,description:a.description,keywords:a.keywords,level:a.level,dueAt:a.dueAt,revision:a.revision,targetWords:a.targetWords},expectedRevision:sub?.revision||0,revision:(sub?.revision||0)+1,
            studentId: user.id,
            assignmentId: id,
            text: value,
            audioMeta,
            fileName: audioMeta?.name || "",
            submittedAt: new Date().toISOString(),
            status: "pending",
            score: null,
            feedback: "",
            gradedAt: null,
          });
          current.drafts = current.drafts.filter(
            (d) => !(d.studentId === user.id && d.assignmentId === id),
          );
        });
        dirty=0;
        try{sessionStorage.removeItem(key)}catch{}
        }catch(error){
          const kept=retain();
          showFormError(form,error.message+(kept?" Nháp trong tab này được giữ lại.":" Không lưu tạm được. Sao chép bài trước khi thoát."));
          return;
        } finally {text.readOnly=false;submitting=false}
        refreshGamify();
        toast("Đã nộp bài. Giảng viên có thể xem và chấm.", "success");
        celebrate(12);
        list();
        open(id);
      });
    };
  }
  $("#sub-search").oninput = list;
  $("#sub-skill").onchange = list;
  cleanup(() => {
    disposeDraft?.();
    real?.dispose();
    stopRecording();
    player?.dispose();
  });
  list();
  const id = Number(new URLSearchParams(location.search).get("assignment"));
  if (
    api
      .snapshot()
      .assignments.some(
        (a) =>
          a.id === id &&
          a.studentIds.includes(user.id) &&
          (a.status === "active" || api.snapshot().submissions.some(s=>s.assignmentId===id&&s.studentId===user.id)),
      )
  )
    open(id);
  // Màn rộng có sẵn cột chi tiết: mở luôn bài cần làm gần hạn nhất.
  else {
    if (id) toast("Không mở được bài trong đường dẫn: bài đã gỡ hoặc không giao cho bạn.");
    const first = isWide() && $("[data-assignment]");
    if (first) open(Number(first.dataset.assignment));
  }
}
