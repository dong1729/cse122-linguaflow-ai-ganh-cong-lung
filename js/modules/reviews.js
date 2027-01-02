import {api,esc,$,show,on,problem,stateNames,mailNames,score,labels} from "./entry-ui.js";
import {course as lessons} from "../domain/grammar-course.js";
import {auditLabel} from "../domain/audit-labels.js";
const options=(rows,selected)=>rows.map(([k,v])=>`<option value="${esc(k)}" ${String(k)===String(selected)?"selected":""}>${esc(v)}</option>`).join("");
const levels=["A1","A2","B1","B2","C1","C2"].map(l=>[l,l]);
let data,filter={find:new URLSearchParams(location.search).get("application")||""},current,session;
const teachers=()=>data.teachers.map(t=>[t.id,t.name]);
const plain=s=>String(s).trim().toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").replaceAll("đ","d");
const date=v=>new Date(v).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"});
const local=v=>new Date(Date.parse(v)+7*3600000).toISOString().slice(0,10);
const mail=a=>esc(mailNames[a.mail?.state]||"Chưa có thư");
// Ghi chú và lời nhắn chỉ nằm trên biểu mẫu, nên hỏi trước khi vẽ lại hồ sơ.
const typed=()=>["note","message"].some(name=>$("#decision")?.elements[name].value.trim());
const leave=()=>!typed()||confirm("Ghi chú hoặc lời nhắn chưa gửi. Bỏ nội dung đã nhập?");
window.addEventListener("beforeunload",e=>{if(typed()){e.preventDefault();e.returnValue=true}});
async function load(id){
  data=await api("reviews");
  $("#back").href=(data.admin?"admin":"teacher")+"-dashboard.html";
  show(`<div class="between entry-banner"><div><span class="pill">${data.admin?"Quản trị":"Giảng viên"} · ${data.rows.filter(r=>r.state==="pending").length} chờ duyệt</span>
    <h1>Hồ sơ đầu vào</h1></div><button id="reload">Làm mới</button></div>
    <details class="panel" id="class-practice">
      <summary>Bản đồ lỗi ngữ pháp theo lớp</summary>
      <div class="stack" id="class-map" aria-live="polite"></div>
    </details>
    <section class="split"><div class="stack panel">
      <form id="filters"><label>Tìm theo tên, email, mã hoặc lớp<input name="find" type="search" value="${esc(filter.find)}"></label>
      <select aria-label="Trạng thái" name="state">${options([["","Mọi trạng thái"],...Object.entries(stateNames)],filter.state)}</select>
      <details ${filter.level||filter.after||filter.hours||filter.teacher?"open":""}><summary>Lọc thêm</summary>
        <label>Trình độ<select name="level">${options([["","Tất cả"],...levels],filter.level)}</select></label>
        <label>Gửi từ ngày<input type="date" name="after" value="${esc(filter.after)}"></label>
        <label>Số giờ chờ tối thiểu<input type="number" name="hours" min="0" value="${esc(filter.hours)}"></label>
        ${data.admin?`<label>Người xử lý<select name="teacher">${options([["","Tất cả"],["0","Chưa phân"],...teachers()],filter.teacher)}</select></label>`:""}</details></form>
      <div class="list" id="rows"></div>
      ${data.admin?`<details><summary>Quyền duyệt theo lớp</summary><form id="grant">
        <label>Giảng viên<select required name="teacher">${options(teachers())}</select></label>
        <label>Mã lớp<input required name="classId"></label><button>Cấp quyền</button></form>
        ${data.grants.map((g,i)=>`<button data-revoke="${i}">Thu hồi · ${esc(g.classId)} · ${esc(data.teachers.find(t=>t.id===g.teacher)?.name)}</button>`).join("")}</details>`:""}
      </div><section id="detail" class="panel stack" tabindex="-1"><p>Chọn hồ sơ để xem kết quả và lịch sử xét duyệt.</p></section></section>`);
  $("#class-practice").ontoggle=async e=>{
    const panel=$("#class-map");
    if(!e.target.open){panel.replaceChildren();return}
    panel.textContent="Đang tổng hợp theo lớp…";
    try{
      const report=await api("grammar/groups");
      if(e.target.open)renderMap(panel,report);
    }catch(err){panel.textContent=err.message}
  };
  on("#reload",()=>leave()&&load(current));
  on("#grant",async form=>{if(!leave())return;await api("reviews/grant",{teacher:Number(form.elements.teacher.value),classId:form.elements.classId.value});await load(current)});
  data.grants.forEach((g,i)=>on('[data-revoke="'+i+'"]',async()=>{if(!leave())return;await api("reviews/grant",{...g,remove:true});await load(current)}));
  $("#filters").oninput=list;
  $("#filters").onsubmit=e=>e.preventDefault();
  list();
  if(id&&data.rows.some(r=>r.id===id))await detail(id);
}
function list(){
  filter=Object.fromEntries(new FormData($("#filters")));
  const rows=data.rows.filter(r=>plain(r.name+" "+r.id+" "+(r.classId||"")+" "+r.email).includes(plain(filter.find))&&
    (!filter.state||filter.state===r.state)&&(!filter.level||filter.level===r.level)&&(!filter.after||local(r.created)>=filter.after)&&
    (!filter.hours||Date.now()-Date.parse(r.created)>=Number(filter.hours)*3600000)&&(!filter.teacher||Number(filter.teacher)===(r.reviewer||0)));
  $("#rows").innerHTML=rows.map(r=>`<button data-file="${r.id}" aria-current="${current===r.id}"><b>${esc(r.name)} · ${r.level}</b>
    <br>${stateNames[r.state]} · ${esc(r.classId||"Chưa phân lớp")}<br><small>${esc(r.email)} · ${esc(r.phone)}<br>${date(r.created)}</small></button>`).join("")||"<p>Không có hồ sơ phù hợp.</p>";
  rows.forEach(r=>on('[data-file="'+r.id+'"]',()=>leave()&&detail(r.id)));
}
async function detail(id){
  const a=await api("reviews?id="+id);
  current=id;list();
  const host=$("#detail");
  host.innerHTML=`<div><span class="pill">${stateNames[a.state]} · ${a.id}</span>
    <h2>${esc(a.name)} · ${a.result.level}</h2><p>${esc(a.email)} · ${esc(a.phone)}<br>${a.verified?"Đã xác minh":"Chưa xác minh"} · ${mail(a)}</p>
    ${score(a.result)}</div>
    ${data.admin&&!["approved","activated"].includes(a.state)?`<form id="assign" class="slab">
      <label>Giảng viên<select name="teacher">${options([["","Chưa phân"],...teachers()],a.reviewer)}</select></label>
      <label>Lớp<input name="classId" value="${esc(a.classId)}"></label><button>Lưu phân công</button></form>`:""}
    ${a.state==="pending"?`<form id="decision">
      <label>Quyết định<select name="action">${options([["approve","Duyệt và cấp tài khoản"],["changes","Cần bổ sung"],["reject","Không cấp"]])}</select></label>
      <div id="target" class="two"><label>Trình độ<select name="level">${options(levels,a.result.level)}</select></label>
        <label>Lớp<input name="classId" value="${esc(a.classId)}" ${data.admin?"":"readonly"}></label></div>
      <label>Ghi chú nội bộ · Không gửi trong thư<textarea name="note"></textarea></label>
      <div id="fields" hidden>${Object.entries(labels).map(([k,v])=>`<label class="inline"><input type="checkbox" name="fields" value="${k}"> ${v}</label>`).join(" ")}</div>
      <div id="public" hidden><label>Lời nhắn gửi học viên<textarea name="message"></textarea></label></div>
      <button id="preview" type="button">Xem trước quyết định</button>
      <div id="confirmation" hidden><p class="slab" id="summary"></p><button class="primary" id="decide">Xác nhận quyết định</button></div>
    </form>`:""}
    ${a.enrollment?`<p>Lớp ${esc(a.enrollment.classId)} · ${a.enrollment.level} · ${date(a.enrollment.startAt)}</p>`:""}
    ${a.state==="rejected"&&data.admin?'<button id="reopen">Mở lại hồ sơ</button>':""}
    <details><summary>Lịch sử · ${a.history.length} thay đổi</summary>${a.history.map(h=>`<p>${date(h.at)} · ${esc(auditLabel("admission."+h.action))} · ${h.actor?esc(h.actorName||"Tài khoản #"+h.actor):"Học viên"}<br>${esc(h.note)} ${esc(h.message)}</p>`).join("")}</details>`;
  if(innerWidth<=760)host.focus();
  let key=crypto.randomUUID();
  async function decide(action,extra={}){
    await api("reviews/"+id+"/decision",{...extra,action,expectedRevision:a.revision,requestId:key});
    await load(id);
  }
  on("#assign",f=>leave()&&decide("assign",{teacher:Number(f.elements.teacher.value)||null,classId:f.elements.classId.value}));
  on("#reopen",()=>decide("reopen"));
  const form=$("#decision");
  if(!form)return;
  const read=()=>Object.fromEntries(new FormData(form));
  form.oninput=()=>{
    key=crypto.randomUUID();
    const {action}=read();
    $("#confirmation").hidden=true;
    $("#target").style.display=action==="approve"?"grid":"none";
    $("#fields").hidden=action!=="changes";
    $("#public").hidden=action==="approve";
  };
  // Kiểm tra trước những gì máy chủ bắt buộc, để không mở bản xem trước trống rồi mới báo lỗi.
  function missing(d){
    if(d.action==="approve"&&!d.classId.trim())
      return [data.admin?"classId":"action",data.admin?"Hãy nhập mã lớp.":"Hồ sơ chưa có lớp. Nhờ quản trị viên phân công lớp trước khi duyệt."];
    if(d.action==="approve"&&d.level!==a.result.level&&!d.note.trim())return ["note","Ghi lý do điều chỉnh trình độ vào ghi chú nội bộ."];
    if(d.action==="reject"&&!d.note.trim())return ["note","Ghi lý do không cấp vào ghi chú nội bộ."];
    if(d.action==="changes"&&!form.querySelector("[name=fields]:checked"))return ["action","Chọn ít nhất một trường cần học viên sửa."];
    if(d.action!=="approve"&&!d.message.trim())return ["message","Viết lời nhắn gửi học viên."];
  }
  on("#preview",()=>{
    const d=read(),gap=missing(d);
    if(gap){
      $("#confirmation").hidden=true;
      form.elements[gap[0]].focus();
      $("#problem").textContent=gap[1];
      return;
    }
    $("#summary").textContent=d.action==="approve"?
      `Gửi tới ${a.email} · LinguaFlow đã duyệt tài khoản học của bạn. Lớp ${d.classId||"(chưa chọn)"} · ${d.level} · Quyền học viên sau khi kích hoạt. Bài đầu tiên là Lumi ở thư viện. Liên kết dùng một lần trong 24 giờ.`:d.message;
    $("#confirmation").hidden=false;
  });
  on("#decision",()=>{
    if($("#confirmation").hidden)throw Error("Hãy xem trước quyết định.");
    return decide(read().action,{...read(),fields:new FormData(form).getAll("fields")});
  });
}
// Liên kết "Xem hồ sơ" ở trang Điều hành mang theo mã, mở luôn hồ sơ đó.
load(filter.find||undefined).catch(problem);

