import {request} from "../services/shared-backend.js";
import {$,$$,busy,date,dateTime,empty,esc,heading,href,icon,stat,toast} from "../ui.js";

const vendorNames={gemini:"Google Gemini",groq:"Groq",openai:"OpenAI",claude:"Anthropic Claude",custom:"Dịch vụ riêng"};
const sourceNames={managed:"Khóa chính đã nhập",backup:"Khóa dự phòng đã nhập",host:"Khóa đặt trên máy chủ"};
const outcomes={limited:["Hết hạn mức của nhà cung cấp","Chờ một phút hoặc xem hạn mức trên trang của nhà cung cấp."],
  refused:["Bị từ chối","Kiểm tra khóa và quyền dùng mô hình."],down:["Mất kết nối hoặc dịch vụ lỗi","Hệ thống tự thử lại sau 15 giây."],
  timeout:["Quá 30 giây","Thường tự hết. Nếu lặp lại, đổi nhà cung cấp."],invalid:["Trả lời sai định dạng","Hệ thống đã bỏ câu trả lời đó."],
  cancelled:["Người dùng hủy","Không cần xử lý."]};
const number=n=>Number(n||0).toLocaleString("vi-VN");
const seconds=ms=>ms==null?"—":(ms/1000).toLocaleString("vi-VN",{maximumFractionDigits:1})+" giây";
const share=(ok,calls)=>calls?Math.round(ok/calls*100)+"%":"—";
const shortDay=iso=>iso.slice(8)+"/"+iso.slice(5,7);

