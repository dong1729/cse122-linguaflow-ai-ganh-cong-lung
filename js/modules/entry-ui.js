import {esc,icon,$} from "../ui.js";
export {esc,icon,$};
export const stateNames={pending_verification:"Chờ xác minh",pending:"Chờ duyệt",changes:"Cần bổ sung",approved:"Đã duyệt · Chờ kích hoạt",activated:"Đã kích hoạt",rejected:"Chưa được duyệt"};
export const mailNames={test:"Hộp thư thử",unconfigured:"Chưa gửi được · Chưa cấu hình thư",waiting:"Chờ gửi",temporary:"Lỗi tạm thời",attention:"Cần xử lý",sending:"Đang gửi",bounced:"Thư bị trả lại",accepted:"Dịch vụ thư đã tiếp nhận",opened:"Đã mở thư thử"};
export const skillNames={language:"Ngôn ngữ",reading:"Đọc hiểu",listening:"Nghe hiểu"};
export const labels={name:"Họ và tên",phone:"Điện thoại",email:"Email"};
export const flow=$("#flow");
$("#mode").onclick=()=>{document.documentElement.dataset.surface=document.documentElement.dataset.surface==="dark"?"light":"dark"};
export function show(html){
  flow.innerHTML=html;
  $("#problem").textContent="";
  flow.focus({preventScroll:true});scrollTo(0,0);
}
export const problem=e=>{
  $("#problem").textContent=e.message||"Chưa lưu được. Hãy tải lại trang để thử tiếp.";
  $("#problem").focus();
};
export function on(selector,fn){
  const el=$(selector);
  if(!el)return;
  el[el.tagName==="FORM"?"onsubmit":"onclick"]=async e=>{
    e.preventDefault();
    if(flow.hasAttribute("aria-busy"))return;
    flow.setAttribute("aria-busy","true");
    $("#problem").textContent="";
    try{await fn(el,e)}catch(err){problem(err)}finally{flow.removeAttribute("aria-busy")}
  };
}
export async function api(path,data,method=data?"POST":"GET"){
  const res=await fetch(new URL("../../api/"+path,import.meta.url),{method,cache:"no-store",
    ...(data?{headers:{"Content-Type":"application/json"},body:JSON.stringify(data)}:{})});
  const value=await res.json();
  if(!res.ok)throw Error(value.error);
  return value;
}
export function score(r){
  return `<div class="three">${Object.entries(r.skills).map(([s,v])=>`<div class="slab">${skillNames[s]}<b>${v.total?v.correct+" / "+v.total:"Chưa đo"}</b>${v.missing?`<small>${v.missing} câu chưa đo</small>`:""}</div>`).join("")}</div>
  <p>Nói và viết chưa được đánh giá. ${r.verify?"Cần xác minh thêm. "+esc(r.reasons.join(" ")):""}</p>
  ${r.evidence.length?`<h3>Điều bạn đã làm được</h3>${r.evidence.map(v=>`<details><summary>${esc(v.goal)} · ${esc(v.id)}</summary><p>${esc(v.reason)}</p></details>`).join("")}`:"<p>Chưa có đủ bằng chứng về điểm mạnh. Bạn vẫn có thể bắt đầu ở lớp nền tảng.</p>"}
  <h3>Ưu tiên luyện</h3>${esc(r.focus)}`;
}
