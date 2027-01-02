import {api,esc} from "./entry-ui.js";
const steps=["Bắt đầu kiểm tra","Hoàn thành","Gửi hồ sơ","Được duyệt","Kích hoạt","Bắt đầu học"];
export function mountReport(host){
  host.innerHTML=`<div class="between"><h2>Hành trình đăng ký</h2>
    <form class="row" id="cohort"><label>Từ ngày<input type="date" name="from"></label>
      <label>Đến hết ngày<input type="date" name="until"></label>
      <button>Lọc</button><button type="reset">Tất cả</button></form></div>
    <p>Tính theo ngày bắt đầu kiểm tra, giờ Việt Nam. Chọn một mốc để xem các lượt đã tới mốc đó. Tỉ lệ tính trên mốc liền trước.</p>
    <div class="report-grid"></div><div class="report-list" aria-live="polite"></div>`;
  const form=host.querySelector("form"),grid=host.querySelector(".report-grid"),list=host.querySelector(".report-list");
  let stamp=0,period={};
  async function load(stage=0,page=1){
    const current=++stamp;
    // Các nút được vẽ lại sau khi tải, nhớ nút vừa bấm để trả lại tiêu điểm.
    const active=document.activeElement,fromGrid=grid.contains(active),fromPager=list.contains(active);
    const pagerIndex=[...list.querySelectorAll("button")].indexOf(active);
    list.textContent="Đang tổng hợp…";
    try{
      const params=new URLSearchParams({...period,stage,page});
      const {rows,counts,pages}=await api("admin/admission-stats?"+params);
      if(stamp!==current)return;
      grid.innerHTML=steps.map((step,i)=>`<button data-stage="${i}" aria-pressed="${stage===i}">
        <span>${step}</span><strong>${counts[i]}${i?" / "+counts[i-1]:""}</strong>
        <small>${i===0?"Lượt bắt đầu":counts[i-1]?Math.round(100*counts[i]/counts[i-1])+"%":"Chưa có lượt"}</small></button>`).join("");
      list.innerHTML=`<div class="between"><h3>${steps[stage]} · ${counts[stage]} lượt</h3>
        ${pages>1?`<div class="row"><button data-page="${page-1}" ${page<=1?"disabled":""}>Trước</button>
        <span>${page}/${pages}</span><button data-page="${page+1}" ${page>=pages?"disabled":""}>Sau</button></div>`:""}</div>
        ${rows.map(r=>`<div class="between report-row"><span>${new Date(r.created).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"})}</span>
          <span>${steps[r.reached]} · ${esc(r.classId||"Chưa phân lớp")}</span>
          ${r.application?`<a href="reviews.html?application=${encodeURIComponent(r.application)}">Xem hồ sơ →</a>`:"<span>Lượt ẩn danh</span>"}</div>`).join("")||"<p>Chưa có lượt phù hợp.</p>"}`;
      grid.querySelectorAll("button").forEach(b=>b.onclick=()=>load(Number(b.dataset.stage)));
      list.querySelectorAll("button").forEach(b=>b.onclick=()=>load(stage,Number(b.dataset.page)));
      const pager=[...list.querySelectorAll("button")];
      if(fromGrid)grid.children[stage].focus();
      else if(fromPager)(pager[pagerIndex]?.disabled?pager.find(b=>!b.disabled):pager[pagerIndex])?.focus();
    }catch(e){if(current===stamp){grid.replaceChildren();list.textContent=e.message}}
  }
  form.onsubmit=e=>{e.preventDefault();period=Object.fromEntries(new FormData(form));load()};
  form.onreset=()=>{period={};load()};
  load();
}
