import {esc,icon,$} from "../ui.js";
export {esc,icon,$};
export const stateNames={pending_verification:"Chờ xác minh",pending:"Chờ duyệt",changes:"Cần bổ sung",approved:"Đã duyệt · Chờ kích hoạt",activated:"Đã kích hoạt",rejected:"Chưa được duyệt"};
export const mailNames={test:"Hộp thư thử",unconfigured:"Chưa gửi được · Chưa cấu hình thư",waiting:"Chờ gửi",temporary:"Lỗi tạm thời",attention:"Cần xử lý",sending:"Đang gửi",bounced:"Thư bị trả lại",replaced:"Đã thay bằng thư mới",accepted:"Dịch vụ thư đã tiếp nhận",opened:"Đã mở thư thử"};
export const skillNames={language:"Ngôn ngữ",reading:"Đọc hiểu",listening:"Nghe hiểu"};
export const labels={name:"Họ và tên",phone:"Điện thoại",email:"Email"};
export const flow=$("#flow");
const mode=$("#mode");
const isDark=()=>document.documentElement.dataset.surface==="dark";
const drawMode=()=>{mode.innerHTML=icon(isDark()?"sun":"moon")};
drawMode();
window.addEventListener("lf-surface",drawMode);
// Lưu lựa chọn sáng/tối như các trang khác thay vì chỉ đổi tạm trên trang này.
mode.onclick=()=>LFSession.apply(undefined,isDark()?"light":"dark");
let opened=false;
export function show(html){
  opened=true;
  flow.innerHTML=html;
  $("#problem").textContent="";
  flow.focus({preventScroll:true});scrollTo(0,0);
}
export const problem=e=>{
  if(e.status===401){
    show(`<section class="panel stack"><h1>Đăng nhập để tiếp tục</h1><p>Trang này cần tài khoản LinguaFlow.</p>
      <div class="row"><a class="button primary" href="../index.html?login=1">Đăng nhập</a><a class="button" href="../index.html">Về trang chủ</a></div></section>`);
    return;
  }
  // Trang chưa dựng được gì thì thay dòng "Đang mở…", nếu không người dùng chờ mãi.
  if(!opened){
    show(`<section class="panel stack"><h1>Chưa mở được trang này</h1>
      <div class="row"><button type="button" class="button primary" id="reopen">Thử lại</button><a class="button" href="../index.html">Về trang chủ</a></div></section>`);
    $("#reopen").onclick=()=>location.reload();
  }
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
/** Nút nghe không khóa trang như on(): câu dài phát vài chục giây, người học vẫn phải trả lời hoặc sang câu được. */
export function onListen(selector,fn){
  const el=$(selector);
  if(!el)return;
  el.onclick=async()=>{
    $("#problem").textContent="";
    try{await fn()}catch(err){problem(err)}
  };
}
export async function api(path,data,method=data?"POST":"GET"){
  let res,value;
  // Bản tĩnh hoặc máy chủ tắt trả về trang HTML, không phải JSON.
  try{
    res=await fetch(new URL("../../api/"+path,import.meta.url),{method,cache:"no-store",
      ...(data?{headers:{"Content-Type":"application/json"},body:JSON.stringify(data)}:{})});
    value=await res.json();
  }catch{throw Error("Chưa nhận được phản hồi từ máy chủ. Trang này cần bản máy chủ đang chạy, kiểm tra kết nối rồi thử lại.")}
  if(!res.ok)throw Object.assign(Error(value.error),{status:res.status});
  return value;
}
export function score(r){
  return `<div class="three">${Object.entries(r.skills).map(([s,v])=>`<div class="slab">${skillNames[s]}<b>${v.total?v.correct+" / "+v.total:"Chưa đo"}</b>${v.missing?`<small>${v.missing} câu chưa đo</small>`:""}</div>`).join("")}</div>
  <p>Nói và viết chưa được đánh giá. ${r.verify?"Cần xác minh thêm. "+esc(r.reasons.join(" ")):""}</p>
  ${r.evidence.length?`<h3>Điều bạn đã làm được</h3>${r.evidence.map(v=>`<details><summary>${esc(v.goal)} · ${esc(v.id)}</summary><p>${esc(v.reason)}</p></details>`).join("")}`:"<p>Chưa có đủ bằng chứng về điểm mạnh. Bạn vẫn có thể bắt đầu ở lớp nền tảng.</p>"}
  <h3>Ưu tiên luyện</h3>${esc(r.focus)}`;
}
