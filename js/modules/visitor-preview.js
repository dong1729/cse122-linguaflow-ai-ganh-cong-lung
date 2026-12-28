import { esc, href, speak, icon } from "../ui.js";
import { stop } from "../services/speech.js";
import { publicTrial } from "../services/shared-backend.js";

const published = item => ["active","published"].includes(item.status);

// An isolated preview has no write API. Only the next link starts a learner session.
export function mountVisitorPreview(root,db) {
  const params = new URLSearchParams(location.search);
  const sets = db.vocabSets.filter(published);
  const quiz = db.quizzes.find(q=>published(q)&&q.id===Number(params.get("quiz"))&&q.questions?.length);
  const level=quiz?.level||params.get("level")||"A2";
  const set=sets.find(s=>s.id===Number(params.get("set")))||sets.find(s=>s.level===level)||sets[0];
  const choices=db.flashcards.filter(c=>c.setId===set?.id && published(c));
  const card=choices.find(c=>c.word==="routine")||choices[0];
  if(!card&&!quiz) {
    root.innerHTML=`<section class="card"><h1>Chưa có thẻ mẫu</h1><a href="${href("guest-lessons")}">Chọn bài khác</a></section>`;
    return;
  }
  const distractors=choices.filter(c=>c.id!==card?.id&&c.meaning&&c.meaning!==card?.meaning).slice(0,2);
  const options=card?.word==="routine"
    ?["hạn chót của bài tập",card.meaning,"một buổi gặp mặt bất ngờ"]
    :[distractors[0]?.meaning||"Không có nghĩa nào phù hợp",card?.meaning,distractors[1]?.meaning].filter(Boolean);
  const question=quiz?.questions[0]||{
    question:`Trong câu “${card.example}”, “${card.word}” nghĩa là gì?`,
    options,answer:1,explain:card.common_mistake||card.example_vi||card.example,
  };
  const next=quiz?"student-quiz.html?quiz="+quiz.id:"student-flashcard.html?set="+set.id;
  const course=quiz||set;
  const dest=LFSession.userId()?next:href("register")+"?from=preview&level="+course.level+"&next="+encodeURIComponent(next);
  root.innerHTML=`<div class="lf-sampler">
    <a href="${href("guest-lessons")}">← Thư viện bài học</a>
    <header><div><p class="eyebrow">${esc(course.level)} · Học thử 1 phút</p>
    <h1>${quiz?esc(quiz.title):"Một từ, một câu"}</h1>
    <p>Kết quả phần xem thử này sẽ không được lưu.</p></div>
    <img src="../assets/images/home/lumi-flight.webp" alt="" width="162" height="124"></header>
    <div class="grid ${quiz?"":"two"}">${quiz?"":`<section class="card">
      <div class="card-head"><h2>1 · Khám phá từ</h2><button class="btn sm" id="pronounce" aria-label="Nghe phát âm">${icon("volume")} Nghe</button></div>
      <button type="button" class="flashcard" id="preview-card" aria-pressed="false" aria-label="Lật thẻ từ ${esc(card.word)}"></button>
      <p class="muted small">Chạm hoặc nhấn phím cách để lật thẻ.</p></section>`}
    <section class="card"><h2>${quiz?"Chọn đáp án":"2 · Kiểm tra nhanh"}</h2>
      <p data-hint ${quiz?"hidden":""}>Lật thẻ bên cạnh để mở câu hỏi.</p>
      <form id="preview-quiz" ${quiz?"":"hidden"}>
        <fieldset><legend>${esc(question.question)}</legend>
        ${question.options.map((option,i)=>`<label class="option"><input type="radio" name="answer" value="${i}" required>${esc(option)}</label>`).join("")}</fieldset>
        <button class="btn primary mt" type="submit">Kiểm tra đáp án</button>
      </form>
      <div id="preview-result" role="status" tabindex="-1"></div>
    </section></div></div>`;
  const form=root.querySelector("form");
  if(!quiz){
    const button=root.querySelector("#preview-card");
    const flip=back=>{
      button.innerHTML=back
        ? `<small>${esc(card.word)}</small><strong>${esc(card.meaning)}</strong><span lang="en">${esc(card.example)}</span>`
        : `<small>${esc(card.type)}</small><strong lang="en">${esc(card.word)}</strong><span>${esc(card.phonetic)}</span>`;
      button.setAttribute("aria-pressed",String(back));
      button.setAttribute("aria-label",button.textContent+" · Lật thẻ");
      if(back){form.hidden=false;root.querySelector("[data-hint]").hidden=true}
    };
    flip(false);
    button.onclick=()=>flip(button.getAttribute("aria-pressed")!=="true");
    root.querySelector("#pronounce").onclick=()=>speak(card.word);
  }
  form.onsubmit=e=>{
    e.preventDefault();
    const choice=Number(new FormData(form).get("answer")),correct=choice===question.answer;
    const result=root.querySelector("#preview-result");
    const why=question.optionExplanations?.[choice]||question.explain||question.explain_correct;
    result.innerHTML=`<div class="${correct?"correct":"incorrect"}">
      <strong>${correct?"Chính xác!":"Chưa đúng, bạn thử lại nhé."}</strong><p>${esc(why||"Xem lại nghĩa trong ngữ cảnh.")}</p></div>`+
      (correct?`<p>${quiz?"Câu vừa làm":esc(card.word)} · ${esc(question.options[choice])}</p>
        <a class="btn primary" href="${esc(dest)}">${LFSession.userId()?"Học tiếp":publicTrial?"Bắt đầu":"Đăng nhập để học"} · ${esc(course.title)} →</a>`
      :`<button type="button" class="btn" data-again>Thử lại</button>`);
    form.hidden=true;
    if(!correct)result.querySelector("button").onclick=()=>{
      form.reset();form.hidden=false;result.replaceChildren();form.querySelector("input").focus();
    };
    result.focus();
  };
  window.addEventListener("pagehide",stop,{once:true});
}
