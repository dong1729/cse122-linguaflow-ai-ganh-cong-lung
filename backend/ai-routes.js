import {aiStatus,runAI} from "./ai-provider.js";
import {features} from "./ai-usage.js";
import {maxTurns} from "./ai-store.js";
import * as tasks from "./ai-tasks.js";
const fail=(status,message)=>{throw Object.assign(Error(message),{status})};

// Features by role. The browser hides what is off, and every call checks again.
const roles={student:["tutor","draft","practice"],teacher:["grading","authoring"],admin:[]};
// The learner modules an administrator can close on the "Điều hành" page.
const modules={tutor:"chat",draft:"classroom",practice:"quiz"};

export async function aiRoute(req,url,{shared,user,body,signal,attempts,send}){
  const route=url.pathname.slice("/api/ai".length);
  const only=role=>{if(user.role!==role)fail(403,"Tài khoản không có quyền thao tác.")};
  if(route==="/admin"){
    only("admin");
    if(req.method==="POST")shared.aiUsage.save(user,await body(req),shared.audit);
    else if(req.method!=="GET")fail(405,"Phương thức không hỗ trợ.");
    return {...shared.aiUsage.report(Number(url.searchParams.get("days")||7)),status:aiStatus()};
  }
  if(!["GET","POST"].includes(req.method))fail(405,"Phương thức không hỗ trợ.");
  const open=feature=>{
    const rule=modules[feature]&&shared.journey.caps(user)[modules[feature]];
    if(rule&&!rule.allowed)fail(403,rule.message||"Tính năng này đang tạm khóa.");
  };
  if(route===""&&req.method==="GET"){
    return {providers:aiStatus().providers.map(p=>p.label),ready:aiStatus().enabled,
      features:Object.fromEntries((roles[user.role]||[]).map(f=>[f,shared.aiUsage.allowance(user,f)]))};
  }
  const input=req.method==="POST"?await body(req):null;
  if(input!==null&&(typeof input!=="object"||Array.isArray(input)))fail(400,"Yêu cầu không hợp lệ.");
  // One gate for every call that leaves this server: consent by provider name, pace, then the daily limits.
  function ask(feature,job,validate){
    const {accepted,providers}=input;
    if(accepted!==true||!Array.isArray(providers)||!providers.length||providers.length>5||!providers.every(p=>typeof p==="string"))
      fail(422,"Hãy xác nhận gửi nội dung tới dịch vụ AI.");
    if(!attempts.take("ai:"+user.id,10,60000))fail(429,"Bạn gửi hơi nhanh. Hãy đợi một phút.");
    return shared.aiUsage.run(user,feature,()=>runAI(job,{signal,allow:providers,validate,...(send?{send}:{})}));
  }
  const store=shared.aiStore;

  if(route==="/tutor"){
    only("student");
    if(!input){
      const id=url.searchParams.get("id");
      return id?store.chat(user.id,Number(id)):{chats:store.chats(user.id)};
    }
    if(input.action==="delete"){store.deleteChat(user.id,input.id);return {chats:store.chats(user.id)}}
    open("tutor");
    if(input.action==="start"){
      const scenario=tasks.checkScenario(input.scenario);
      store.room(user.id);
      const {value,label}=await ask("tutor",tasks.tutorJob(scenario,[]),v=>tasks.checkTutor(v));
      return {...store.startChat(user.id,scenario,{text:value.reply,hint:value.hint}),provider:label};
    }
    const chat=store.chat(user.id,input.id);
    if(chat.summary)fail(409,"Cuộc hội thoại đã kết thúc. Hãy bắt đầu cuộc mới.");
    if(input.action==="say"){
      if(store.learnerTurns(chat.turns)>=maxTurns)fail(409,`Đã đủ ${maxTurns} lượt. Hãy xem tổng kết.`);
      const message=tasks.clean(input.text,600,"Câu trả lời");
      const {value,label}=await ask("tutor",tasks.tutorJob(chat.scenario,chat.turns,message),v=>tasks.checkTutor(v,message));
      const {reply,hint,...review}=value;
      return {...store.saveChat(user.id,chat.id,chat.turns,{turns:[...chat.turns,{by:"learner",text:message,...review},{by:"lumi",text:reply,hint}]}),provider:label};
    }
    if(input.action==="finish"){
      if(store.learnerTurns(chat.turns)<2)fail(409,"Hãy trả lời ít nhất 2 lượt rồi xem tổng kết.");
      const {value,label}=await ask("tutor",tasks.summaryJob(chat.scenario,chat.turns),v=>tasks.checkSummary(v,chat.turns));
      return {...store.saveChat(user.id,chat.id,chat.turns,{turns:chat.turns,summary:value}),provider:label};
    }
    fail(400,"Thao tác không hợp lệ.");
  }
  if(route==="/grade"&&input){
    only("teacher");
    // The text comes from the database, so a teacher can only send work from their own class.
    const data=shared.courses.snapshot(user),row=data.submissions.find(s=>s.id===input.submissionId);
    const assignment=data.assignments.find(a=>a.id===row?.assignmentId&&a.teacherId===user.id);
    if(!assignment)fail(404,"Không tìm thấy bài trong hàng chờ của bạn.");
    const work=tasks.clean(row.text,10000,"Bài nộp");
    const {value,label}=await ask("grading",tasks.gradeJob({...assignment,...row.brief},work),v=>tasks.checkGrade(v,work));
    return {...value,provider:label,submissionId:row.id,attempt:row.attempt||1};
  }
  if(route==="/draft"&&input){
    only("student");open("draft");
    const data=shared.courses.snapshot(user),assignment=data.assignments.find(a=>a.id===input.assignmentId&&a.studentIds.includes(user.id));
    if(!assignment||assignment.status!=="active")fail(404,"Không tìm thấy bài tập đang mở.");
    if(data.submissions.some(s=>s.assignmentId===assignment.id&&s.studentId===user.id&&s.status==="graded"))fail(409,"Bài đã được chấm.");
    const work=tasks.clean(input.text,10000,"Bản nháp");
    if(work.length<30)fail(422,"Viết ít nhất 30 ký tự rồi xin nhận xét.");
    const {value,label}=await ask("draft",tasks.draftJob(assignment,work),v=>tasks.checkDraft(v,work));
    return {...value,provider:label};
  }
  if(route==="/questions"&&input){
    only("teacher");
    const {kind,count,level,existing=[]}=input;
    if(!["quizzes","listeningLessons"].includes(kind)||!Number.isInteger(count)||count<1||count>10||!["A1","A2","B1","B2","C1","C2"].includes(level)||
      !Array.isArray(existing)||existing.length>10||!existing.every(q=>typeof q==="string"&&q.length<=500))fail(400,"Kiểm tra số câu và cấp độ.");
    const options={source:tasks.clean(input.source,4000,"Nguồn"),kind,count,level,existing};
    if(options.source.split(/\s+/).length<30)fail(422,"Nguồn cần ít nhất 30 từ để tạo câu hỏi có dẫn chứng.");
    const {value,label}=await ask("authoring",tasks.questionJob(options),v=>tasks.checkQuestions(v,options));
    return {...value,provider:label};
  }
  if(route==="/practice"){
    only("student");
    const wrong=()=>tasks.mistakes(shared.courses.snapshot(user).quizResults.filter(r=>r.studentId===user.id));
    if(!input)return {mistakes:wrong(),sets:store.practices(user.id)};
    if(input.action==="submit")return store.submitPractice(user.id,input.id,input.answers);
    if(input.action!=="create")fail(400,"Thao tác không hợp lệ.");
    open("practice");
    const rows=wrong();
    if(!rows.length)fail(409,"Bạn chưa có câu sai nào đã lưu. Hãy làm một bài trắc nghiệm trước.");
    const {value,label}=await ask("practice",tasks.practiceJob(rows,user.level||"B1"),v=>tasks.checkPractice(v,rows));
    return {...store.addPractice(user.id,value),provider:label};
  }
  fail(404,"Không tìm thấy chức năng AI.");
}