function renderMap(panel,{groups,minimum}){
  const labels={low:"Dưới 25%",medium:"25 đến dưới 50%",high:"Từ 50%",null:"Chưa đủ mẫu"};
  panel.innerHTML=`<p>Tỉ lệ học viên từng trả lời sai mỗi câu. Mỗi người chỉ tính một lần. Chỉ hiển thị khi ít nhất ${minimum} học viên trong lớp đã thử câu đó.</p>
    ${groups.length?"":"<p>Chưa có lớp được phép xem đủ số lượt trả lời.</p>"}${groups.map(g=>{
      const lesson=lessons.find(l=>l.id===g.lesson&&l.version===g.version);
      if(!lesson)return "";
      return `<article class="slab"><h2>${esc(g.classId)} · ${esc(lesson.title)}</h2>
        <p>Chọn một câu để xem lại quy tắc cần luyện.</p>
        <div class="grammar-heat">${g.bands.map((band,i)=>`<details data-band="${band}">
          <summary>Câu ${i+1}<br>${labels[band]}</summary>
          <p lang="en">${esc(lesson.items[i][0])}</p>
          <strong lang="en">${esc(lesson.items[i][1])}</strong>
          <p>${esc(lesson.items[i][3])}</p>
        </details>`).join("")}</div></article>`;
    }).join("")}`;
}
