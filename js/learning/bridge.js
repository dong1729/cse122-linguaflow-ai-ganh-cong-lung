import { dialogue } from "../domain/plans.js";
import { speakLines, stop } from "../services/speech.js";
import { esc } from "../ui.js";
import { wallet } from "../services/wallet.js";

const vnDate = ms=>new Date(ms+7*3600000).toISOString().slice(0,10);
const prefix=id=>"lf.lab.2."+LFSession.scope+"."+id+".";
function load(id,field){
  try{return JSON.parse(localStorage.getItem(prefix(id)+field))}catch{return null}
}
function store(id,field,data){
  try{localStorage.setItem(prefix(id)+field,JSON.stringify(data));return true}catch{return false}
}
export function enabled(id,key){return load(id,"off-"+key)!==true}
const btn=(key,label)=>`<button type="button" class="lf-btn" data-lab="${key}">${label}</button>`;
const note="Mục này lưu trên máy, không cộng điểm.";
export function settings(host,id){
  const items={sentence:"Một câu, nhiều kỹ năng",review:"Ôn lại lỗi",room:"Phòng học tuần này",card:"Bưu thiếp",model:"Gợi ý từ mô hình AI"};
  host.innerHTML=Object.entries(items).map(([key,name])=>`<label class="lf-check"><input type="checkbox" data-option="${key}" ${enabled(id,key)?"checked":""}> ${name}</label>`).join("")+
    `<p>Chỉ áp dụng cho tài khoản này trên trình duyệt hiện tại. ${note}</p>${btn("clear","Xóa luyện tập thử nghiệm")}<p role="status"></p>`;
  host.onchange=e=>{
    if(!e.target.dataset.option)return;
    if(!store(id,"off-"+e.target.dataset.option,!e.target.checked)){
      e.target.checked=!e.target.checked;
      host.querySelector("p[role]").textContent="Chưa lưu được lựa chọn.";
    }
  };
  host.querySelector("button").onclick=()=>{
    if(!confirm("Xóa câu đã luyện và kết quả ôn lỗi trên máy? Sổ từ và kết quả chính thức vẫn được giữ."))return;
    for(const key of ["sentence","review"])store(id,key,null);
    host.querySelector("p[role]").textContent="Đã xóa lượt luyện thử.";
  };
}
export function changedTime(text){
  const sentence=text.toLowerCase().replace(/[?!.]+$/,"").trim();
  return /\binstead\b/.test(sentence)&&/\b(meet|meeting|reschedule|move|start|come|talk|call|see)\b/.test(sentence)&&
    /\b(?:at|to|around|by)\s+(?:[1-9]|1[0-2]|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)(?::[0-5]\d)?(?:\s?[ap]\.?m\.?)?\b/.test(sentence)&&
    !/\b(?:at|to|around|by)\s+(?:four|4)(?::00)?(?:\s?[ap]\.?m\.?)?(?=\s|$)/.test(sentence);
}
export function sentence(host,id){
  if(!enabled(id,"sentence"))return;
  const state=load(id,"sentence")||{day:vnDate(Date.now())};
  store(id,"sentence",state);
  const today=vnDate(Date.now());
  function render(){
    const stage=1+Number(!!state.spoken)+Number(!!state.line)+Number(!!state.heard);
    host.innerHTML=`<section class="lf-bridge"><small>A CHANGE OF PLANS · CÂU 2</small>
      <h3>Một câu, nhiều kỹ năng · ${stage}/4</h3><p lang="en">${dialogue[1]}</p>
      <p><b>instead</b> · thay vào đó · đã lưu vào sổ từ</p>
      <progress aria-label="Tiến độ luyện câu" max="4" value="${stage}"></progress>
      <p>${state.heard?"Đã nghe trọn câu"+(state.heard>state.day?" vào ngày sau.":"."):today>state.day?"Đã đến lúc nghe lại.":"Nghe thử ngay hoặc quay lại ngày mai."}</p>
      ${btn("listen","▶ Nghe Ben")} ${btn("stop","Dừng")}
      ${!state.heard?btn("read","Tập viết bằng lời thoại"):""}
      <div data-compose ${state.heard||state.line?"":"hidden"}>
      ${!state.line?`<label>Đề xuất giờ khác với instead<input maxlength="180" autocomplete="off" placeholder="Could we meet at … instead?"></label>${btn("write","Thử câu mới")}`:
      `<p>Ben · <span lang="en">Four doesn't work for me. What time suits you?</span></p><p>Bạn · <b lang="en">${esc(state.line)}</b></p>
      ${state.spoken?"<p>Đã tự xác nhận nói. Không chấm phát âm.</p>":btn("speak","Tôi đã nói câu này với Ben")} ${btn("revise","Viết câu khác")}`}</div>
      <p role="status"></p><small>${note} Chỉ kiểm tra mẫu giờ và từ khóa.</small></section>`;
    if(!state.line)host.querySelector("input").value=state.draft||"";
  }
  let run=0;
  host.oninput=e=>{state.draft=e.target.value;store(id,"sentence",state)};
  host.onclick=async e=>{
    const key=e.target.closest("[data-lab]")?.dataset.lab;
    if(!key)return;
    const status=host.querySelector('[role=status]');
    if(key==="stop"){run++;stop();status.textContent="Đã dừng.";return}
    if(key==="listen"){
      const token=++run;
      status.textContent="Đang phát…";
      const heard=await speakLines([dialogue[1]]).catch(()=>false);
      if(token!==run||!host.isConnected)return;
      if(!heard){status.textContent="Chưa nghe trọn câu. Bạn có thể đọc và tập viết trước.";return}
      state.heard=vnDate(Date.now());
    }
    if(key==="read"){host.querySelector("[data-compose]").hidden=false;host.querySelector("input")?.focus();return}
    if(key==="write"){
      const text=host.querySelector("input").value.trim();
      if(!changedTime(text)){status.textContent="Thử dùng meet at, một giờ khác four và instead.";return}
      state.line=text;
    }
    if(key==="speak")state.spoken=true;
    if(key==="revise"){state.line="";state.spoken=false}
    const ok=store(id,"sentence",state);
    render();
    if(!ok)host.querySelector("[role=status]").textContent="Trình duyệt chưa lưu được lượt luyện.";
  };
  render();
}

