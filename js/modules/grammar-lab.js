import {api,esc,$,show,on,onListen,problem,flow} from "./entry-ui.js";
import {server} from "../runtime.js";
import {timeline} from "../domain/grammar-scenes.js";
import {course as lessons,trialLessons} from "../domain/grammar-course.js";
import {builder} from "./grammar-builder.js";
import {advance,memory,day} from "../domain/grammar-progress.js";
import {figure} from "../components/wardrobe.js";
import {speakLines,stop} from "../services/speech.js";
import {record} from "../domain/trial.js";
const params=new URLSearchParams(location.search);
const demoUser=JSON.parse(sessionStorage.getItem("linguaflow.session")||"null")?.id;
const demoSession=demoUser&&demoUser!==7;
let member,key,states={},legacy={},lesson,s,scene3d,epoch=0;
function dispose(){epoch++;scene3d?.destroy();scene3d=null;stop()}
window.addEventListener("pagehide",dispose);

const today=()=>day(Date.now());
const link='<button id="library">← Các bài học</button>';
const simple=html=>{show(`<section class="narrow panel stack">${link}${html}</section>`);on("#library",catalog)};
async function save(type,extra={}){
  const d={type,rev:s?.rev||0,lesson:lesson.id,...extra};
  if(member&&server)s=await api("grammar/attempts",d);
  else if(server&&!legacy[lesson.id]){
    const unit=trialLessons.indexOf(lesson.id);
    s=(await api("trial/usage",{group:"grammar",unit,action:d})).data.lab[lesson.id];
  }else{
    s=advance(lesson,s,d);
    if(server){
      legacy[lesson.id]=s;
      localStorage.setItem(key,JSON.stringify(legacy));
    }
  }
  states[lesson.id]=s;
  if(!server)localStorage.setItem(key,JSON.stringify(states));
}
async function open(index){
  lesson=lessons[index];
  s=states[lesson.id];
  if(!member){
    const unit=trialLessons.indexOf(lesson.id);
    if(unit===-1)throw Error("Bài này dành cho thành viên.");
    if(server)await api("trial/usage",{group:"grammar",unit});
    else{
      const data=JSON.parse(localStorage.getItem("lf.trial.3")||"{}");
      record(data,"grammar",unit);
      data.last="grammar";
      localStorage.setItem("lf.trial.3",JSON.stringify(data));
    }
    localStorage.setItem("lf.trial.last","grammar");
  }
  if(!s)await save("view");
  scene();
}
function catalog(){
  dispose();
  // Preserve scene identifiers when a guest receives only the sample subset.
  const cardKey=(l,i)=>l.id==="library"?2:i;
  const available=lessons.map((l,i)=>({l,i,s:states[l.id]})).filter(v=>member||trialLessons.includes(v.l.id))
    .sort((a,b)=>a.l.level.localeCompare(b.l.level));
  const last=available.slice().sort((a,b)=>(b.s?.updated||0)-(a.s?.updated||0))[0];
  const errors=available.flatMap(({l,i,s})=>(s?.errors||[]).map((e,j)=>({...e,i,j,title:l.title})));
  const due=available.filter(v=>v.s?.due<=today());
  if(!last)return show('<section class="panel"><h1>Ngữ pháp đang tạm đóng</h1><a href="student-dashboard.html">Về trang học</a></section>');
  show(`<div class="stack"><div class="between entry-banner"><div><span class="pill">${member?"Phòng học":"Học thử"} · Ngữ pháp theo tình huống</span>
    <h1>${member?"Ngữ pháp trong đời sống":"Các thì trong đời sống"}</h1></div><button class="primary" id="resume">${last.s?"Học tiếp":"Bắt đầu"} →</button></div>
    <div class="row"><button id="story">Lumi kể chuyện · Ba mốc thời gian</button><button id="compare">So sánh hai cách kể</button></div>
    ${member?`<div class="row grammar-filters" role="group" aria-label="Lọc bài theo trình độ">
      ${["Tất cả",...new Set(available.map(({l})=>l.level))].map((v,i)=>`<button data-filter="${v}" aria-pressed="${!i}">${v}</button>`).join("")}
      <span id="found" role="status">${available.length} bài</span></div>`:""}
    <div class="three lab-topics">${available.map(({l,i,s})=>`<button class="panel trial-tile" data-lesson="${cardKey(l,i)}" data-level="${l.level}">${figure(l.pose??[1,9,4][cardKey(l,i)],{},140)}
      <div class="pill">${l.level} · ${s?memory(s):"8–12 phút"}</div><h2>${l.title}</h2><p>${l.goal}</p><small lang="en">${l.pairs[0][0]}</small></button>`).join("")}</div>
    <div class="two"><section class="panel"><h2>Ôn hôm nay</h2>${due.map(({l,i})=>`<button data-review="${i}">${l.title} · 3 câu mới</button>`).join("")||"<p>Chưa có bài đến hạn. Lần ôn đầu cách buổi học một ngày.</p>"}</section>
    <details class="panel"><summary>Sổ lỗi · ${errors.length}</summary>${errors.map(e=>`<article><h3>${esc(e.title)}</h3><p>${esc(e.prompt)} · ${e.count} lần sai</p><b>${esc(e.fixed)}</b><p>${esc(e.why)}</p>
     <button data-flag="${e.i}-${e.j}" ${e.flagged?"disabled":""}>${e.flagged?"Đã đánh dấu":"Lời giải chưa phù hợp"}</button></article>`).join("")||"<p>Chưa có lỗi cần ôn.</p>"}</details></div>
    ${!member?'<a href="placement.html">Kiểm tra trình độ để mở thêm bài →</a>':""}</div>`);
  let choice=last;
  const filters=flow.querySelectorAll("[data-filter]");
  filters.forEach(button=>on('[data-filter="'+button.dataset.filter+'"]',()=>{
    const level=button.dataset.filter;
    filters.forEach(b=>b.setAttribute("aria-pressed",String(b===button)));
    const shown=available.filter(({l})=>level==="Tất cả"||level===l.level);
    choice=shown.slice().sort((a,b)=>(b.s?.updated||0)-(a.s?.updated||0))[0];
    $("#resume").textContent=choice.s?"Học tiếp →":"Bắt đầu →";
    $("#found").textContent=shown.length+" bài";
    flow.querySelectorAll("[data-lesson]").forEach(el=>el.hidden=level!=="Tất cả"&&el.dataset.level!==level);
  }));
  on("#resume",()=>open(choice.i));
  on("#story",async()=>{(await import("./grammar-story.js")).story(catalog)});
  on("#compare",async()=>{
    (await import("./grammar-story.js")).story(catalog,1);
    $("#answer0").closest("section").scrollIntoView({block:"start"});
  });
  available.forEach(({l,i})=>on('[data-lesson="'+cardKey(l,i)+'"]',()=>open(i)));
  due.forEach(v=>on('[data-review="'+v.i+'"]',()=>{lesson=v.l;s=v.s;review([])}));
  errors.forEach(e=>on('[data-flag="'+e.i+'-'+e.j+'"]',async()=>{lesson=lessons[e.i];s=states[lesson.id];await save("flag",{index:e.j});catalog()}));
}
function scene(){
  if(lesson.models)return builder(lesson,s,catalog,practice);
  const library=lesson.id==="library",routine=lesson.id==="routine";
  show(`<div class="stack"><div class="between">${link}<div class="row"><button id="big">Aa+</button><button id="motion" aria-pressed="false">Tắt 3D</button><button id="bilingual">Ẩn nghĩa Việt</button></div></div>
  <div class="lab"><section class="panel stack"><div><span class="pill">${lesson.level} · ${lesson.title}</span><h2>${library?"Muốn khoe số cuốn đã đọc xong, bạn sẽ chỉ vào đâu?":lesson.goal}</h2>
  ${library?"<p>14 giờ đến 16 giờ · Lumi đọc xong ba cuốn, đang đọc cuốn thứ tư.</p>":""}</div>
  <div class="scene">${figure(4,{},220)}<button class="books" id="books"><i></i><i></i><i></i>${library?"✓ 3 cuốn":routine?"↻ Mỗi ngày":"Hôm qua"}</button>
  <button class="dial" id="dial">${library?"14–16 giờ":"Bây giờ"}</button></div>
  <div class="track"><div class="between">${library?"<b>Hôm qua</b><b>14–16 giờ</b><b>16 giờ</b>":routine?"<b>Hôm qua</b><b>Thường lệ</b><b>Bây giờ</b>":"<b>Quá khứ</b><b>Hiện tại</b><b>Tương lai</b>"}</div>
  <input type="range" id="time" min="0" max="2" value="1" aria-label="Thay đổi mốc quan sát"><div id="mark" aria-live="polite"></div></div>
  <div class="two"><label>Chủ ngữ<select id="who"><option>Lumi</option><option>I</option><option value="she">She</option></select></label>
  <label>Cách nói<select id="style"><option value="positive">Khẳng định</option><option value="negative">Phủ định</option><option value="question">Nghi vấn</option></select></label></div>
  ${library?'<button id="since">Đổi for ↔ since</button>':""}</section>
  <section class="panel stack" id="explain"><h2>Quan sát và dự đoán</h2><p>Chạm chồng sách, đồng hồ hoặc kéo mốc thời gian để khám phá cách nói.</p></section></div></div>`);
  let since=false;
  function paint(speak=false){
    const t=Number($("#time").value);
    const {kind,parts,vi,reason}=timeline(lesson.id,t,$("#who").value,$("#style").value,since);
    const mark={past:"● Hôm qua · sự kiện đã qua",habit:"↻ Mỗi ngày · thói quen",now:"━ Ngay bây giờ · đang diễn ra",result:"✓ 16 giờ · ba cuốn đã xong",process:"━ 14 giờ đến 16 giờ · quá trình",future:"● Ngày mai · quyết định"}[kind];
    scene3d?.set(kind);
    $("#mark").textContent=mark;$("#time").setAttribute("aria-valuetext",mark);
    const books=["result","habit"].includes(kind)||!library&&!routine&&kind==="past";
    $("#books").setAttribute("aria-pressed",String(books));
    $("#dial").setAttribute("aria-pressed",String(!books));
    const sentence=parts.map(([w])=>w).join(" ");
    $("#explain").innerHTML=`<div class="row parts" lang="en">${parts.map(([w],i)=>`<button id="word${i}">${w}</button>`).join("")}</div>
    <div id="meaning" aria-live="polite" ${$("#bilingual").textContent.startsWith("Hiện")?"hidden":""}>${vi}</div>
    <button id="audio">Nghe cả câu</button><div class="slab" id="why">${reason}</div>
    <details><summary>So sánh dễ nhầm · 3 cặp</summary>${lesson.pairs.map(pair=>`<div class="two" lang="en"><p>${pair[0]}</p><p>${pair[1]}</p></div>`).join("")}${lesson.pitfalls.map(p=>`<p>${p}</p>`).join("")}</details>
    <button id="practice" class="primary">${s.finished?"Xem kết quả":s.attempts.length===6?"Vận dụng":"Luyện câu "+(s.attempts.length+1)+" / 6"} →</button>`;
    parts.forEach(([,desc],i)=>on("#word"+i,()=>$("#why").textContent=desc+" · "+reason));
    onListen("#audio",async()=>{if(await speakLines([sentence])===false)throw Error("Chưa tìm thấy giọng tiếng Anh. Hãy thử đọc theo câu mẫu.")});
    on("#practice",()=>{dispose();practice()});
    if(speak)speakLines([sentence]);
  }
  const motion=async off=>{
    dispose();
    const current=epoch;
    flow.classList.toggle("no3d",off);
    $("#motion").textContent=off?"Bật 3D":"Tắt 3D";$("#motion").setAttribute("aria-pressed",String(off));
    localStorage.setItem(key+".still",String(off));
    if(!off){
      try{
        const {libraryScene}=await import("../components/library-scene.js");
        if(epoch===current&&$(".scene"))scene3d=libraryScene($(".scene"));
      }catch{
        if(epoch===current&&$("#motion")){
          flow.classList.add("no3d");$("#motion").textContent="Thử lại 3D";
          $("#motion").title="Thiết bị chưa hỗ trợ. Dùng hình tĩnh và các nút như bình thường.";
        }
      }
    }
  };
  motion(localStorage.getItem(key+".still")==="true"||matchMedia("(prefers-reduced-motion: reduce)").matches||navigator.connection?.saveData);
  on("#motion",()=>motion(!flow.classList.contains("no3d")));
  on("#big",()=>flow.classList.toggle("big"));
  on("#bilingual",b=>{const hide=b.textContent.startsWith("Ẩn");b.textContent=hide?"Hiện nghĩa Việt":"Ẩn nghĩa Việt";if($("#meaning"))$("#meaning").hidden=hide});
  on("#library",catalog);
  on("#since",()=>{since=!since;$("#time").value=1;paint()});
  $("#time").oninput=$("#style").onchange=$("#who").onchange=()=>paint();
  on("#books",()=>{$("#time").value=library?2:routine?1:0;paint(true)});
  on("#dial",()=>{$("#time").value=routine?2:1;paint(true)});
  if(!library)paint();
}
function itemCard(item,i,heading,fn,hint=""){
  const order=(i%2===0)?[2,1]:[1,2];
  simple(`<b>${heading}</b><h2>${item[0]}</h2>${hint?`<div class="slab">${hint}</div>`:""}
  ${order.map(c=>`<button data-answer="${c}">${item[c]}</button>`).join("")}<button id="scene">Xem lại cảnh</button>`);
  order.forEach(c=>on('[data-answer="'+c+'"]',()=>fn(c)));on("#scene",scene);
}
function practice(){
  const i=s.attempts.length,err=s.errors.find(e=>e.index===i);
  if(s.finished)return summary();
  if(i===6){
    simple(`<h2>Vận dụng · ${s.independent}/6 câu đúng độc lập</h2>
      <form id="apply">${lesson.prompts.map((p,j)=>`<label>${p}<textarea name="answer" required minlength="5" maxlength="400"></textarea></label>`).join("")}
      <details><summary>Tự đối chiếu</summary><p>${lesson.pairs[0].join(" / ")}</p>Kiểm tra ý muốn nói, cấu trúc và ngữ cảnh. Chưa có giảng viên chấm.</details>
      <label class="inline"><input type="checkbox" name="self"> Tôi đã kiểm tra và thấy hai câu phù hợp</label><button class="primary">Lưu và hẹn ôn</button></form>`);
    on("#apply",async form=>{await save("apply",{text:new FormData(form).getAll("answer"),self:form.elements.self.checked});summary()});
    return;
  }
  const item=lesson.items[i];
  itemCard(item,i,"Câu "+(i+1)+"/6",async choice=>{
    await save("answer",{choice});
    if(s.attempts.length===i)return practice();
    simple(`<span class="pill">${choice===1?"Chính xác":"Cùng xem lại"}</span><h2>${item[0]}</h2><b>${item[1]}</b><p>${item[3]}</p><button id="next" class="primary">Tiếp theo →</button>`);
    on("#next",practice);
  },err?lesson.models?"Xem lại câu mẫu và đối chiếu cách nối các cụm. Thử lại một lần.":"Nhìn lại cảnh. Cách nói vừa chọn chưa khớp với mốc thời gian hoặc chủ ngữ. Thử lại một lần.":"");
}
function summary(){
  const last=s.reviews.at(-1);
  simple(`<span class="pill">${memory(s)}</span><h2>${s.independent}/6 câu đúng độc lập</h2>
    <p>${s.errors.length} câu cần gợi ý · Vận dụng ${s.applied?"đã tự đối chiếu":"cần xem thêm"}.</p>
    ${s.text.map(t=>`<blockquote lang="en">${esc(t)}</blockquote>`).join("")}
    ${last?`<p>Ôn gần nhất · ${last.correct}/3</p>`:""}
    <p>Hẹn ôn ${new Date(s.due*86400000).toLocaleDateString("vi-VN",{timeZone:"UTC"})}.</p>
    <button class="primary" id="return">Ôn hôm nay và sổ lỗi</button>`);
  on("#return",catalog);
}
function review(choices){
  const i=choices.length,offset=s.reviews.length%lesson.reviews.length;
  const item=lesson.reviews[(offset+i)%lesson.reviews.length];
  itemCard(item,i+offset,"Ôn lại · "+(i+1)+"/3",async choice=>{
    const next=choices.concat(choice);
    if(next.length<3)return review(next);
    await save("review",{choices:next});
    simple(`<h2>Ôn tập · ${s.reviews.at(-1).correct}/3</h2>${next.map((v,j)=>{const q=lesson.reviews[(offset+j)%lesson.reviews.length];return `<p>${v===1?"✓":"Cần ôn"} · ${q[0]}<br>${q[1]} · ${q[3]}</p>`}).join("")}<button id="return">Xem lịch</button>`);
    on("#return",summary);
  });
}
async function boot(){
  const session=server?(await api("auth/session")).user:null;
  member=!params.has("trial")&&(server?session?.role==="student":!!demoSession);
  if(!member&&server){
    const {features,data}=await api("trial/usage");
    states=data.lab||{};
    if(features.grammar.mode!=="open"||!features.grammar.limit)throw Error(features.grammar.message||"Chưa mở học thử ngữ pháp.");
  }
  if(member){$("#back").textContent="Về bài học";$("#back").href="student-grammar.html"}
  else{$("#back").textContent="Học thử";$("#back").href="trial.html"}
  key="lf.lab.1."+(server?"server":"demo")+"."+(member?session?.id||demoUser:"trial");
  if(server&&member)states=await api("grammar/attempts");
  else if(!server)states=JSON.parse(localStorage.getItem(key)||"{}");
  else{
    // Old drafts stay on this device. Never send previous local answers as a new guest.
    legacy=JSON.parse(localStorage.getItem(key)||"{}");
    for(const id of Object.keys(legacy))if(states[id])delete legacy[id];
    states={...legacy,...states};
  }
  if(server&&!member){
    const note=document.createElement("p");
    note.className="trial-note";
    note.textContent=Object.keys(legacy).length
      ?"Bài cũ trên máy vẫn được giữ riêng. Các bài bắt đầu mới được lưu theo phiên thử."
      :"Tiến độ, câu tự viết và lỗi được lưu theo phiên thử. Chỉ chuyển sang tài khoản khi bạn đồng ý.";
    flow.before(note);
  }
  if(params.get("story")==="1")return (await import("./grammar-story.js")).story(catalog);
  const index=lessons.findIndex(l=>l.id===params.get("lesson"));
  if(index!==-1&&(member||trialLessons.includes(lessons[index].id)))return open(index);
  catalog();
}
boot().catch(problem);
