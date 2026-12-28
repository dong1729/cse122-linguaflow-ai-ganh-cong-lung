import { reviewHub, rateCard } from "../domain/review-hub.js";
import { saveVideoWord } from "./video-word-store.js";
import * as week from "../domain/week.js";
import {resumeActivity} from "./resume.js";
import {initVoice,voicePanel,speakLines,stop} from "../services/speech.js";
import {readWallet} from "../services/wallet.js";
import { api as local } from "../api.js";
import { courseApi, sharedBackend, hasWallet, request } from "../services/shared-backend.js";
let api=local, connecting;
import { evaluateWritingPractice } from "../domain/ai-mock.js";
import { learnerMetrics } from "../domain/analytics.js";

/* Cầu nối giữa khu tự học (assets/member-experience, script thường) và Mock API chính.
 * Nguồn sự thật cho XP, chuỗi ngày, số từ đã nhớ, độ chính xác quiz là linguaflow.db.v1
 * (progressLogs, cardReviews, quizResults). Khu tự học chỉ nhận số qua sự kiện
 * "linguaflow:official-metrics" và hiển thị, không tự cộng dồn riêng. */

const activityKinds = {
  listen: "listening",
  speak: "speaking",
  read: "reading",
  write: "writing-practice",
  chat: "conversation",
  pron: "pronunciation",
  flash: "flashcard",
  exam: "exam",
  grammar: "grammar",
  focus: "focus",
  checkpoint: "path-checkpoint",
};

window.LF = window.LF || {};
import * as studio from "./studio.js";
window.LF.studio=studio;
window.LF.week=week;
function remind() {
  const lf=window.LF;
  if(document.visibilityState!=="visible"|| !memberId() || !lf.drafts || !lf.ui) return;
  const r=lf.drafts.read("weekReminder");
  if(!r?.enabled)return;
  const now=lf.drafts.now(), time=week.clock(now),today=week.dayKey(now);
  if(time!==r.time||r.last===today||week.quiet(time,r.from,r.to))return;
  if(lf.drafts.save("weekReminder",{...r,last:today}))lf.ui.toast("Đến giờ học · Mở Lịch để chọn bài",{icon:"clock"});
}
let reminder;
function startReminders(){
  clearInterval(reminder);
  if(memberId() && document.visibilityState==="visible" && window.LF.drafts?.read("weekReminder")?.enabled){
    remind();
    reminder=setInterval(remind,20000);
  }
}
window.LF.startReminders=startReminders;
document.addEventListener("visibilitychange",startReminders);
window.addEventListener("pageshow",startReminders);
window.addEventListener("pagehide",()=>clearInterval(reminder));
window.addEventListener("storage",e=>{if(e.key?.endsWith(".weekReminder"))startReminders()});
window.LF.voice={voicePanel,speakLines,stop};
window.LF.rubricEvaluate = evaluateWritingPractice;

window.LF.memberWriting=async promptId=>{
  await ready();
  return api.snapshot().writingPractices?.find(row=>row.studentId===memberId()&&row.promptId===promptId);
};
const memberId = () => Number(window.LF_MEMBER_USER_ID);

async function ready() {
  if (!local.snapshot()) await local.init();
  if (sharedBackend) {
    connecting ||= courseApi(local).catch(e=>{connecting=null;throw e;});
    api=await connecting;
  }
}

