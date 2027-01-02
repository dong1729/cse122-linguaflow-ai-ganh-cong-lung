import {aiState,askAI,consentBox,quota,runner} from "../services/ai.js";
import {$,$$,esc,toast} from "../ui.js";

// Several questions from one source. Chosen questions go to the editor, and nothing is saved here.
export function mountQuestionSet(host,{kind,read,existing,level,room,add}){
  (async()=>{
    const state=await aiState("authoring");
    if(!state||!host.isConnected)return;
    const quiz=kind==="quizzes";
    host.innerHTML=`<section class="ai-panel"><div class="card-head"><h3>AI soạn cả bộ câu hỏi</h3><span class="badge" data-left>${quota(state)}</span></div>
      <p>${quiz?"Lấy từ đoạn văn nguồn ở trên.":"Lấy từ transcript ở trên."} Câu trùng hoặc không có dẫn chứng trong nguồn sẽ bị loại.</p>
      <label>Số câu<select data-count>${[5,6,7,8,9,10].map(n=>`<option>${n}</option>`).join("")}</select></label>${consentBox(state,quiz?"đoạn văn nguồn":"transcript")}
      <div class="row"><button class="btn primary" type="button" data-run disabled>Tạo bộ câu hỏi</button><button class="btn sm" type="button" data-cancel hidden>Hủy</button></div>
      <p role="status" data-status></p><div data-result></div></section>`;
    const run=$("[data-run]",host),out=$("[data-result]",host),status=$("[data-status]",host);
    const jobs=runner(host,{status,cancel:$("[data-cancel]",host)});
    $("#modal")?.addEventListener("close",()=>jobs.stop(),{once:true});
    $("[data-cancel]",host).onclick=()=>jobs.stop();
    $("[data-consent]",host).onchange=e=>run.disabled=!e.target.checked||!state.left;
    run.onclick=()=>{
      const source=read().trim();
      if(source.split(/\s+/).filter(Boolean).length<30){status.textContent="Nguồn cần ít nhất 30 từ.";return}
      const free=room();
      if(!free){status.textContent="Bài đã đủ 10 câu. Hãy xóa bớt trước.";return}
      const count=Math.min(Number($("[data-count]",host).value),free);
      jobs.run("Đang soạn và kiểm tra dẫn chứng…",signal=>askAI("questions",{kind,source,count,level:level(),existing:existing()},state,signal),r=>{
        $("[data-left]",host).textContent=quota(state);
        out.innerHTML=`<p class="small muted">${esc(r.provider)} · ${r.questions.length} câu dùng được${r.dropped?`, đã loại ${r.dropped} câu không đạt`:""}. Hãy đọc lại trước khi thêm.</p>
          <ol class="ai-questions">${r.questions.map((q,i)=>`<li><label><input type="checkbox" checked data-pick="${i}"> <strong lang="en">${esc(q.question||q.prompt)}</strong></label>
            ${quiz?`<ul lang="en">${q.options.map((o,j)=>`<li>${j===q.answer?`<strong>✓ ${esc(o)}</strong>`:esc(o)}</li>`).join("")}</ul><p>${esc(q.explain)}</p>`:`<p>Đáp án: <strong lang="en">${esc(q.answer)}</strong></p>`}
            <blockquote lang="en">${esc(q.evidence)}</blockquote></li>`).join("")}</ol>
          <div class="row"><button class="btn primary" type="button" data-add>Thêm câu đã chọn vào bài</button><button class="btn" type="button" data-drop>Bỏ qua</button></div>`;
        $("[data-drop]",out).onclick=()=>out.replaceChildren();
        $("[data-add]",out).onclick=()=>{
          const picked=$$("[data-pick]",out).filter(b=>b.checked).map(b=>r.questions[Number(b.dataset.pick)]);
          if(!picked.length)return toast("Hãy chọn ít nhất một câu.");
          if(picked.length>room())return toast(`Bài chỉ còn chỗ cho ${room()} câu.`);
          if(read().trim()!==source&&!confirm("Nguồn đã thay đổi sau khi tạo câu hỏi. Vẫn thêm?"))return;
          add(picked);
          out.replaceChildren();
          toast(`Đã thêm ${picked.length} câu vào bài. Chưa lưu.`);
        };
      });
    };
  })();
}
