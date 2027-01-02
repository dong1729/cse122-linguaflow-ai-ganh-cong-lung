import { href, dateTime } from "../ui.js";
import { acceptsWork } from "../domain/assessment.js";

// W01 and W05 must point to the same accessible activity.
export function resumeActivity(db,user,now=Date.now()) {
  const listeningById = new Map(db.listeningLessons.filter((lesson) => lesson.status === "active").map((lesson) => [lesson.id, lesson]));
  const listening = (db.listeningProgress || [])
    .filter((item) => item.studentId === user.id && listeningById.has(item.lessonId))
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))[0];
  const listeningRoute = href("student-listening") + (listening ? `?lesson=${listening.lessonId}` : "");
  const plans=db.listeningProgress?.find(p=>p.studentId===user.id&&p.lessonId===-7001);
  const regular=listening&&listening.status!=="completed"&&(!plans||plans.status==="completed"||listening.updatedAt>plans.updatedAt);
  const finished=!regular&&plans?.status==="completed";
  let nextRoute=regular?listeningRoute:finished?href("student-flashcard"):href("student-listening")+"?lesson=plans";
  const step=regular?listening.currentIndex:plans?.currentIndex;
  let title=regular?listeningById.get(listening.lessonId).title:finished?"Ôn từ trong ngữ cảnh":"A change of plans";
  const upcoming=db.assignments.filter(a=>acceptsWork(a,now) && a.studentIds.includes(user.id) &&
    !db.submissions.some(s=>s.studentId===user.id&&s.assignmentId===a.id&&s.status!=="draft"))
    .sort((a,b)=>Date.parse(a.dueAt)-Date.parse(b.dueAt))[0];
  // Chỉ xét video còn mở, để một video vừa bị gỡ không che mất video đang xem dở khác.
  const openVideos=new Map((db.videoLessons||[]).filter(l=>l.status==="active").map(l=>[l.id,l]));
  const lastVideo=(db.videoProgress||[]).filter(v=>v.studentId===user.id&&openVideos.has(v.lessonId)&&v.status==="in_progress"&&(v.practiceCue||v.position>0))
    .sort((a,b)=>String(b.updatedAt).localeCompare(String(a.updatedAt)))[0];
  const video=openVideos.get(lastVideo?.lessonId);
  const resumeVideo=video&&((!regular&&!plans)||finished||lastVideo.updatedAt>(regular?listening:plans)?.updatedAt);
  const priorityDue=!resumeVideo&&!regular&&(!plans||finished)&&upcoming;
  let meta,detail,action,tag;
  if(resumeVideo){
    const cue=video.segments.findIndex(s=>String(s.id)===lastVideo.practiceCue);
    meta=cue>=0?`Câu ${cue+1} / ${video.segments.length}`:"Video đang xem";
    detail=({dictation:"Tiếp tục chép chính tả",cloze:"Điền từ còn thiếu",shadowing:"Luyện nói theo mẫu"})[lastVideo.practiceMode]||"Xem tiếp từ vị trí đã lưu.";
    nextRoute=href("student-video")+"?lesson="+video.id+(cue>=0?"&at="+Number(video.segments[cue].start):"");
    action="Xem tiếp";tag="VIDEO";title=video.title;
  }else if(priorityDue){
    nextRoute=href("student-submission")+"?assignment="+upcoming.id;
    tag="BÀI ĐƯỢC GIAO";title=upcoming.title;
    meta="Hạn "+dateTime(upcoming.dueAt);
    detail="Kiểm tra yêu cầu và bản nháp trước khi nộp.";action="Mở bài";
  }
  return { listening, listeningRoute, regular, step, finished, title, upcoming, nextRoute, meta, detail, action, tag };
}
