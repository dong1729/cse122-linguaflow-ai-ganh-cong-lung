import {api,esc,$,show,on,problem} from "./entry-ui.js";
import {server} from "../runtime.js";
import {figure} from "../components/wardrobe.js";

const sample={title:"A change of plans",level:"A2",source:"Mẫu do LinguaFlow biên soạn",
  passage:"Maya and Linh usually meet at the café after class. Today the café is closed for repairs. Linh has booked a quiet room upstairs in the library. They will meet there at four instead.",
  question:"Why are the two friends meeting in the library today?",
  options:["The café is closed.","They have a class there.","The library is closer."],answer:0,
  evidence:"Today the café is closed for repairs.",explain:"Cụm closed for repairs cho biết quán đang đóng cửa để sửa chữa."};
const hero=(title,desc)=>`<section class="reader-sky between"><div><span class="pill">LinguaFlow · Luyện đọc</span><h1>${title}</h1><p>${desc}</p></div>${figure(6,{},142)}</section>`;
const preview=l=>`<article class="stack reader-paper"><div class="between"><span class="pill">${esc(l.level)}</span><small>${esc(l.source)}</small></div>
  <h2 lang="en">${esc(l.title)}</h2><p lang="en">${esc(l.passage)}</p><b lang="en">${esc(l.question)}</b>
  <div class="stack">${l.options.map((opt,i)=>`<button id="pick${i}" lang="en" class="reader-option ${l.pick===i?"picked":""}" ${l.answer!=null?"disabled":""}>${"ABC"[i]} · ${esc(opt)}${l.answer===i?" ✓":""}</button>`).join("")}</div>
  ${l.answer!=null?`<div id="reader-result" class="slab"><b>${l.pick==null?"Lời giải":l.correct?"Chính xác!":"Cùng xem lại"} · ${"ABC"[l.answer]}</b><p lang="en">“${esc(l.evidence)}”</p>${esc(l.explain)}</div>`:""}</article>`;
