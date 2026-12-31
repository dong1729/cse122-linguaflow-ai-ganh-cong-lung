import {aiState,askAI,consentBox,quota,runner} from "../services/ai.js";
import {$,$$,esc} from "../ui.js";

// A suggested mark for each criterion with a quote from the work. The teacher edits it, then copies it to the form.
export function mountRubric(host,{submissionId,apply}){
  (async()=>{
    const state=await aiState("grading");
    if(!state||!host.isConnected)return;
    host.innerHTML=`<section class="ai-panel"><div class="card-head"><h3>AI chấm theo 4 tiêu chí</h3><span class="badge" data-left>${quota(state)}</span></div>
      <p>Mỗi tiêu chí có điểm gợi ý và trích dẫn từ bài. Bạn sửa rồi tự công bố.</p>${consentBox(state,"đề bài và bài nộp này")}
      <div class="row"><button class="btn primary" type="button" data-run disabled>Xin gợi ý chấm</button><button class="btn sm" type="button" data-cancel hidden>Hủy</button></div>
      <p role="status" data-status></p><div data-result></div></section>`;
    const run=$("[data-run]",host),out=$("[data-result]",host);
    const jobs=runner(host,{status:$("[data-status]",host),cancel:$("[data-cancel]",host)});
    $("[data-cancel]",host).onclick=()=>jobs.stop();
    $("[data-consent]",host).onchange=e=>run.disabled=!e.target.checked||!state.left;
    run.onclick=()=>jobs.run("Đang đọc bài và tìm dẫn chứng…",signal=>askAI("grade",{submissionId},state,signal),r=>{
      $("[data-left]",host).textContent=quota(state);
      out.innerHTML=`<p class="small muted">${esc(r.provider)} · Lần nộp ${r.attempt} · Chỉ là gợi ý, chưa lưu.</p>
        ${r.criteria.map(c=>`<fieldset class="ai-criterion"><legend>${esc(c.label)}</legend><label>Điểm / ${c.max}<input type="number" min="0" max="${c.max}" step="0.5" value="${c.score}" data-score required></label>
          <p>${esc(c.comment)}</p>${c.evidence?`<blockquote lang="en">${esc(c.evidence)}</blockquote>`:`<p class="small note">AI không trích được câu nào có thật trong bài cho tiêu chí này. Hãy tự kiểm tra.</p>`}</fieldset>`).join("")}
        <p><strong>Tổng gợi ý: <span data-total></span>/10</strong></p>
        <label>Nhận xét gửi sinh viên<textarea data-feedback rows="5" maxlength="3000">${esc(r.feedback)}</textarea></label>
        <div class="row"><button class="btn primary" type="button" data-apply>Đưa vào phiếu chấm</button><button class="btn" type="button" data-drop>Bỏ qua</button></div>`;
      const scores=$$("[data-score]",out);
      const total=()=>scores.reduce((sum,i)=>sum+Number(i.value),0);
      const show=()=>$("[data-total]",out).textContent=total().toLocaleString("vi-VN");
      scores.forEach(i=>i.oninput=show);show();
      $("[data-drop]",out).onclick=()=>out.replaceChildren();
      $("[data-apply]",out).onclick=()=>{
        const bad=scores.find(i=>!i.reportValidity());
        if(!bad)apply({score:total(),feedback:$("[data-feedback]",out).value.trim()});
      };
    });
  })();
}
