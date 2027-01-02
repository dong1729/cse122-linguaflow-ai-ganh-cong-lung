import {server} from "../runtime.js";
import {readObject} from "../services/device-memory.js";
import {begin,display,choose,finish} from "../domain/placement-demo.js";
import {speakLines,stop} from "../services/speech.js";
import {api,esc,icon,$,show,on,onListen,problem,stateNames,mailNames,skillNames,score,labels} from "./entry-ui.js";
const params=new URLSearchParams(location.search);
let attempt,config={},sample,lines,player;
const demoKey="lf.sample.placement.1";
const title="Kiểm tra trình độ";
const flight='<div class="flight"><img src="../assets/images/home/lumi-flight.webp" alt="Lumi bay trên máy bay giấy"></div>';
const card=html=>show(`<section class="narrow panel stack">${html}</section>`);
const button=(id,text)=>`<button class="primary" id="${id}">${text}</button>`;
const resume='<a href="placement.html">Quay lại bài đánh giá</a>';
const login='<a class="button primary" href="../index.html?login=1">Đăng nhập</a>';
const demo='<span class="pill">Bản mẫu · Chỉ lưu trên thiết bị</span>';
async function paper(action="",data){
  if(server){
    const url="placement/attempts"+(data?"/"+attempt.id+(action==="submit"?"/submit":""):"");
    return (await api(url,action?(data||{}):undefined,action==="choose"?"PATCH":action?"POST":"GET")).attempt;
  }
  const a=readObject(demoKey) || (action==="start"?begin(sample,true):null);
  if(!a)return null;
  if(action==="choose")choose(a,data,sample);
  if(action==="submit")finish(a);
  localStorage.setItem(demoKey,JSON.stringify(a));
  return display(a);
}
function intro(){
  show(`<section class="stage panel"><div>
    <span class="pill">${icon("target")} ${server?"18 câu · 12–15 phút":"6 câu mẫu · Khoảng 4 phút"}</span>
    <h1>Tìm điểm bắt đầu của bạn</h1>
    <p>Thử sức với ngôn ngữ trong ngữ cảnh, đọc và nghe. ${server?"Sau 6 câu đầu, Lumi sẽ chọn phần tiếp theo phù hợp. Có thể thêm 4 câu để kiểm tra lại.":"Bản minh họa không phân lớp chính thức và không thu thông tin cá nhân."}</p>
    <div class="row">${button("start","Bắt đầu kiểm tra "+icon("arrow-right"))}<button id="listen">${icon("headphones")} Thử âm thanh</button></div>
    <p><small>Không cần tài khoản. Từng câu được lưu sau khi bấm tiếp tục. Quay lại bằng cùng trình duyệt để làm tiếp.</small></p>
    <a href="trial.html">Học thử cùng Lumi</a></div>${flight}</section>`);
  on("#start",async()=>{attempt=await paper("start");render()});
  onListen("#listen",()=>listen(true));
}
let ticket=0;
function silence(){ticket++;stop();player?.pause()}
async function listen(test=false){
  silence();
  const mine=ticket;
  const line=test?"The next train leaves at ten. Can you hear this announcement?":server?(await api("placement/listen")).line:lines[attempt.question.track];
  // Người học đã bấm nghe lại hoặc sang câu khác trong lúc chờ máy chủ.
  if(mine!==ticket)return;
  if(server){
    try{
      player=new Audio("../api/placement/audio"+(test?"?test=1":""));
      await player.play();return;
    }catch{if(mine!==ticket)return}
  }
  if(await speakLines([line])===false)throw Error("Chưa phát được âm thanh. Kiểm tra loa hoặc chọn Chưa đo để bỏ qua phần này.");
}
function render(){
  silence();
  if(!attempt)return intro();
  if(attempt.result)return result();
  const {question:q,total,step,probe}=attempt;
  if(!q){
    card(`<h1>Sẵn sàng xem kết quả?</h1><p>Đã ghi nhận ${total} câu, kể cả những câu nghe bạn chọn chưa đo. Sau khi nộp, bạn sẽ nhận gợi ý học trong 7 ngày.</p>${button("submit","Nộp bài và xem kết quả")}`);
    on("#submit",async()=>{attempt=await paper("submit",{});render()});return;
  }
  card(`<div class="between"><span class="pill">${skillNames[q.skill]}</span><b>Câu ${step+1} / ${total}</b></div>
    <progress value="${step}" max="${total}" aria-label="Số câu đã lưu"></progress>
    ${probe?"<small>Bốn câu bổ sung giúp kiểm tra lại kết quả.</small>":""}
    ${q.passage?`<blockquote lang="en">${esc(q.passage)}</blockquote>`:""}
    ${q.track?`<button id="listen">${icon("headphones")} Nghe đoạn ghi âm · Có thể nghe lại</button>`:""}
    <h1 class="question" lang="en">${esc(q.prompt)}</h1>
    <div class="stack" lang="en">${q.options.map((v,i)=>`<button class="option" data-choice="${i}" aria-pressed="false"><span>${"ABC"[i]}</span>${esc(v)}</button>`).join("")}</div>
    <div class="between"><small>Đã lưu ${step} câu</small><button id="next" class="primary" disabled>Lưu và tiếp tục →</button></div>
    ${q.track?'<button id="skip">Lỗi âm thanh · Ghi chưa đo</button>':""}`);
  let choice;
  for(const b of document.querySelectorAll("[data-choice]"))b.onclick=()=>{
    choice=Number(b.dataset.choice);
    document.querySelectorAll("[data-choice]").forEach(el=>el.setAttribute("aria-pressed",String(el===b)));
    $("#next").disabled=false;
  };
  const answer=async value=>{
    attempt=await paper("choose",{choice:value,question:q.id});
    render();
  };
  onListen("#listen",()=>listen());
  on("#skip",()=>answer(null));
  on("#next",()=>answer(choice));
}
function result(){
  const r=attempt.result;
  card(`<div>${server?'<span class="pill">Gợi ý học tập · Không phải chứng chỉ CEFR</span>':demo}
    <h1>Khởi đầu ở ${esc(r.level)}</h1>${score(r)}</div>
    <details open><summary>7 ngày cùng Lumi</summary><ol>${r.plan.map(p=>`<li>${esc(p)}</li>`).join("")}</ol></details>
    ${button("apply",server?"Đăng ký học ở trình độ này":"Thử gửi hồ sơ mẫu")}
    <a href="trial.html">Tiếp tục học thử</a>`);
  on("#apply",()=>server?form():simulate("pending_verification"));
}
function simulate(state){
  localStorage.setItem(demoKey+".state",state);
  const next={pending_verification:["Xác minh email mẫu","pending"],pending:["Mô phỏng giảng viên duyệt","approved"],approved:["Kích hoạt mẫu","activated"]}[state];
  card(`${demo}<h1>${stateNames[state]}</h1><p>Hồ sơ minh họa · An Nhiên · demo@example.test</p>
    <div class="letter"><b>Hộp thư giả lập</b><p>Không tạo tài khoản máy chủ. Không gửi email.</p>${next?button("advance",next[0]):'<a href="register.html?from=home&try=dictation">Vào học bằng hồ sơ mẫu</a>'}</div>
    <button id="redo">Làm lại bài mẫu</button>`);
  on("#advance",()=>simulate(next[1]));
  on("#redo",()=>{localStorage.removeItem(demoKey);localStorage.removeItem(demoKey+".state");location.reload()});
}
function form(app){
  const c=app?.contact||{},test=config.testMail;
  const dial=c.dial||"+84";
  const phone=c.phone?.slice(dial.length)||"";
  card(`<div><span class="pill">Gợi ý ${esc((app||attempt).result.level)} · Kết quả đã lưu</span>
    <h1>Hồ sơ vào học</h1>
    <p>Giảng viên được phân công và quản trị viên dùng liên hệ để xét lớp và gửi thông tin kích hoạt. Thời hạn lưu sau khi đóng hồ sơ là ${config.retentionDays} ngày.</p>
    ${test?'<div class="letter">Hộp thư thử cục bộ. Chỉ dùng dữ liệu giả và email đuôi @example.test.</div>':""}
    ${app?.corrections.length?`<p>Cần sửa ${app.corrections.map(i=>labels[i]).join(", ")}. ${esc(app.message)}</p>`:""}</div>
    <form id="contact">
      <label>Họ và tên<input name="name" required minlength="2" maxlength="70" value="${esc(c.name)}"></label>
      <div class="two"><label>Mã quốc gia<input name="dial" list="countries" value="${esc(dial)}" required maxlength="4"></label>
      <datalist id="countries">${["+84","+1","+44","+81","+82","+65","+61"].map(v=>`<option value="${v}"></option>`).join("")}</datalist>
      <label>Số điện thoại<input type="tel" name="phone" value="${esc(phone)}" required maxlength="32"></label></div>
      <label>Email<input type="email" name="email" value="${esc(c.email)}" required maxlength="120"></label>
      ${button("send",app?"Cập nhật hồ sơ":"Gửi yêu cầu cấp tài khoản")}</form>${resume}`);
  on("#contact",async el=>status(await api("applications",{...Object.fromEntries(new FormData(el)),attempt:app?.attempt||attempt?.id,revision:app?.revision})));
}
function status(app){
  const m=app.mailbox;
  card(`<div><span class="pill">Hồ sơ ${esc(app.id)}</span><h1>${stateNames[app.state]}</h1>
    <p>Trình độ ${esc(app.level||app.result.level)} · ${app.verified?"Đã xác minh email":"Mở thư xác minh để chuyển hồ sơ tới giảng viên."}</p>
    <p>${esc(app.message)}</p><small>${mailNames[app.mail?.state]||""}</small></div>
    ${m?`<article class="letter"><b>Hộp thư thử · Không gửi ra ngoài</b><h2>${esc(m.subject)}</h2>
      <p>${esc(m.text.replace(/^.*#.*$/m,""))}</p><a id="mail" class="button primary" href="../${esc(m.path)}">Mở liên kết trong thư</a></article>`:""}
    <div class="row">${app.contact?'<button id="edit">Sửa thông tin</button>':""}
    ${app.state==="activated"?login:'<button id="refresh">Cập nhật trạng thái</button>'}
    ${["pending_verification","approved"].includes(app.state)?'<button id="resend">Gửi lại liên kết</button>':""}</div>
    <a href="trial.html">Tiếp tục học thử</a>`);
  on("#refresh",async()=>{config=await api("applications/me?id="+app.id);status(config.application)});
  on("#edit",()=>form(app));
  on("#resend",async()=>{
    await api("auth/resend-activation",{id:app.id});
    $("#resend").textContent="Đã yêu cầu · Tối thiểu 60 giây giữa hai lần";
  });
}
async function boot(){
  if(!server){
    ({sample,lines}=await import("../domain/sample.js"));
    const state=localStorage.getItem(demoKey+".state");
    if(state)return simulate(state);
  }else{
    const token=location.hash.slice(1).split("=");
    if(token[1]){
      history.replaceState(null,"",location.pathname);
      const activate=token[0]==="activate";
      card(`<h1>${activate?"Tạo mật khẩu đầu tiên":"Xác nhận và mở hồ sơ"}</h1>
        <form id="confirm">${activate?'<label>Mật khẩu · 10–200 ký tự<input type="password" name="password" autocomplete="new-password" required minlength="10" maxlength="200"></label>':""}
        ${button("confirm-link",activate?"Kích hoạt tài khoản":"Xác nhận")}</form><a href="?resend=1">Gửi lại liên kết</a>`);
      on("#confirm",async el=>{
        const app=await api(activate?"auth/activate":"applications/verify",{code:token[1],password:el.elements.password?.value});
        location.replace("placement.html?id="+app.id);
      });return;
    }
    if(params.has("resend")){
      card(`<h1>Gửi lại liên kết</h1><form id="again"><label>Email đã được duyệt<input name="email" type="email" required></label>${button("send","Gửi yêu cầu")}</form>${resume}`);
      on("#again",async el=>{await api("auth/resend-activation",{email:el.elements.email.value});card(`<p>Nếu có hồ sơ phù hợp, hệ thống sẽ xử lý yêu cầu. Kiểm tra cả thư rác.</p>${resume}`)});return;
    }
    config=await api("applications/me?id="+encodeURIComponent(params.get("id")||""));
    if(config.application)return status(config.application);
  }
  attempt=await paper();render();
}
boot().catch(problem);
// Links from the local mailbox can target the page already open.
window.addEventListener("hashchange",()=>{if(location.hash)boot().catch(problem)});
