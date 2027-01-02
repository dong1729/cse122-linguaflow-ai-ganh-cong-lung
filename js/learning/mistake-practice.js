import {request} from "../services/shared-backend.js";
import {aiState,askAI,consentBox,quota,runner} from "../services/ai.js";
import {$,$$,dateTime,esc} from "../ui.js";

// Short exercises made from the learner's own wrong quiz answers. The server keeps the answers until submission.
export function mountMistakePractice(host){
  let state,data,run;
  const frame=body=>{
    run?.stop();
    host.innerHTML=`<section class="ai-panel" id="mistake-practice"><div class="card-head"><h3>Luyện lại lỗi sai</h3>${state?`<span class="badge">${quota(state)}</span>`:""}</div>${body}
      <div class="row"><p role="status" data-status></p><button class="btn sm" type="button" data-cancel hidden>Hủy</button></div></section>`;
    run=runner(host,{status:$("[data-status]",host),cancel:$("[data-cancel]",host)});
    $("[data-cancel]",host).onclick=()=>run.stop();
  };
  function home(){
    const {mistakes,sets}=data;
    if(!mistakes.length&&!sets.length)return host.replaceChildren();
    frame(`${state&&mistakes.length?`<p>AI soạn 5 câu mới từ ${mistakes.length} câu bạn làm sai gần đây.</p><details><summary>Xem nội dung sẽ gửi</summary><ul>${mistakes.map(m=>`<li lang="en">${esc(m.question)} <small>(bạn chọn “${esc(m.chosen)}”, đáp án “${esc(m.correct)}”)</small></li>`).join("")}</ul></details>
      ${consentBox(state,"các câu làm sai ở trên")}<button class="btn primary" type="button" data-create disabled>Tạo bài luyện</button>`:state?"":"<p>AI đang tắt. Bạn vẫn mở được các bài đã tạo.</p>"}
      ${sets.length?`<details class="mt"><summary>Bài đã tạo (${sets.length})</summary><ul class="ai-saved">${sets.map((s,i)=>`<li><span>${dateTime(s.createdAt)} · ${s.answers?`đúng ${s.score}/${s.items.length}`:"chưa làm"}</span><button class="btn sm" type="button" data-set="${i}">${s.answers?"Xem lại":"Làm bài"}</button></li>`).join("")}</ul></details>`:""}`);
    const create=$("[data-create]",host);
    if(create){
      $("[data-consent]",host).onchange=e=>create.disabled=!e.target.checked||!state.left;
      create.onclick=()=>run.run("Đang soạn bài luyện…",signal=>askAI("practice",{action:"create"},state,signal),set=>{data.sets.unshift(set);show(set)});
    }
    $$("[data-set]",host).forEach(b=>b.onclick=()=>show(data.sets[Number(b.dataset.set)]));
  }
  function show(set){
    const done=set.answers;
    frame(`${done?`<p><strong>Đúng ${set.score}/${set.items.length} câu</strong> · Không tính vào điểm quiz.</p>`:"<p>Trả lời hết các câu rồi nộp để xem giải thích.</p>"}
      <form data-form>${set.items.map((q,i)=>`<fieldset><legend>${i+1}. <span lang="en">${esc(q.question)}</span></legend><p class="small muted">${esc(q.focus)}</p>${q.options.map((o,j)=>`<label class="option"><input type="radio" name="p${i}" value="${j}" required ${done?"disabled":""} ${done?.[i]===j?"checked":""}><span lang="en">${esc(o)}</span></label>`).join("")}
        ${done?`<div class="${done[i]===q.answer?"correct":"incorrect"}"><strong>${done[i]===q.answer?"Chính xác":"Đáp án: "+esc(q.options[q.answer])}</strong><p>${esc(q.explain)}</p></div>`:""}</fieldset>`).join("")}
      <div class="row">${done?"":`<button class="btn primary">Nộp bài luyện</button>`}<button class="btn" type="button" data-home>Về danh sách</button></div></form>`);
    $("[data-home]",host).onclick=()=>home();
    $("[data-form]",host).onsubmit=e=>{
      e.preventDefault();
      const values=new FormData(e.currentTarget),answers=set.items.map((_,i)=>Number(values.get("p"+i)));
      run.run("Đang chấm…",()=>request("ai/practice",{action:"submit",id:set.id,answers}),result=>{
        data.sets=data.sets.map(s=>s.id===result.id?result:s);show(result);
      });
    };
  }
  async function refresh(){
    // Do not replace a practice set that the learner is answering.
    if($("[data-form]",host))return;
    const [now,info]=await Promise.all([aiState("practice"),request("ai/practice").catch(()=>null)]);
    if(!info||!host.isConnected)return;
    state=now;data=info;home();
  }
  void refresh();
  return refresh;
}
