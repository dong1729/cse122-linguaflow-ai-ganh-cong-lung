import {api,show,on,problem,esc,$} from "./entry-ui.js";
import {catalogue} from "../domain/tour-content.js";
import {figure} from "../components/wardrobe.js";
import {server} from "../runtime.js";

$("#back").href="features.html";$("#back").textContent="Điều hành";
let dirty=false;
window.addEventListener("beforeunload",e=>{if(dirty){e.preventDefault();e.returnValue=true}});
const call=(page,data)=>api("admin/tours?page="+encodeURIComponent(page),data);
const same=(a,b)=>a.target===b.target&&a.title===b.title&&a.body===b.body;
function render(state,notice="",at=0){
  const {page,history,draft,rev}=state;
  const live=history[0],work=structuredClone(draft||live);
  let index=0;
  dirty=false;
  show(`<div class="stack">
   <section class="reader-sky between"><div><span class="pill">Điều hành · Học viên · Tiếng Việt</span>
   <h1>Hướng dẫn cùng Lumi</h1><p>Chọn trang, sửa từng bước và xem thử trước khi xuất bản.</p></div>${figure(6,{},136)}</section>
   <div class="split tour-work"><form id="tour-edit" class="panel">
    <label>Trang hướng dẫn<select id="page">${Object.entries(catalogue).map(([id,r])=>`<option value="${id}" ${id===page?"selected":""}>${esc(r.name)}</option>`).join("")}</select></label>
    <label>Khi nào mở hướng dẫn?<select id="trigger"><option value="first">Lần đầu vào trang và khi bấm trợ giúp</option><option value="manual">Chỉ khi bấm trợ giúp</option></select></label>
    <div class="row" id="step-list"></div>
    <label>Tiêu đề<input maxlength="80" id="title" required></label>
    <label>Nội dung<textarea rows="3" maxlength="320" id="description" required></textarea></label>
    <div class="row"><button id="up" type="button">↑ Lên trước</button><button id="down" type="button">↓ Xuống sau</button></div>
    <div class="row"><button id="save" type="submit">Lưu nháp</button><button id="publish" type="button" class="primary">Xuất bản</button>
      ${draft?'<button id="discard" type="button">Bỏ nháp</button>':""}</div>
    <b id="notice" role="status">${esc(notice)||(draft?"Có bản nháp riêng":"Đang dùng phiên bản "+live.version)}</b>
   </form>
   <section class="stack tour-preview"><div class="panel stack">
    <div class="between"><h2>Xem thử</h2><button id="width" aria-pressed="false">Khung 320 px</button></div>
    <div id="tour-frame"><div class="between"><span class="pill" id="counter"></span><small id="destination"></small></div><h2 id="heading"></h2><p id="copy"></p>
      <div class="row"><button id="prev">Quay lại</button><button class="primary" id="next">Tiếp theo</button></div>
    </div><div id="changes"></div></div>
    <div class="panel"><h2>Lịch sử xuất bản</h2>${history.map((v,i)=>`<details><summary>Phiên bản ${v.version} · ${i===0?"Đang dùng":v.stamp?new Date(v.stamp).toLocaleDateString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"}):"Bản gốc"}</summary>
      ${v.stamp?`<small>Quản trị viên #${v.actor} · ${new Date(v.stamp).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"})}</small>`:""}
      ${v.steps.map((s,j)=>`<p><b>${j+1}. ${esc(s.title)}</b><br>${esc(s.body)}</p>`).join("")}
      ${i?`<button data-revert="${v.version}">Khôi phục bản ${v.version}</button>`:""}</details>`).join("")}</div>
   </section></div></div>`);
  const title=$("#title"),body=$("#description"),trigger=$("#trigger");
  trigger.value=work.trigger;
  function preview(){
    const step=work.steps[index];
    $("#heading").textContent=step.title;
    $("#copy").textContent=step.body;
    $("#counter").textContent="Lumi · "+(index+1)+"/"+work.steps.length;
    $("#destination").textContent="Vị trí · "+catalogue[page].targets[step.target][1];
    const count=work.steps.filter((s,i)=>!same(s,live.steps[i])).length;
    $("#changes").textContent=count+" bước khác bản đang dùng"+(work.trigger===live.trigger?"":" · Đổi cách hiển thị");
    $("#publish").disabled=!draft||dirty||(!count&&work.trigger===live.trigger);
    $("#save").disabled=!dirty;
  }
  function pick(i){
    index=i;
    const step=work.steps[i];
    title.value=step.title;body.value=step.body;
    $("#step-list").innerHTML=work.steps.map((s,j)=>`<button type="button" data-step="${j}" aria-pressed="${j===i}" class="${j===i?"primary":""}">Bước ${j+1}</button>`).join("");
    work.steps.forEach((_,j)=>on('[data-step="'+j+'"]',()=>{pick(j);$('[data-step="'+j+'"]').focus()}));
    $("#prev").disabled=$("#up").disabled=!i;
    $("#down").disabled=i===work.steps.length-1;
    $("#next").textContent=$("#down").disabled?"Xem lại":"Tiếp theo";
    preview();
  }
  function edit(){
    dirty=true;
    $("#notice").textContent="Có thay đổi chưa lưu";
    work.trigger=trigger.value;
    Object.assign(work.steps[index],{title:title.value,body:body.value});
    preview();
  }
  function move(delta){
    edit();
    const [step]=work.steps.splice(index,1);
    work.steps.splice(index+delta,0,step);pick(index+delta);
  }
  title.oninput=body.oninput=trigger.onchange=edit;
  on("#prev",()=>pick(index-1));on("#next",()=>pick((index+1)%work.steps.length));
  on("#up",()=>move(-1));on("#down",()=>move(1));
  on("#width",el=>{
    const compact=el.getAttribute("aria-pressed")!=="true";
    el.setAttribute("aria-pressed",String(compact));
    $("#tour-frame").style.maxWidth=compact?"320px":"100%";
    el.textContent=compact?"Toàn khung":"Khung 320 px";
  });
  $("#page").onchange=async e=>{
    const selector=e.target;
    if(dirty&&!confirm("Chuyển trang và bỏ thay đổi chưa lưu?")){selector.value=page;return}
    const form=$("#tour-edit");
    form.inert=true;
    try{render(await call(selector.value))}catch(error){selector.value=page;problem(error)}finally{form.inert=false}
  };
  async function write(action,notice,extra={},question){
    if(question&&!confirm(question))return;
    const host=$(".tour-work");
    host.inert=true;
    try{render(await call(page,{rev,action,...extra}),notice,index)}finally{host.inert=false}
  }
  on("#tour-edit",()=>{
    // Trình duyệt chỉ kiểm tra bước đang mở, các bước khác phải tự kiểm tra.
    const gap=work.steps.findIndex(s=>!s.title.trim()||!s.body.trim());
    if(gap>=0){pick(gap);throw Error(`Bước ${gap+1} còn thiếu tiêu đề hoặc nội dung.`)}
    return write("save","Đã lưu nháp. Học viên vẫn xem bản đang dùng.",{content:work});
  });
  on("#publish",()=>write("publish","Đã xuất bản.",{},"Áp dụng bản nháp này cho học viên?"));
  on("#discard",()=>write("discard","Đã bỏ nháp.",{},"Bỏ bản nháp và trở về nội dung đang dùng?"));
  for(const v of history.slice(1))on('[data-revert="'+v.version+'"]',()=>write("restore","Đã khôi phục.",{version:v.version},
    "Dùng nội dung bản "+v.version+" làm phiên bản mới? Thao tác sẽ thay bản nháp."));
  pick(at);
}
if(server)call("dashboard").then(r=>render(r)).catch(problem);
else show('<section class="panel"><h1>Hướng dẫn Lumi</h1><p>Để sửa hướng dẫn, hãy dùng tài khoản quản trị trên bản có máy chủ.</p></section>');
