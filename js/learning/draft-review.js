import {aiState,askAI,consentBox,quota,runner} from "../services/ai.js";
import {$,esc} from "../ui.js";

// Feedback on a draft by criterion. Learners never see a suggested mark or a rewritten answer.
export function mountDraftReview(host,{assignmentId,read}){
  (async()=>{
    const state=await aiState("draft");
    if(!state||!host.isConnected)return;
    host.innerHTML=`<section class="ai-panel"><div class="card-head"><h3>AI nhận xét bản nháp theo tiêu chí</h3><span class="badge" data-left>${quota(state)}</span></div>
      <p>AI chỉ ra chỗ nên xem lại, không cho điểm và không viết hộ. Giảng viên mới là người chấm.</p>${consentBox(state,"đề bài và bản nháp")}
      <div class="row"><button class="btn primary" type="button" data-run disabled>Xin nhận xét</button><button class="btn sm" type="button" data-cancel hidden>Hủy</button></div>
      <p role="status" data-status></p><div data-result></div></section>`;
    const run=$("[data-run]",host),out=$("[data-result]",host),status=$("[data-status]",host);
    const jobs=runner(host,{status,cancel:$("[data-cancel]",host)});
    $("[data-cancel]",host).onclick=()=>jobs.stop();
    $("[data-consent]",host).onchange=e=>run.disabled=!e.target.checked||!state.left;
    run.onclick=()=>{
      const text=read().trim();
      if(text.length<30){status.textContent="Viết ít nhất 30 ký tự rồi xin nhận xét.";return}
      jobs.run("Đang đọc bản nháp…",signal=>askAI("draft",{assignmentId,text},state,signal),r=>{
        $("[data-left]",host).textContent=quota(state);
        out.innerHTML=`<p class="small muted">${esc(r.provider)} · Nhận xét tham khảo, không phải điểm.</p>
          ${read().trim()===text?"":`<p class="note">Bản nháp đã thay đổi sau khi gửi. Nhận xét dưới đây là cho bản cũ.</p>`}
          <p><strong>Làm trước:</strong> ${esc(r.first)}</p><ul class="ai-criteria">${r.criteria.map(c=>`<li><strong>${esc(c.label)}</strong> <span class="badge ${c.status==="good"?"green":"amber"}">${c.status==="good"?"Đang tốt":"Nên xem lại"}</span>
            <p>${esc(c.advice)}</p>${c.evidence?`<blockquote lang="en">${esc(c.evidence)}</blockquote>`:""}</li>`).join("")}</ul>`;
      });
    };
  })();
}