// Tính lại từ dữ liệu đã lưu rồi gửi sang khu tự học; lỗi thì giữ số cũ và báo nguồn chưa đồng bộ.
export async function publishOfficialMetrics(force = false) {
  const id = memberId();
  if (!id) return null;
  try {
    if (force === true && sharedBackend) connecting = null;
    await ready();
    const db = api.snapshot();
    const user = db.users.find((row) => row.id === id);
    if (user?.role !== "student" || user.status !== "active") return null;
    const metrics = learnerMetrics(db, id);
    window.LF.reviews=reviewHub(db,id);
    window.LF.reviewCard=async(card,rating)=>{
      if(memberId()!==id)throw Error("Hãy mở lại phiên học.");
      await rateCard(api,id,card.type,card.sourceId,rating,card.reviewAt);
      await publishOfficialMetrics();
    };
    window.LF.saveLex=async entry=>{
      if(memberId()!==id)throw Error("Hãy mở lại phiên học.");
      await saveVideoWord({api,user,word:entry.word,meaning:entry.vi,entry:{...entry,source:"LinguaFlow",phonetic:entry.ipa}});
      await publishOfficialMetrics();
    };
    window.LF.lexRecent=()=>{
      try{return JSON.parse(localStorage.getItem(`lf.lex.2.${LFSession.scope}.${id}`))?.filter(x=>typeof x?.key==="string"&&!x.reverse).slice(0,10)||[]}
      catch{return []}
    };
    window.dispatchEvent(new Event("lf:review-data"));
    window.LF.agenda=week.agenda(db,id);
    const resume=resumeActivity(db,user);
    window.LF.weekResume=resume.tag==="VIDEO"||resume.regular||resume.step>0&&!resume.finished ?
      {title:"Học tiếp · "+resume.title,href:resume.nextRoute,activity:resume.tag==="VIDEO"?"video":"listening"}:null;
    window.dispatchEvent(new Event("lf:agenda"));
    window.LF.postWords=[...new Set(db.progressLogs.filter(l=>l.studentId===id && l.kind==="flashcard" && l.status==="completed")
      .reverse().map(l=>(l.cardType==="personal"?db.personalWords:db.flashcards)?.find(c=>c.id===l.resourceId)?.word).filter(Boolean))].slice(0,3);
    if (sharedBackend && window.LF.data?.buildPath && window.LF.store?.getProfile?.()) {
      const steps=window.LF.data.buildPath(window.LF.store.getProfile()).flatMap(unit=>unit.lessons);
      metrics.pathDone=0;
      for(const row of db.progressLogs) {
        const step=steps[metrics.pathDone];
        if (step && row.source==="member-practice" && row.status==="completed" && row.kind===activityKinds[step.type]) metrics.pathDone++;
      }
    }
    metrics.days=[...new Set(db.progressLogs.filter(row=>row.studentId===id&&row.status==="completed"&&row.date).map(row=>row.date))];
    initVoice(id);
    if(hasWallet)await readWallet().catch(()=>null);
    window.LF.official = metrics;
    window.dispatchEvent(new CustomEvent("linguaflow:official-metrics", { detail: metrics }));
    return metrics;
  } catch {
    return null;
  }
}

window.addEventListener("linguaflow:member-completed", async ({ detail }) => {
  // Tương thích bản cũ: detail có thể là chuỗi loại hoạt động.
  const info = typeof detail === "string" ? { kind: detail } : detail || {};
  const kind = activityKinds[info.kind];
  const id = memberId();
  if (!kind || !id) return;
  try {
    await ready();
    await api.transaction((db, put) => {
      const user = db.users.find((row) => row.id === id);
      if (user?.role !== "student" || user.status !== "active") return;
      // Idempotency: cùng eventId (phát lại / hai tab) chỉ ghi một lần.
      if (info.eventId && db.progressLogs.some((log) => log.eventId === info.eventId)) return;
      put("progressLogs", {
        studentId: id,
        kind,
        source: "member-practice",
        status: "completed",
        eventId: info.eventId || null,
        xp: Math.max(0, Number(info.xp) || 0),
        minutes: info.kind === "write" ? 5 : 0,
        date: new Date().toLocaleDateString("en-CA"),
      });
    });
    await publishOfficialMetrics();
  } catch {
    window.LF.ui?.toast("Chưa đồng bộ lượt luyện vào Tổng quan. Tiến độ vẫn nằm trong khu tự học.", { icon: "info" });
  }
});

window.addEventListener("linguaflow:writing-sync", async ({ detail }) => {
  const id = memberId();
  if (!id || !detail?.promptId) return;
  try {
    await ready();
    await api.transaction((db, put) => {
      const user = db.users.find((row) => row.id === id);
      if (user?.role !== "student" || user.status !== "active") return;
      const old = (db.writingPractices || []).find(
        (row) => row.studentId === id && row.promptId === detail.promptId,
      );
      put("writingPractices", {
        ...old,
        studentId: id,
        promptId: detail.promptId,
        promptTitle: detail.promptTitle || old?.promptTitle || "",
        level: detail.level || old?.level || "B1",
        draftText: detail.draftText ?? old?.draftText ?? "",
        history: Array.isArray(detail.history) ? detail.history : old?.history || [],
        lastReviewedAt: detail.lastReviewedAt ?? old?.lastReviewedAt ?? null,
        status: detail.history?.length ? "reviewed" : "draft",
      });
    });
  } catch {
    /* Không chặn thao tác lưu nháp/lịch sử cục bộ của sinh viên trong linguaflow.member.v1 */
  }
});

// Tab khác (ví dụ Tổng quan) vừa ghi dữ liệu → tính lại để hai khu không lệch.
window.addEventListener("storage", async (event) => {
  if (sharedBackend || event.key !== "linguaflow.db.v1") return;
  // reload() chỉ đọc lại, không ghi → tránh vòng lặp storage event giữa hai tab.
  if (api.snapshot()) api.reload();
  publishOfficialMetrics();
});

if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",publishOfficialMetrics,{once:true});
else publishOfficialMetrics();
