import { dayKey } from "../domain/week.js";
import {sentence} from "./bridge.js";
import {dialogue} from "../domain/plans.js";
import {esc} from "../ui.js";
import {refreshGamify} from "../components/gamify.js";
import {speakLines,stop,voicePanel} from "../services/speech.js";
import {readWallet,transact,readyCoins} from "../services/wallet.js";
import {sharedBackend,hasWallet} from "../services/shared-backend.js";

const labels=["Nghe","Hiểu ý","Chép lời","Vận dụng"];
const feedback={
  2:"Hai giờ là giờ Ben có buổi thực hành. Nghe lại câu 2 để tìm đề xuất mới.",
  3:"Quán cà phê đóng lúc ba giờ. Đó có phải giờ hẹn không?",
  4:"Đúng rồi! Maya xác nhận gặp Ben ở phòng học tầng trên lúc bốn giờ.",
  6:"Sáu giờ là lúc phòng học đóng cửa. Hãy nghe lời xác nhận của Maya."
};
export function plans({api,user,cleanup}){
  const root=document.querySelector("#content");
  const saved=api.snapshot().listeningProgress.find(p=>p.studentId===user.id&&p.lessonId===-7001);
  let previous,attemptId=saved?.attemptId||crypto.randomUUID(),step=saved?.currentIndex||0;
  let data={...saved?.segments},lock=false,timer,playId=0;
  // Keep only unsent answers for this tab, account and attempt. Never cache credit or completion.
  const draftKey="lf.plans.pending.1."+(sharedBackend?"node.":"demo.")+user.id;
  let pending="";
  try{
    const raw=sessionStorage.getItem(draftKey);
    const savedInput=JSON.parse(raw||"null");
    if(savedInput&&savedInput.id===attemptId&&savedInput.step===step&&Date.now()-savedInput.at<86400000){
      if(step===2&&typeof savedInput.gap==="string")data.gap=savedInput.gap.slice(0,32);
      if(step===3&&typeof savedInput.reply==="string"){
        data.reply=savedInput.reply.slice(0,250);
        data.spoken=savedInput.spoken===true;
      }
      pending=raw;
    }else if(raw)sessionStorage.removeItem(draftKey);
  }catch{}
  const words=()=>api.snapshot().personalWords.find(w=>w.studentId===user.id&&w.word.toLowerCase()==="instead");
  root.innerHTML=`<div class="lf-lab">
    <a href="student-listening.html">← Thư viện nghe</a>
    <section class="listening-banner"><div><p class="eyebrow">LUYỆN NGHE · A2–B1 · 5 PHÚT</p><h1>A change of plans</h1>
    <p>Tìm giờ hẹn mới và nơi gặp của Maya và Ben.</p></div></section>
    <div class="lf-columns lf-study"><section class="card lf-panel"><div data-steps></div>
    <div data-work></div><p role="status" data-info></p></section>
    <aside><div class="card lf-panel"><h3>Đoạn hội thoại</h3>
    <div class="lf-actions"><button class="lf-btn lf-main" data-act="play">▶ Nghe cả đoạn</button><button class="lf-btn" data-act="stop">Dừng</button></div>
    <p data-audio role="status">Mẫu do AI soạn · Giọng tổng hợp</p>
    <details data-text><summary>Lời thoại · 6 câu</summary>
    ${dialogue.map((line,i)=>`<button class="lf-line" data-act="line" data-index="${i}"><b>▶ ${i+1} · ${i%2?"Ben":"Maya"}</b><span lang="en">${line}</span></button>`).join("")}
    </details><div data-voice></div></div></aside></div></div>`;
  const q=s=>root.querySelector(s),work=q("[data-work]"),note=q("[data-info]"),audio=q("[data-audio]");
  const dispose=voicePanel(q("[data-voice]"));
  cleanup(()=>{clearTimeout(timer);playId++;dispose();});
  const btn=(key,text,primary=false)=>`<button class="lf-btn ${primary?"lf-main":""}" data-act="${key}">${text}</button>`;
  async function persist(index){
    const sending=pending;
    const row={studentId:user.id,lessonId:-7001,attemptId,previous,assetRevision:1,currentIndex:index,segments:{...data},status:index===4?"completed":"in_progress"};
    await api.transaction((_,put)=>{
      put("listeningProgress",row);
      if(index===4&&row.segments.heard)put("progressLogs",{studentId:user.id,kind:"listening",resourceId:-7001,
        attemptId,eventId:"plans:"+attemptId,assetRevision:1,status:"completed",date:dayKey(Date.now()),minutes:5});
    });
    if(sending&&pending===sending){
      pending="";
      try{sessionStorage.removeItem(draftKey);}catch{}
    }
  }
  function draft(){
    clearTimeout(timer);
    if(step===2||step===3){
      const value=JSON.stringify({id:attemptId,step,at:Date.now(),gap:data.gap,reply:data.reply||"",spoken:!!data.spoken});
      try{sessionStorage.setItem(draftKey,value);pending=value;}catch{pending="";}
    }
    note.textContent="Đang lưu…";
    timer=setTimeout(async()=>{
      const current=step;
      try{
        await persist(current);
        if(!lock&&current===step&&!pending)note.textContent="Đã lưu bản nháp";
      }catch{
        if(current===step)note.textContent=pending
          ?"Chưa đồng bộ. Câu trả lời được giữ trong thẻ này. Kiểm tra kết nối hoặc đăng nhập lại cùng tài khoản."
          :"Chưa lưu được. Giữ trang mở và thử lại.";
      }
    },250);
  }
  async function move(to){
    clearTimeout(timer);
    playId++;stop();
    await persist(to);
    step=to;
    if(to===4)refreshGamify();
    render();
    work.querySelector("h2")?.focus();
  }
  let playing;
  async function play(index,slow=false){
    // Khi chọn sai, gợi ý đã tự phát. Bấm nút cùng lúc không ngắt giọng giữa câu.
    if (playing?.id === playId && playing.index === index && playing.slow === slow) return;
    const id=++playId;
    playing={id,index,slow};
    const ok=await speakLines(index==null?dialogue:[dialogue[index]],{
      ...(slow?{rate:.75}:{}),part:i=>{
        const n=index??i;
        audio.textContent="Đang phát câu "+(n+1)+" / 6 · "+(n%2?"Ben":"Maya");
        root.querySelectorAll("[data-index]").forEach(el=>el.classList.toggle("is-current",+el.dataset.index===n));
      }
    });
    if(id!==playId)return;
    playing=null;
    audio.textContent=ok?"Đã phát xong.":"Chưa nghe hết. Thử giọng khác hoặc đọc lời thoại.";
    if(!ok)q("[data-text]").open=true;
    if(ok&&index==null&&step<4){
      data.heard=true;
      note.textContent="Đã nghe hết đoạn. Hãy trả lời bằng điều bạn nhớ.";
      await persist(step);
    }
  }
  async function reward(){
    const area=q("[data-earn]");
    if(!area||!hasWallet||!data.heard)return;
    try{
      const w=await readWallet();
      const amount=readyCoins(w);
      area.innerHTML=(amount?`<h3>Bạn có ${amount} xu có thể nhận</h3>${btn("claim","Nhận ngay",true)} ${btn("later","Để sau")}`:
        `<p>Số dư · ${w.balance} xu</p>`)+`<p><a href="student-personal-learning.html#/rewards?tab=shop&item=scarf_sunrise">Thử Khăn Bình Minh →</a></p>`;
    }catch{area.innerHTML=btn("retry","Tải lại ví");}
  }
  function render(){
    note.textContent="";
    q("[data-steps]").innerHTML=labels.map((label,i)=>`<span class="${step>=i?"is-current":""}" ${step===i?'aria-current="step"':""}>${i+1} · ${label}</span>`).join("");
    const title=t=>`<h2 tabindex="-1">${t}</h2>`;
    if(!step)work.innerHTML=title("Nghe để tìm giờ hẹn")+`<p>Hai bạn đang đổi lịch. Chú ý xem mốc nào là giờ gặp và mốc nào là giờ đóng cửa.</p>
      ${btn("play","▶ Nghe cả đoạn",true)} ${btn("next",data.heard?"Trả lời câu hỏi →":"Tiếp tục →")}
      <p>Nếu không có âm thanh, bạn có thể đọc lời thoại để luyện hiểu. Chế độ đọc không ghi lượt nghe.</p>${btn("read","Luyện bằng lời thoại")}`;
    if(step===1)work.innerHTML=title("What time will they meet?")+`<div class="lf-choices">${[2,3,4,6].map(n=>`<button class="lf-btn" aria-pressed="${data.choice===n}" data-act="choice" data-choice="${n}">${n} pm</button>`).join("")}</div><p role="status">${feedback[data.choice]||"Chọn một mốc giờ."}</p>
      ${btn("clue","▶ Nghe gợi ý")} ${btn("next","Chép lời →",true)}`;
    if(step===2)work.innerHTML=title("Điền giờ hẹn")+`<p>Nghe câu 2 rồi điền một từ hoặc một số.</p><label>Could we meet at ___ instead?
      <input autocomplete="off" data-field="gap" maxlength="32" value="${esc(data.gap||"")}" placeholder="Giờ hẹn"></label>
      ${btn("slow","▶ Câu 2 · 0,75×")} ${btn("next","Kiểm tra →",true)}`;
    if(step===3)work.innerHTML=title("Đổi lịch bằng lời của bạn")+`<p>Đúng rồi · four (4). Đọc theo Ben, sau đó đổi sang một giờ khác.</p>
      <div class="lf-sense"><strong>instead</strong> /ɪnˈsted/ · thay vào đó<p>Could we meet at four <b>instead</b>?</p>
      ${btn("slow","▶ Nghe chậm")} ${btn("save",words()?"Đã lưu vào sổ từ":"Lưu từ instead")}</div>
      <label>Ví dụ · Could we meet at five instead?<input data-field="reply" maxlength="250" value="${esc(data.reply||"")}" placeholder="Nhập câu của bạn hoặc nói thành tiếng"></label>
      <label class="lf-check"><input type="checkbox" data-field="spoken" ${data.spoken?"checked":""}> Tôi đã tự nói câu mới</label>
      ${btn("next","Hoàn thành",true)}`;
    if(step===4){
      work.innerHTML=title(data.heard?"Đã hoàn thành bài nghe":"Đã luyện đọc hiểu")+`<p>Bạn đã nhận ra giờ hẹn mới và dùng mẫu câu đổi lịch. Ngày mai hãy thử đặt một câu khác với <b>instead</b>.</p>
      <div data-earn aria-live="polite"></div>${btn("again","Làm lượt mới")} <a href="student-dashboard.html">Về tổng quan</a>`;
      reward();
      if(words()){
        const extra=document.createElement("div");
        work.append(extra);sentence(extra,user.id);
      }
    }
    if(step>0&&step<4)work.insertAdjacentHTML("beforeend",btn("back","← Quay lại"));
  }
  work.oninput=e=>{
    const key=e.target.dataset.field;
    if(!key)return;
    data[key]=e.target.type==="checkbox"?e.target.checked:e.target.value;
    draft();
  };
  root.addEventListener("click",async e=>{
    const b=e.target.closest("[data-act]");
    if(!b||lock)return;
    const action=b.dataset.act;
    if(action==="stop"){playId++;stop();audio.textContent="Đã dừng";return;}
    if(["play","slow","line","clue"].includes(action)){
      try{await play(action==="play"?null:action==="line"?+b.dataset.index:action==="clue"&&[3,6].includes(data.choice)?3:1,action==="slow");}
      catch{note.textContent="Chưa lưu được. Hãy thử lại.";}
      return;
    }
    lock=true;b.disabled=true;
    // Keep the finish button unavailable during a pending vocabulary save.
    const next=action==="save" && q('[data-act="next"]');
    if(next)next.disabled=true;
    try{
      if(action==="read"){q("[data-text]").open=true;await move(1);}
      if(action==="choice"){
        data.choice=+b.dataset.choice;render();draft();
        if(data.choice!==4)void play(data.choice===2?1:3);
      }
      if(action==="next"){
        if(step===0&&!data.heard)throw Error("Hãy nghe hết đoạn hoặc chọn luyện bằng lời thoại.");
        if(step===1&&data.choice!==4)throw Error("Hãy chọn lại sau khi nghe gợi ý.");
        if(step===2&&!/^(4|four)$/i.test(data.gap?.trim()))throw Error("Nghe lại sau cụm “meet at” và thử một giờ khác.");
        if(step===3&&!data.reply?.trim()&&!data.spoken)throw Error("Hãy viết một câu hoặc xác nhận đã tự nói.");
        await move(step+1);
      }
      if(action==="save"){
        if(!words())await api.save("personalWords",{studentId:user.id,word:"instead",meaning:"thay vào đó",phonetic:"/ɪnˈsted/",sourceLessonId:-7001,sourceLine:2,source:"A change of plans",example:dialogue[1],nextReviewAt:new Date().toISOString(),status:"review"});
        b.textContent="Đã lưu vào sổ từ";
      }
      if(action==="back")await move(step-1);
      if(action==="claim"){
        const receipt=await transact("all");
        note.textContent="Đã nhận "+receipt.delta+" xu.";
        await reward();
      }
      if(action==="later")q("[data-earn]").textContent="Bạn có thể nhận tại Phần thưởng trong ngày.";
      if(action==="retry")await reward();
      if(action==="again"){
        previous=attemptId;attemptId=crypto.randomUUID();data={};await move(0);
      }
    }catch(err){note.textContent=err.message;if(action==="claim")await reward();}
    finally{b.disabled=false;if(next)next.disabled=false;lock=false;}
  });
  render();
  if(pending)note.textContent="Đã khôi phục câu trả lời trong thẻ này. Kiểm tra rồi tiếp tục để lưu.";
}
