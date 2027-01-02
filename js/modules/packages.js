import {api,esc,show,on,problem,$} from "./entry-ui.js";
import {validate,example,templates,assets,schema} from "../domain/packages.js";
import {figure,assetsFor,decorate} from "../components/wardrobe.js";
$("#back").href="features.html";$("#back").textContent="Điều hành";
const json=o=>JSON.stringify(o,null,2);
const call=(action,data)=>api("admin/packages/"+action,data);
let timer,revision=0,preview,history=[];
function parse(text){
  try{return JSON.parse(text)}
  catch{throw Error("JSON chưa đúng cú pháp. Kiểm tra dấu ngoặc, dấu phẩy và dấu nháy kép, không dán kèm Markdown.")}
}
function draw(){
  const pack=preview?.pack;
  if(!pack)return;
  assetsFor(pack.items);
  const equipment=Object.fromEntries(pack.items.filter(r=>r.slot).map(i=>[i.slot,i.id]));
  const w=Number($("#width").value);
  $("#model").style.maxWidth=w+"px";
  $("#model").classList.toggle("no3d",$("#still").checked);
  $("#model").innerHTML=`<h3>${esc($("#context").value)}</h3><div class="row">${[{},equipment].map((e,i)=>`<div><b>${i?"Sau":"Trước"}</b>
    <div class="flight" data-backdrop="${decorate(e).scene||""}" data-rim="${decorate(e).frame||""}">${figure(+$("#pose").value,e,+$("#size").value)}</div></div>`).join("")}</div>`;
}
async function check(){
  const seq=++revision;
  $("#publish").disabled=true;preview=null;
  try{
    const pack=validate(parse($("#json").value));
    const {checksum}=await call("preview",{pack});
    if(seq!==revision)return;
    preview={pack,checksum};
    $("#validation").innerHTML=`<span class="pill">Đã kiểm tra · v${pack.version}</span>
      ${pack.items.map(i=>`<p>${esc(i.title)} · ${i.price!=null?i.price+" xu":i.type}</p>`).join("")}
      <small>SHA-256 · ${checksum}</small>`;
    $("#publish").disabled=false;draw();
  }catch(e){
    if(seq!==revision)return;
    $("#model").innerHTML="";
    $("#validation").textContent=e.message;
  }
}
async function list(){
  history=await call("list");
  $("#versions").innerHTML=history.map((r,i)=>`<article class="slab"><b>${esc(r.code)} · v${r.version}</b>
    <small>${esc(new Date(r.stamp).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"}))} · ${r.scheduled?"Đã hẹn mở bán":r.active?"Đang mở":"Đã ngừng bán"}</small>
    <div class="row"><button id="clone${i}">Sao chép thành bản mới</button>
    ${r.scheduled?`<button id="cancel${i}">Hủy lịch</button>`:""}${r.active?`<button id="undo${i}">Hoàn tác</button>`:""}</div></article>`).join("")||"Chưa xuất bản gói nào.";
  history.forEach((r,i)=>{
    on("#cancel"+i,async()=>{if(!confirm(`Hủy lịch mở bán ${r.code} v${r.version}?`))return;await call("cancel",{pack:r.pack,checksum:r.checksum});await list();$("#outcome").textContent="Đã hủy lịch."});
    on("#clone"+i,()=>replace({...r.pack,version:1+Math.max(...history.filter(x=>x.code===r.code).map(x=>x.version))}));
    on("#undo"+i,async()=>{if(!confirm(`Ngừng bán ${r.code} v${r.version} và mở lại bản trước, nếu có?`))return;await call("rollback",{pack:r.pack,checksum:r.checksum});await list();$("#outcome").textContent="Đã hoàn tác. Món đã mua vẫn còn trong tủ đồ."});
  });
}
function fill(pack){$("#json").value=json(pack);lines();return check()}
// Nội dung soạn tay chỉ nằm trong ô JSON, nên hỏi trước khi thay bằng gói khác.
let kept="";
const dirty=()=>$("#json")&&$("#json").value!==kept;
window.addEventListener("beforeunload",e=>{if(dirty()){e.preventDefault();e.returnValue=true}});
function replace(pack){
  if(dirty()&&!confirm("Gói đang soạn chưa xuất bản. Thay bằng nội dung khác?"))return;
  const checking=fill(pack);
  kept=$("#json").value;
  return checking;
}
function lines(){
  $("#numbers").textContent=$("#json").value.split("\n").map((_,i)=>i+1).join("\n");
}
// Trang mở qua http trong mạng lớp không có navigator.clipboard, nên có cách sao chép dự phòng.
async function copyText(text){
  try{await navigator.clipboard.writeText(text);return}catch{/* Dùng cách bên dưới. */}
  const box=document.createElement("textarea");
  box.value=text;document.body.append(box);box.select();
  const done=document.execCommand("copy");
  box.remove();
  if(!done)throw Error("Trình duyệt chưa cho sao chép. Hãy cấp quyền bộ nhớ tạm rồi thử lại.");
}
async function boot(){
  await call("list");
  show(`<div class="stack"><div class="entry-banner"><span class="pill">Xưởng Lumi · Nhập từ AI</span><h1>Thiết kế bộ sưu tập</h1><p>Chỉ dùng hình gốc có sẵn. Xem thử không trừ xu.</p></div>
    <div class="two"><section class="panel stack"><label>Ý tưởng<input id="idea" value="Thư viện trên mây"></label>
      <div class="row"><button id="copy">Sao chép yêu cầu cho AI</button><button id="example">Tải mẫu</button></div>
      <label for="json">Dán JSON</label><div class="editor"><pre aria-hidden="true" id="numbers"></pre><textarea id="json" rows="18" maxlength="48000" spellcheck="false" wrap="off"></textarea></div>
      <div class="row"><button id="format">Định dạng</button><button id="export">Xuất JSON</button></div>
      <details><summary>Schema v1 và 7 mẫu</summary><pre style="white-space:pre-wrap">${esc(json({schema,templates,assets}))}</pre></details></section>
      <section class="panel stack"><div class="between"><h2>Xem thử</h2><label class="inline"><input id="still" type="checkbox"> Tắt động</label></div>
      <div class="two">
        <label>Ngữ cảnh<select id="context"><option>Hôm nay</option><option>Hồ sơ</option><option>Trong bài học</option></select></label>
        <label>Chiều rộng tối đa<select id="width">${[390,320,768,1440].map(w=>`<option>${w}</option>`).join("")}</select></label>
        <label>Tư thế<select id="pose">${Array.from({length:13},(_,i)=>`<option value="${i}" ${i===8?"selected":""}>Tư thế ${i+1}</option>`).join("")}</select></label>
        <label>Kích thước<select id="size"><option>150</option><option>112</option><option>220</option></select></label>
      </div>
      <div id="model"></div><div id="validation" role="status"></div><button id="publish" class="primary" disabled>Xuất bản</button>
      <details><summary>Hẹn giờ mở bán</summary><label>Ngày giờ trên thiết bị<input id="due" type="datetime-local"></label><button id="schedule">Hẹn mở bán</button></details>
      <b id="outcome" role="status"></b></section></div>
    <h2>Lịch sử phiên bản</h2><div id="versions" class="stack"></div></div>`);
  on("#example",()=>replace(example));
  on("#format",()=>fill(parse($("#json").value)));
  on("#copy",async el=>{
    await copyText(`Hãy tạo một gói LinguaFlow theo ý tưởng ${$("#idea").value} cho linh vật Lumi. Chỉ trả về một JSON hợp lệ, không kèm Markdown. Tuân thủ schema được đính kèm. Chỉ dùng assetId, điểm neo, màu, lớp và hiệu ứng đã hỗ trợ. Giữ mặt, mắt, tai nghe và cánh rõ ràng. Đảm bảo chữ tiếng Việt đọc được ở sáng và tối. Ưu tiên mode lắp ghép để dán là xem được. Không bịa tài nguyên. Nếu cần thêm hình, trả danh sách tài nguyên còn thiếu theo mẫu yêu cầu tệp trước khi tạo gói cuối.\n${json({schema,assets})}`);
    el.textContent="Đã sao chép";
  });
  $("#idea").oninput=()=>{$("#copy").textContent="Sao chép yêu cầu cho AI"};
  on("#export",()=>{
    const data=validate(parse($("#json").value));
    const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([json(data)],{type:"application/json"}));
    a.download=data.packageId+"-v"+data.version+".json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  });
  $("#json").onscroll=e=>$("#numbers").scrollTop=e.target.scrollTop;
  $("#json").oninput=()=>{
    revision++;clearTimeout(timer);lines();$("#outcome").textContent="";$("#publish").disabled=true;preview=null;
    timer=setTimeout(check,240);
  };
  for(const id of ["context","width","pose","size","still"])$("#"+id).onchange=draw;
  on("#schedule",async()=>{
    if(!preview)throw Error("Kiểm tra gói trước khi hẹn lịch.");
    const due=new Date($("#due").value).getTime();
    if(!Number.isFinite(due))throw Error("Chọn ngày và giờ mở bán.");
    await call("schedule",{...preview,due});await list();$("#publish").disabled=true;kept=$("#json").value;
    $("#outcome").textContent="Đã hẹn mở bán lúc "+new Date(due).toLocaleString("vi-VN");
  });
  on("#publish",async()=>{
    if(!preview)return;
    await call("publish",preview);$("#publish").disabled=true;kept=$("#json").value;
    $("#outcome").textContent="Đã xuất bản vào cửa hàng.";await list();
  });
  await list();kept=$("#json").value;await replace(example);
}
boot().catch(problem);