const call=d=>api("reader",d);
// Bài đang soạn chỉ nằm trên biểu mẫu, nên hỏi trước khi mở bài khác hoặc rời trang.
let dirty=false;
window.addEventListener("beforeunload",e=>{if(dirty){e.preventDefault();e.returnValue=true}});
const leave=()=>!dirty||confirm("Bài đang soạn chưa lưu nháp. Bỏ thay đổi?");
function edit(rows,source=null,message=""){
  $("#back").href="features.html";$("#back").textContent="Điều hành";
  const l=source?.lesson||sample;
  const input=(name,label,value,max=180)=>`<label>${label}<input required maxlength="${max}" name="${name}" value="${esc(value)}"></label>`;
  show(`<div class="stack">${hero("Biên tập bài đọc","Xem trước câu hỏi và kiểm tra bằng chứng trước khi xuất bản.")}
    ${message?`<b role="status" class="slab">${esc(message)}</b>`:""}
    <div class="two"><section class="panel"><form id="compose">
      <div class="two">${input("code","Mã bài",source?.code||"plans",51)}<label>Trình độ<select name="level">${["A1","A2","B1","B2","C1","C2"].map(v=>`<option ${l.level===v?"selected":""}>${v}</option>`).join("")}</select></label></div>
      ${input("title","Tên bài",l.title,120)}${input("source","Nguồn học liệu",l.source,200)}
      <label>Đoạn văn<textarea rows="6" maxlength="4500" required name="passage">${esc(l.passage)}</textarea></label>
      ${input("question","Câu hỏi",l.question,250)}
      ${l.options.map((opt,i)=>input("option"+i,"Phương án "+"ABC"[i],opt)).join("")}
      <label>Đáp án<select name="answer">${[0,1,2].map(i=>`<option value="${i}" ${i===l.answer?"selected":""}>${"ABC"[i]}</option>`).join("")}</select></label>
      ${input("evidence","Bằng chứng trong bài",l.evidence,500)}
      <label>Giải thích<textarea name="explain" maxlength="600" required>${esc(l.explain)}</textarea></label>
      <button class="primary" type="submit">Lưu bản nháp mới</button>
    </form></section><section class="panel stack reader-preview"><h2>Học viên sẽ thấy</h2><div id="preview"></div></section></div>
    <h2 id="editions">Lịch sử bài đọc</h2>
    ${rows.map((r,i)=>`<article class="panel stack"><div class="between"><span class="pill">${({live:"Đang mở",draft:"Nháp",past:"Đã ẩn"})[r.stage]}</span><small>${esc(r.code)} · v${r.version} · ${r.pending} lượt đang làm</small></div>
      <b>${esc(r.lesson.title)}</b><div class="row"><button id="edit${i}">Xem và chỉnh sửa</button>
      <button id="change${i}" class="primary">${({live:"Ẩn bài",draft:"Xuất bản",past:"Khôi phục"})[r.stage]}</button></div></article>`).join("")||"<p>Chưa lưu bản nào.</p>"}</div>`);
  const form=$("#compose");
  function data(){
    const {code,option0,option1,option2,answer,...rest}=Object.fromEntries(new FormData(form));
    const version=Math.max(0,...rows.filter(r=>r.code===code).map(r=>r.version));
    return {code,version,lesson:{...rest,answer:Number(answer),options:[option0,option1,option2]}};
  }
  const draw=()=>$("#preview").innerHTML=preview(data().lesson);
  dirty=false;draw();
  form.oninput=()=>{dirty=true;draw()};
  on("#compose",async()=>{
    const out=await call({...data(),action:"draft"});
    edit(out.rows,out.rows[0],"Đã lưu bản nháp. Kiểm tra nội dung trước khi xuất bản.");
    $("#editions").scrollIntoView({block:"start"});
  });
  rows.forEach((r,i)=>{
    on("#edit"+i,()=>{if(leave())edit(rows,r)});
    on("#change"+i,async()=>{
      if(!leave())return;
      const action=({live:"hide",draft:"publish",past:"restore"})[r.stage];
      const live=rows.find(row=>row.code===r.code&&row.stage==="live");
      if(!confirm(`${$("#change"+i).textContent} “${r.lesson.title}” v${r.version}? ${live?.pending||0} lượt đang làm vẫn giữ đề cũ.`))return;
      const out=await call({code:r.code,version:r.version,action,expectedLive:live?.version||0});
      edit(out.rows,r,({publish:"Đã xuất bản.",hide:"Đã ẩn bài.",restore:"Đã khôi phục."})[action]);
    });
  });
}
function study(l){
  show(`<section class="narrow panel stack"><div class="between"><button id="all">← Bài đọc</button><small>Phiên bản ${l.version}</small></div>
    ${preview(l)}${l.answer!=null?'<button class="primary" id="more">Chọn bài khác</button>':""}</section>`);
  on("#all",boot);on("#more",boot);
  if(l.answer==null)l.options.forEach((_,pick)=>on("#pick"+pick,async()=>{
    study(await call({action:"answer",id:l.id,code:l.code,version:l.version,pick}));
    $("#reader-result").scrollIntoView({block:"nearest"});
  }));
}
async function boot(){
  if(!server)return show('<section class="panel"><h1>Bài đọc từ lớp</h1><p>Đồng bộ lớp cần bản máy chủ.</p><a href="student-reading.html">Mở bài đọc mẫu →</a></section>');
  const {editor,rows,readOnly}=await call();
  if(editor)return edit(rows);
  $("#back").href="student-reading.html";$("#back").textContent="Luyện đọc";
  show(`<div class="stack">${hero("Bài đọc từ lớp",readOnly?"Lớp đang ở chế độ chỉ xem.":"Đọc, chọn đáp án và tìm bằng chứng trong đoạn văn.")}
    <div class="three">${rows.map((r,i)=>`<article class="panel stack"><small>${esc(r.level)} · v${r.version}${r.stage==="past"?" · Bản trước":""}</small><h2>${esc(r.title)}</h2><button id="start${i}" class="primary" ${readOnly?"disabled":""}>${r.done?"Xem kết quả":r.id?"Tiếp tục":"Đọc ngay"}</button></article>`).join("")||'<article class="panel stack"><h2>Chưa có bài mới</h2><a href="student-reading.html">Đọc bài theo trình độ →</a></article>'}</div></div>`);
  rows.forEach((r,i)=>on("#start"+i,async()=>study(await call({action:"start",code:r.code,version:r.version}))));
}
boot().catch(problem);
