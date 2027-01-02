import {request} from "../services/shared-backend.js";
import {aiState,askAI,consentBox,quota,runner} from "../services/ai.js";
import {$,$$,dateTime,esc,speak,toast} from "../ui.js";

// A role-play with Lumi that remembers earlier turns. The server stores it for this learner only.
export function mountTutor(host,plan){
  let state,chat,chats=[],run;
  const scenario={id:plan.id,title:plan.title,level:plan.level,context:plan.context||plan.title,tasks:(plan.tasks||[]).slice(0,6)};
  const mine=()=>chats.filter(c=>c.scenarioId===String(plan.id));
  const said=()=>chat.turns.filter(t=>t.by==="learner").length;
  const review=t=>t.fix?`<p class="ai-fix"><del>${esc(t.fix.original)}</del> → <strong lang="en">${esc(t.fix.better)}</strong><br><small>${esc(t.fix.reason)}</small></p>`
    :t.good?`<p class="ai-fix"><small>✓ Câu này ổn.</small></p>`:"";
  const bubble=(t,i)=>t.by==="lumi"
    ?`<li class="ai-turn lumi"><small>Lumi</small><p lang="en">${esc(t.text)}</p><button class="btn sm" type="button" data-say="${i}" aria-label="Nghe câu này">Nghe</button></li>`
    :`<li class="ai-turn learner"><small>Bạn</small><p lang="en">${esc(t.text)}</p>${review(t)}</li>`;
  const summary=s=>`<section class="ai-summary"><h3>Tổng kết</h3><p><strong>Làm tốt:</strong> ${esc(s.strength)}</p>
    ${s.fixes.length?`<h4>Câu nên sửa</h4><ul>${s.fixes.map(f=>`<li><del>${esc(f.original)}</del> → <strong lang="en">${esc(f.better)}</strong><br><small>${esc(f.reason)}</small></li>`).join("")}</ul>`:"<p>Không có lỗi nào cần sửa trong cuộc này.</p>"}
    ${s.phrases.length?`<h4>Cụm từ nên nhớ</h4><ul>${s.phrases.map(p=>`<li lang="en">${esc(p)}</li>`).join("")}</ul>`:""}
    <p><strong>Lần tới:</strong> ${esc(s.next)}</p></section>`;
  function frame(body){
    run?.stop();
    host.innerHTML=`<section class="ai-panel ai-tutor"><div class="card-head"><h3>Trò chuyện với Lumi</h3><span class="badge" data-left>${state?quota(state):"Xem lại"}</span></div>${body}
      <div class="row"><p role="status" data-status></p><button class="btn sm" type="button" data-cancel hidden>Hủy</button></div></section>`;
    run=runner(host,{status:$("[data-status]",host),cancel:$("[data-cancel]",host)});
    $("[data-cancel]",host).onclick=()=>run.stop();
  }
  const ask=(data,signal)=>askAI("tutor",data,state,signal);
  function home(){
    chat=null;
    frame(`${state?`<p>Lumi nhớ những gì bạn đã nói, sửa từng câu và tổng kết ở cuối. Mỗi cuộc tối đa 12 lượt.</p>${consentBox(state,"các câu bạn viết trong cuộc trò chuyện này")}
      <button class="btn primary" type="button" data-start disabled>Bắt đầu cuộc mới</button>`:`<p>AI đang tắt hoặc tạm nghỉ. Bạn vẫn luyện được với câu mẫu bên dưới.</p>`}
      ${mine().length?`<details class="mt" ${state?"":"open"}><summary>Các cuộc đã lưu (${mine().length})</summary><ul class="ai-saved">${mine().map(c=>`<li><span>${dateTime(c.updatedAt)} · ${c.said} lượt · ${c.done?"đã tổng kết":"đang dở"}</span>
        <span class="row"><button class="btn sm" type="button" data-open="${c.id}">${c.done||!state?"Xem lại":"Tiếp tục"}</button><button class="btn sm danger" type="button" data-delete="${c.id}">Xóa</button></span></li>`).join("")}</ul></details>`:""}`);
    const start=$("[data-start]",host),consent=$("[data-consent]",host);
    if(start){
      consent.onchange=()=>start.disabled=!consent.checked||!state.left;
      start.onclick=()=>run.run("Lumi đang mở lời…",signal=>ask({action:"start",scenario},signal),show);
    }
    $$("[data-open]",host).forEach(b=>b.onclick=()=>run.run("Đang mở…",()=>request("ai/tutor?id="+b.dataset.open),show));
    $$("[data-delete]",host).forEach(b=>b.onclick=()=>{
      if(!confirm("Xóa cuộc trò chuyện này? Không khôi phục được."))return;
      run.run("Đang xóa…",()=>request("ai/tutor",{action:"delete",id:Number(b.dataset.delete)}),r=>{chats=r.chats;home();toast("Đã xóa cuộc trò chuyện.")});
    });
  }
  function show(next,draft=""){
    chat=next;
    const last=chat.turns.at(-1),full=said()>=chat.maxTurns,live=state&&!chat.summary;
    frame(`<ol class="ai-chat" tabindex="0" aria-label="Nội dung trò chuyện" aria-live="polite">${chat.turns.map(bubble).join("")}</ol>
      ${chat.summary?summary(chat.summary):live?`${full?"<p>Bạn đã nói đủ số lượt. Hãy xem tổng kết.</p>":`<p class="small muted">Gợi ý: ${esc(last.hint||"")}</p>
        <form data-say-form><label>Câu trả lời của bạn · lượt ${said()+1}/${chat.maxTurns}<textarea name="text" rows="2" maxlength="600" required lang="en" placeholder="Viết bằng tiếng Anh…"></textarea></label>
        <div class="row"><button class="btn primary">Gửi</button><button class="btn sm" type="button" data-copy>Lấy câu ở ô luyện nói</button></div></form>`}
        <p class="small muted">Bấm Gửi là gửi cuộc trò chuyện này tới ${esc(state.providers.join(" hoặc "))}.</p>`:"<p>AI đang tắt nên chưa nói tiếp được.</p>"}
      <div class="row">${live?`<button class="btn" type="button" data-finish ${said()<2?"disabled":""}>Kết thúc và xem tổng kết</button>`:""}<button class="btn sm" type="button" data-home>Về danh sách</button></div>`);
    const box=$(".ai-chat",host);
    box.scrollTop=box.scrollHeight;
    $$("[data-say]",host).forEach(b=>b.onclick=()=>speak(chat.turns[Number(b.dataset.say)].text));
    $("[data-home]",host).onclick=()=>run.run("Đang mở danh sách…",()=>request("ai/tutor"),r=>{chats=r.chats;home()});
    $("[data-finish]",host)?.addEventListener("click",()=>run.run("Lumi đang tổng kết…",signal=>ask({action:"finish",id:chat.id},signal),r=>show(r)));
    const form=$("[data-say-form]",host);
    if(!form)return;
    const area=form.elements.text;
    area.value=draft;
    area.onkeydown=e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();form.requestSubmit()}};
    $("[data-copy]",host).onclick=()=>{
      const spoken=$("#talk-answer")?.value.trim();
      if(!spoken)return toast("Ô luyện nói đang trống. Hãy thu âm hoặc gõ câu trước.");
      area.value=spoken.slice(0,600);area.focus();
    };
    form.onsubmit=e=>{
      e.preventDefault();
      const text=area.value.trim();
      if(!text)return area.focus();
      // The text stays in the box until the server has saved the turn.
      run.run("Lumi đang trả lời…",signal=>ask({action:"say",id:chat.id,text},signal),r=>{show(r);$("[data-say-form] textarea",host)?.focus()});
    };
  }
  (async()=>{
    host.textContent="Đang kiểm tra Lumi…";
    const [now,saved]=await Promise.all([aiState("tutor"),request("ai/tutor").catch(()=>({chats:[]}))]);
    if(!host.isConnected)return;
    state=now;chats=saved.chats;
    if(!state&&!mine().length)return host.replaceChildren();
    home();
  })();
}