function dailyChart(rows){
  const max=Math.max(1,...rows.map(r=>r.calls)),step=rows.length>10?5:1;
  return `<div class="ai-chart" role="img" aria-label="Số lượt gọi AI mỗi ngày, cao nhất ${number(max)} lượt">
    ${rows.map((r,i)=>`<div class="ai-chart-col" tabindex="0" data-tip="${shortDay(r.day)}: ${number(r.calls)} lượt, ${number(r.calls-r.ok)} lỗi">
      <span class="ai-chart-track"><i style="height:${r.calls?Math.max(2,r.calls/max*100):0}%"></i></span>
      <small>${(rows.length-1-i)%step?"":shortDay(r.day)}</small></div>`).join("")}
  </div>`;
}
const table=(head,rows)=>`<div class="table-wrap"><table><thead><tr>${head.map(h=>`<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div>`;

export async function mountAdminAI(root){
  let days=7;
  async function load(){draw(await request("ai/admin?days="+days))}
  function draw(data){
    const {status,total,all}=data;
    const source=status.providers;
    root.innerHTML=heading("Trợ lý AI","Theo dõi lượt dùng, lỗi, tốc độ và đặt giới hạn cho từng tính năng.",
      `<a class="btn" href="${href("admin-config")}#ai-settings">${icon("settings")} Khóa và nhà cung cấp chính</a>`)+
    `<section class="card stack mb" id="ai-providers">
      <div class="card-head"><h2>Nhà cung cấp đang dùng</h2><span class="badge ${status.enabled?"green":"amber"}">${status.enabled?"Sẵn sàng":source.length?"Đang tạm nghỉ":"Chưa bật"}</span></div>
      ${source.length?`<ol class="ai-chain">${source.map((p,i)=>`<li><strong>${i+1}. ${esc(p.label)}</strong><span>${esc(p.model)}</span><small>${sourceNames[p.source]}${p.paused?" · Tạm nghỉ vì vừa gặp lỗi":""}</small></li>`).join("")}</ol>
        <p class="small muted">Yêu cầu đi từ trên xuống. Khi dịch vụ đầu bận hoặc lỗi, hệ thống dùng dịch vụ kế tiếp mà người học đã đồng ý.</p>`
        :`<p>Chưa có khóa AI nào đang bật. Người học vẫn dùng được bài mẫu và công cụ trên máy.</p>`}
      <div class="row">${status.enabled||source.length?"":`<button class="btn" type="button" id="ai-resume">Bật lại khóa đã lưu</button>`}
        ${status.backup?`<button class="btn danger" type="button" id="backup-remove">Gỡ khóa dự phòng</button>`:""}</div>
      <form id="backup-form" class="row ai-backup"><label>Khóa Groq dự phòng (miễn phí)<input name="key" type="password" autocomplete="new-password" maxlength="256" required spellcheck="false" placeholder="${status.backup?"Nhập khóa mới để thay":"gsk_…"}"></label>
        <button class="btn">Kiểm tra và lưu</button></form>
      <p class="form-error" role="alert" id="provider-error"></p>
      <p class="small muted">Khóa chỉ lưu trên máy chủ và không hiện lại. OpenAI là dịch vụ trả phí, chỉ được dùng khi bạn chọn làm nhà cung cấp chính.</p>
    </section>
    <div class="row mb ai-range" role="group" aria-label="Khoảng thời gian">${[[1,"Hôm nay"],[7,"7 ngày"],[30,"30 ngày"]].map(([n,label])=>`<button class="btn sm ${n===days?"primary":""}" type="button" data-days="${n}" aria-pressed="${n===days}">${label}</button>`).join("")}
      <button class="btn sm" type="button" id="ai-refresh">Làm mới</button></div>
    <div class="grid four mb">
      ${stat("Lượt gọi AI",number(total.calls),number(total.people)+" tài khoản đã dùng","sparkles")}
      ${stat("Thành công",share(total.ok,total.calls),number(total.calls-total.ok)+" lượt lỗi hoặc hủy","check")}
      ${stat("Thời gian chờ",seconds(total.ms),"Trung bình của lượt thành công","clock")}
      ${stat("Token",number(total.input+total.output),number(total.input)+" gửi · "+number(total.output)+" nhận","chart")}
    </div>
    <div class="grid two mb ai-panels">
      <section class="card"><h2>Lượt gọi theo ngày</h2>${total.calls?dailyChart(data.daily):empty("Chưa có lượt AI nào","Số liệu xuất hiện sau khi có người dùng AI trong khoảng thời gian này.")}
        ${total.calls?`<details><summary>Xem dạng bảng</summary>${table(["Ngày","Lượt","Lỗi"],data.daily.map(r=>`<tr><td>${date(r.day+"T12:00:00Z")}</td><td>${number(r.calls)}</td><td>${number(r.calls-r.ok)}</td></tr>`))}</details>`:""}</section>
      <section class="card"><h2>Theo nhà cung cấp</h2>${data.vendors.length?table(["Dịch vụ","Lượt","Thành công","Chờ"],data.vendors.map(r=>`<tr><td><strong>${esc(vendorNames[r.vendor]||r.vendor)}</strong><small>${esc(r.model)}</small></td><td>${number(r.calls)}</td><td>${share(r.ok,r.calls)}</td><td>${seconds(r.ms)}</td></tr>`)):empty("Chưa có số liệu","Chọn khoảng thời gian dài hơn hoặc bật AI.")}
        <h3 class="mt">Lỗi gần đây</h3>${data.errors.length?`<ul class="ai-errors">${data.errors.map(e=>`<li><strong>${esc(vendorNames[e.vendor]||e.vendor)}: ${outcomes[e.outcome]?.[0]||"Lỗi khác"}</strong> (${number(e.n)} lượt, gần nhất ${dateTime(e.last)})<br><small>${outcomes[e.outcome]?.[1]||""}</small></li>`).join("")}</ul>`:`<p class="small muted">Không có lỗi.</p>`}</section>
    </div>
    <form class="card stack" id="ai-rules"><div class="card-head"><h2>Bật, tắt và giới hạn</h2><span class="badge gray">Hôm nay lớp đã dùng ${number(all.used)}/${number(all.daily)}</span></div>
      ${table(["Tính năng","Đang bật","Lượt mỗi người mỗi ngày","Đã dùng"],data.features.map(f=>`<tr data-rule="${f.feature}"><td><strong>${esc(f.label)}</strong>${f.feature==="trial"?"<small>Giới hạn chung cho mọi khách</small>":""}</td>
        <td><input type="checkbox" ${f.enabled?"checked":""} aria-label="Bật ${esc(f.label)}"></td>
        <td><input type="number" min="0" max="1000" required value="${f.daily}" aria-label="Giới hạn ${esc(f.label)}"></td><td>${number(f.calls)}</td></tr>`).concat(
        `<tr data-rule="all"><td><strong>Toàn lớp</strong><small>Tắt dòng này sẽ dừng mọi tính năng AI</small></td><td><input type="checkbox" ${all.enabled?"checked":""} aria-label="Bật AI cho toàn lớp"></td>
        <td><input type="number" min="0" max="20000" required value="${all.daily}" aria-label="Giới hạn toàn lớp mỗi ngày"></td><td>${number(all.used)} hôm nay</td></tr>`))}
      <p class="form-error" role="alert" id="rule-error"></p>
      <div class="row"><button class="btn primary">Lưu thiết lập</button><span class="small muted">Áp dụng ngay cho yêu cầu kế tiếp. Nhật ký giữ 90 ngày và không chứa bài làm.</span></div></form>`;
    $$("[data-days]",root).forEach(b=>b.onclick=()=>{const before=days;days=Number(b.dataset.days);void busy(b,()=>load().catch(e=>{days=before;throw e}))});
    $("#ai-refresh").onclick=e=>busy(e.currentTarget,load);
    async function provider(button,payload){
      $("#provider-error").textContent="";
      button.disabled=true;
      try{await request("admin/ai",payload);toast("Đã cập nhật nhà cung cấp AI.");await load()}
      catch(e){$("#provider-error").textContent=e.message}
      finally{button.disabled=false}
    }
    $("#ai-resume")?.addEventListener("click",e=>provider(e.currentTarget,{action:"resume"}));
    $("#backup-remove")?.addEventListener("click",e=>{if(confirm("Gỡ khóa Groq dự phòng? Khi dịch vụ chính lỗi, người học sẽ dùng công cụ trên máy."))provider(e.currentTarget,{action:"backup-remove"})});
    $("#backup-form").onsubmit=e=>{
      e.preventDefault();
      const input=e.currentTarget.elements.key,key=input.value.trim();
      input.value="";
      void provider($("button",e.currentTarget),{action:"backup-enable",key});
    };
    $("#ai-rules").onsubmit=async e=>{
      e.preventDefault();
      const button=$("button",e.currentTarget),error=$("#rule-error");
      error.textContent="";button.disabled=true;
      try{
        const rules=$$("[data-rule]",e.currentTarget).map(row=>({feature:row.dataset.rule,enabled:$("[type=checkbox]",row).checked,daily:Number($("[type=number]",row).value)}));
        draw(await request("ai/admin?days="+days,{rules}));
        toast("Đã lưu thiết lập AI.");
      }catch(err){error.textContent=err.message}
      finally{button.disabled=false}
    };
  }
  await load();
}