function review(host,user,db){
  const seen=new Set(),rows=[];
  for(const attempt of [...db.quizResults].filter(r=>r.studentId===user.id).sort((a,b)=>String(b.completedAt).localeCompare(String(a.completedAt)))){
    const quiz=db.quizzes.find(q=>q.id===attempt.quizId&&q.status==="active");
    if(!quiz)continue;
    const questions=attempt.questionSnapshot||quiz.questions;
    for(const problem of attempt.wrongQuestions||[]){
      if(rows.length>=3||seen.has(problem.question))continue;
      const answer=problem.options?.[problem.answer];
      const i=questions.findIndex(q=>q.question===problem.question&&q.options[q.answer]===answer);
      const old=problem.options?.[attempt.answers?.[i]];
      if(!old||!answer||answer===old)continue;
      seen.add(problem.question);
      rows.push({problem,answer,old,key:String(attempt.id)+"."+i});
    }
  }
  if(!rows.length){host.innerHTML='<p>Chưa có lỗi đủ dữ liệu để ôn. <a href="student-quiz.html">Làm một bài mới</a></p>';return}
  const result=load(user.id,"review")||{};
  host.innerHTML=rows.map(({problem,answer,old,key},i)=>`<section class="lf-bridge">
    <h3>Nhớ lại đáp án · ${i+1}/${rows.length}</h3><p>${esc(problem.question)}</p>
    <p>Lần đầu · ${esc(old)}</p>
    <label>Thử viết lại đáp án đúng, không nhìn các lựa chọn<input autocomplete="off" maxlength="500"></label>
    ${btn("check","Đối chiếu")} ${btn("hear","Nghe đáp án")}
    <p role="status">${result[key]===undefined?"":result[key]?"Đã nhớ lại đúng.":"Thử lại để ghi nhớ."}</p>
    </section>`).join("");
  host.querySelectorAll("section").forEach((item,i)=>{
    const {answer,problem,key}=rows[i],msg=item.querySelector("[role=status]");
    const norm=x=>x.toLowerCase().replace(/[‘’]/g,"'").replace(/\s+/g," ").replace(/[\s.!?]+$/,"").trim();
    item.querySelector("[data-lab=check]").onclick=()=>{
      const text=item.querySelector("input").value;
      if(!text.trim()){msg.textContent="Nhập câu trả lời trước khi đối chiếu.";return}
      result[key]=norm(text)===norm(answer);
      msg.textContent=(result[key]?"Đã nhớ đúng. ":"Đáp án gốc · "+answer+". ")+(problem.explain||"");
      store(user.id,"review",Object.fromEntries(Object.entries(result).slice(-50)));
    };
    item.querySelector("[data-lab=hear]").onclick=async()=>{
      if(!(await speakLines([answer]).catch(()=>false)))msg.textContent="Chưa phát được. Đáp án · "+answer;
    };
  });
}
export function practice(host,user,db,logs){
  const dates=Array.from({length:7},(_,i)=>vnDate(Date.now()-(6-i)*86400000));
  const done=new Set(logs.filter(l=>l.status==="completed"&&dates.includes(l.date)).map(l=>l.date));
  const word=db.personalWords.some(w=>w.studentId===user.id&&w.word.toLowerCase()==="instead");
  if(word&&enabled(user.id,"sentence")){
    const part=document.createElement("details");
    part.className="card mb";part.innerHTML='<summary>Hẹn lại với Ben · Luyện câu đã lưu</summary><div></div>';
    (document.querySelector(".lf-today")||host).after(part);sentence(part.querySelector("div"),user.id);
  }
  if(enabled(user.id,"room")){
    const room=document.createElement("div");room.className="lf-week-room";
    const draw=()=>{
      const sky=wallet?.equipped?.scene==="theme_skyport";
      room.dataset.sky=String(sky);
      room.innerHTML=`<div><b>${sky?"Trạm Mây":"Thư viện của Lumi"}</b><br>${done.size}/7 ngày học gần nhất</div>
        <div aria-hidden="true">${dates.map(d=>`<i class="${done.has(d)?"lit":""}"></i>`).join("")}</div>`;
    };
    host.prepend(room);draw();
    if(!wallet)window.addEventListener("lf-wallet",draw,{once:true});
  }
  if(enabled(user.id,"review")){
    const part=document.createElement("details");
    part.innerHTML='<summary>Ôn lại lỗi từ quiz</summary><div></div>';host.append(part);review(part.querySelector("div"),user,db);
  }
}
