import {$,$$,badge,bindFilters,confirmAction,showEmpty,esc,field,heading,matches,select,showModal,textarea,toast,toolbar} from "../ui.js";
import {byOrder,coreCode,references,validateCategory} from "../domain/taxonomy.js";
import {applyFilters,focusAfterClose,readFilters} from "../ui.js";

// Bộ lọc đang dùng, chỉ giữ qua một lần lưu.
let keptFilters = [];
export function mountTaxonomy(root,{db,api,refresh}) {
  const topics=new URLSearchParams(location.search).get("tab")==="topics";
  const tab=topics?"topics":"config", rows=[...db[tab]].sort(byOrder);
  const name=topics?"chủ đề":"cấu hình";
  const usage=new Map(rows.map(r=>[r.id,references(db,tab,r)]));
  const groups=[{id:"level",name:"Cấp độ"},{id:"practice",name:"Loại bài luyện"}];
  const label=r=>topics?r.name:r.description;
  root.innerHTML=heading("Danh mục học tập","Giữ nguyên mã khi đổi tên để bài học và lịch sử vẫn liên kết.",`<button class="btn primary" id="create">+ Thêm ${name}</button>`)+
    `<div class="tabs"><a href="?tab=config" class="${!topics?"active":""}">Cấp độ & loại bài</a><a href="?tab=topics" class="${topics?"active":""}">Chủ đề</a></div>`+
    toolbar(`<select id="status-filter" aria-label="Trạng thái"><option value="">Mọi trạng thái</option><option value="active">Hoạt động</option><option value="archived">Lưu trữ</option></select>`,topics?undefined:[])+
    `<section class="card table-wrap" id="config-table"></section><p class="note">Cấp độ trong lớp độc lập với trình độ tự đánh giá. Các mã chuẩn A2–C1 và bốn loại bài gốc luôn hoạt động. Mã bổ sung dùng cho phân loại nội dung.</p>`;
  async function save(row,data) {
    const body={id:row.id,...data,expectedRevision:row.revision||0};
    validateCategory(tab,rows,row.id?row:null,body);
    await api.save(tab,body);
    toast("Đã lưu danh mục.");
    // Mục mới có thể không khớp bộ lọc, nên chỉ giữ bộ lọc khi sửa mục đã có.
    if(row.id) keptFilters=readFilters(["#search","#level-filter","#status-filter"]);
    await refresh();
    if(row.id) focusAfterClose(`#config-table [data-edit="${row.id}"]`);
  }
  function edit(row={}) {
    const code=topics ? field("name","Tên chủ đề",row.name,"text",'required maxlength="80"')+select("level","Cấp độ trong lớp",["A2","B1","B2","C1"],row.level)
      :select("category","Nhóm",groups,row.category)+field("name","Mã định danh",row.name,"text",`required maxlength="50" ${row.id?"readonly":""}`);
    showModal(row.id?"Cập nhật "+name:"Thêm "+name,code+
      textarea("description",topics?"Giới thiệu ngắn":"Nhãn hiển thị",row.description,(topics?"":"required ")+'maxlength="300"')+
      field("order","Thứ tự",row.order??row.id??(Math.max(0,...rows.map(r=>r.order??r.id))+1),"number",'min="0" max="999999" required')+
      `<aside class="note" id="impact" aria-live="polite"></aside>`,
      data=>save(row,{...data,order:Number(data.order)}));
    const form=$("#editor");
    function preview(){
      const value=new FormData(form);
      const title=String(value.get(topics?"name":"description")).trim()||"…";
      const level=topics?value.get("level"):value.get("name");
      const unchanged=topics && !(db.vocabSets||[]).some(s=>s.topicId===row.id);
      $("#impact").innerHTML=`<strong>Xem trước · ${usage.get(row.id)?.length||0} tham chiếu</strong>
      <p>Thư viện khách · ${topics && (unchanged||row.status==="archived")?"Chỉ hiện khi có bài công khai":esc(title)}</p>
      <p>Bộ từ · ${esc(level)} / ${esc(title)}</p>
      <p>Giao bài · ${esc(title)} · ${row.id?"giữ nguyên mã #"+row.id:"mã cấp khi lưu"}</p>`;
    }
    form.oninput=preview;preview();
  }
  function list() {
    const visible=rows.filter(r=>matches(r,[r.name,r.description,r.id].join(" ")));
    $("#config-count").textContent=visible.length+"/"+rows.length+" mục";
    $("#config-table").innerHTML=visible.length?`<table><thead><tr><th>Mã · Thứ tự</th><th>Nhãn</th><th>Trạng thái</th><th>Đang dùng</th><th>Thao tác</th></tr></thead>
      <tbody>${visible.map(r=>`<tr data-code="${r.id}"><td><strong>${topics?"#"+r.id:esc(r.name)}</strong><small>Thứ tự ${r.order??r.id}</small></td>
      <td>${esc(label(r))}<small>${esc(r.level||groups.find(g=>g.id===r.category)?.name)} · v${r.revision||0}</small></td><td>${badge(r.status)}</td>
      <td><button class="btn sm" data-refs="${r.id}">${usage.get(r.id).length} nơi</button></td>
      <td><div class="row"><button class="btn sm" data-edit="${r.id}">Sửa</button>
      ${coreCode(tab,r)?"":`<button class="btn sm" data-store="${r.id}">${r.status==="active"?"Lưu trữ":"Khôi phục"}</button>`}</div></td></tr>`).join("")}</tbody></table>`:"";
    if(!visible.length)showEmpty($("#config-table"),["#search","#level-filter","#status-filter"],
      {noMatch:"Không có danh mục phù hợp",title:"Chưa có danh mục",text:"Bấm nút Thêm ở đầu trang để tạo mục đầu tiên."},list);
    $$("[data-code]",$("#config-table")).forEach(line=>{
      const row=rows.find(r=>r.id===Number(line.dataset.code)), refs=usage.get(row.id);
      $("[data-edit]",line).onclick=()=>edit(row);
      $("[data-refs]",line).onclick=()=>{showModal("Nơi sử dụng · "+row.name,refs.length?`<ul>${refs.map(ref=>`<li>${esc(ref.label)} #${ref.id} · ${esc(ref.title)}</li>`).join("")}</ul>`:"<p>Chưa có học liệu liên kết.</p>",()=>{},"Đóng");
        $("#modal .modal-actions [data-close]").remove();};
      const button=$("[data-store]",line);
      if(button) button.onclick=()=>confirmAction(button.textContent+" · "+row.name,
        `${refs.length} liên kết được giữ nguyên. ${row.status==="active"?"Ẩn khỏi danh sách lựa chọn mới.":"Cho phép lựa chọn lại."}`,
        ()=>save(row,{status:row.status==="active"?"archived":"active"}),button.textContent);
    });
  }
  $("#config-table").insertAdjacentHTML("beforebegin",'<p id="config-count" class="small" role="status"></p>');
  $(".tabs .active",root).setAttribute("aria-current","page");
  $("#create").onclick=()=>edit();
  $("#search").placeholder=topics?"Tìm theo tên, mô tả hoặc mã số…":"Tìm theo mã hoặc nhãn…";
  bindFilters(list);
  applyFilters(keptFilters);
  keptFilters=[];
  list();
}
