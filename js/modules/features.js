import {mountReport} from "./admission-report.js";
import {api,esc,$,show,on,problem,mailNames} from "./entry-ui.js";
import {groups,modules} from "../domain/trial.js";
$("#back").href="admin-dashboard.html";$("#back").textContent="Tổng quan";
const names={open:"Mở",off:"Tắt",view:"Chỉ xem",maintenance:"Bảo trì",inherit:"Theo cấp trên"};
async function render(d){
  const {rules,classes,total,mail,windows,rev,now}=await api("admin/features",d);
  const status=r=>!r.starts?"Thường trực":r.ends<=now?"Đã kết thúc":r.starts<=now?"Đang có hiệu lực":"Sắp bắt đầu";
  const all=[...windows,...rules];
  const display=ms=>new Date(ms).toLocaleString("vi-VN",{dateStyle:"short",timeStyle:"short"});
  const local=ms=>new Date(ms-new Date(ms).getTimezoneOffset()*60000).toISOString().slice(0,16);
  show(`<div class="stack">
    <div class="between entry-banner"><div><span class="pill">Quản trị · LinguaFlow</span><h1>Điều hành</h1></div><a href="reviews.html">Hồ sơ đầu vào →</a></div>
    <section class="panel" id="report"></section>
    <div class="split"><section class="panel stack"><h2>Quyền sử dụng</h2><p>Khóa toàn hệ thống ưu tiên hơn lớp. Chính sách lớp ưu tiên hơn nhóm học viên. Hạn mức chỉ dành cho khách.</p>
    <form id="settings">
      <label>Phạm vi · * toàn hệ thống, guest, @students hoặc mã lớp<input name="scope" list="class-list" value="guest" required></label>
      <datalist id="class-list"><option value="*"><option value="guest" label="Khách"></option><option value="@students" label="Học viên"></option>${classes.map(c=>`<option value="${esc(c.scope)}">${c.n} học viên</option>`).join("")}</datalist>
      <label>Tính năng<select name="module">${modules.map(m=>`<option value="${m}">${groups[m][0]}</option>`).join("")}</select></label>
      <label class="inline"><input type="checkbox" name="timed"> Áp dụng theo khung giờ</label>
      <div id="schedule" hidden class="stack">
        <label>Bắt đầu<input name="starts" type="datetime-local"></label>
        <label>Kết thúc<input name="ends" type="datetime-local"></label>
        <small>Giờ trên thiết bị · ${esc(Intl.DateTimeFormat().resolvedOptions().timeZone)}. Mỗi tính năng có một lịch tạm cho từng phạm vi. Hết giờ, hệ thống dùng lại chính sách thường trực.</small>
      </div>
      <label>Chế độ<select name="mode">${Object.entries(names).map(([k,v])=>`<option value="${k}">${v}</option>`).join("")}</select></label>
      <label>Hạn mức mẫu<input type="number" name="limit" min="0" required></label>
      <label>Thông báo<input name="message" maxlength="140"></label>
      <p class="slab" id="effect" role="status"></p><button class="primary">Lưu chính sách</button>
    </form></section><div class="panel stack"><h2>Chính sách đã lưu</h2>
      <input id="search-rule" type="search" aria-label="Tìm chính sách" placeholder="Tìm tính năng hoặc lớp…">
      ${all.map((r,i)=>`<button data-row="${i}">${esc(r.scope)} · ${groups[r.module][0]} · ${names[r.mode]}
        <small>${status(r)}${r.starts?" · "+display(r.starts)+" → "+display(r.ends):""}${["*","guest"].includes(r.scope)?" · "+r.limit+" lượt":""}</small></button>`).join("")}
      <p id="empty" ${all.length?"hidden":""}>${all.length?"Không có chính sách khớp với từ khóa.":"Mọi tính năng đang mở theo mặc định."}</p>
      <p role="status" id="saved-rule">${!d?"":d.mode==="inherit"?"Đã gỡ chính sách.":"Đã lưu chính sách."}</p>
    <h3>Trạng thái thư</h3><div class="row">${mail.map(m=>`<span class="pill">${esc(mailNames[m.state]||m.state)} · ${m.n}</span>`).join("")||"Chưa có thư"}</div>
    <a href="tour-editor.html">Hướng dẫn Lumi →</a><a href="reader.html">Biên tập bài đọc →</a><a href="trial.html">Xem như khách</a><a href="packages.html">Xưởng Lumi → Nhập từ AI</a></div></div></div>`);
  mountReport($("#report"));
  const f=$("#settings").elements;
  const scheduled=()=>f.timed.checked;
  const find=()=>(scheduled()?windows:rules).find(r=>r.scope===f.scope.value&&r.module===f.module.value);
  function effect(){
    const scope=f.scope.value,at=scheduled()?+new Date(f.starts.value):Date.now();
    const global=all.find(r=>r.scope==="*"&&r.module===f.module.value&&(!r.starts||r.starts<=at&&r.ends>at));
    const n=["*","@students"].includes(scope)?total:classes.find(c=>c.scope===scope)?.n||0;
    const locked=scope!=="*"&&["off","maintenance"].includes(global?.mode);
    const removing=f.mode.value==="inherit";
    $("#schedule").hidden=!scheduled()||removing;
    f.starts.required=f.ends.required=!$("#schedule").hidden;
    f.limit.closest("label").hidden=!["*","guest"].includes(scope);
    // Ô đang ẩn mà sai giá trị sẽ chặn nút Lưu nhưng không hiện lỗi nào.
    if(f.limit.closest("label").hidden&&!f.limit.checkValidity())f.limit.value=f.limit.max;
    $("#effect").textContent=(scope==="guest"?"Chỉ áp dụng cho khách. ":n+" học viên trong phạm vi. ")+
      (locked?groups[f.module.value][0]+" đang bị khóa toàn hệ thống. Cần mở lại ở * trước.":removing?
        (scheduled()?"Gỡ lịch tạm và giữ chính sách thường trực.":"Gỡ chính sách thường trực tại phạm vi này."):"Chính sách dự kiến · "+names[f.mode.value]);
  }
  f.mode.onchange=f.starts.onchange=effect;
  let loaded;
  function set(){
    const r=find();
    f.limit.max=groups[f.module.value][1];f.limit.value=r?.limit??f.limit.max;
    f.message.value=r?.message||"";f.mode.value=r?.mode||"open";
    f.starts.value=local(r?.starts??Date.now());f.ends.value=local(r?.ends??Date.now()+3600000);
    loaded=r;effect();
  }
  // Đang soạn chính sách mới thì gõ mã lớp không được xóa chế độ và thông báo đã nhập.
  f.scope.oninput=()=>find()||loaded?set():effect();
  f.module.onchange=f.timed.onchange=set;
  // Lưu xong vẫn ở đúng phạm vi và tính năng vừa sửa.
  if(d){f.scope.value=d.scope;f.module.value=d.module;f.timed.checked=d.timed}
  set();
  all.forEach((r,i)=>on('[data-row="'+i+'"]',()=>{f.scope.value=r.scope;f.module.value=r.module;f.timed.checked=!!r.starts;set();f.mode.focus()}));
  const norm=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replaceAll("đ","d");
  $("#search-rule").oninput=e=>{
    let count=0;
    for(const el of document.querySelectorAll("[data-row]")){
      el.hidden=!norm(el.textContent).includes(norm(e.target.value.trim()));if(!el.hidden)count++;
    }
    $("#empty").hidden=count>0;
  };
  on("#settings",async el=>{
    f.scope.value=f.scope.value.trim();
    const d=Object.fromEntries(new FormData(el));d.limit=Number(d.limit);d.timed=scheduled();d.rev=rev;
    if(d.timed&&d.mode!=="inherit"){
      d.starts=+new Date(d.starts);d.ends=+new Date(d.ends);
      if(d.ends<=d.starts||d.ends<=Date.now())throw Error("Chọn thời điểm kết thúc sau giờ bắt đầu và sau hiện tại.");
    }else{delete d.starts;delete d.ends}
    if(d.mode==="inherit"&&!find())throw Error("Phạm vi này chưa có "+(d.timed?"lịch tạm":"chính sách thường trực")+" để gỡ.");
    if(["*","@students"].includes(d.scope)&&!confirm("Áp dụng thay đổi này cho "+total+" học viên"+(d.scope==="*"?" và khách":"")+"?"))return;
    if(d.timed&&find()&&!confirm(d.mode==="inherit"?"Gỡ lịch tạm này?":"Thay thế lịch hiện có?"))return;
    await render(d);
  });
}
render().catch(problem);
