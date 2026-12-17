import { stageArt } from "../components/stage-art.js";
import { icon } from "../ui.js";
const stages = [
  ["Khởi động", "Luyện nghe lời chào, đặt câu hỏi lịch sự và đọc về thói quen hằng ngày."],
  ["Giao tiếp", "Nghe một hội thoại, nhập vai theo tình huống và tập nói theo mẫu."],
  ["Đọc và viết", "Đọc một bài ngắn rồi viết tin nhắn, nhận phản hồi và thử diễn đạt lại."],
  ["Phản xạ", "Đổi vai hội thoại, luyện nói trong một phút và nghe nhiều giọng đọc."],
  ["Về đích", "Làm bài kiểm tra cuối chặng và xem lại những câu còn nhầm."],
];
const prompts = [
  [
    "She ___ to class every morning.",
    ["walk", "walks", "walking"],
    1,
    "Chủ ngữ she đi với walks ở hiện tại đơn.",
  ],
  [
    "We ___ our presentation yesterday.",
    ["finished", "finish", "have finished"],
    0,
    "Yesterday chỉ thời điểm đã kết thúc.",
  ],
  [
    "I’ve studied English ___ three years.",
    ["since", "during", "for"],
    2,
    "For đi với một khoảng thời gian.",
  ],
  [
    "If I had more time, I ___ a speaking club.",
    ["would join", "will join", "joined"],
    0,
    "Điều kiện giả định ở hiện tại dùng would và động từ nguyên mẫu.",
  ],
  [
    "Not until the lecture ended ___ the mistake.",
    ["I noticed", "did I notice", "I had noticed"],
    1,
    "Not until đứng đầu câu yêu cầu đảo trợ động từ ở mệnh đề chính.",
  ],
];
export function suggestedLevel(score) {
  return score >= 5 ? "C1" : score >= 4 ? "B2" : score >= 2 ? "B1" : "A2";
}
export function mountExplorer(host, showLevel) {
  const subjects=["Làm quen","Cuộc sống hằng ngày","Học tập & công việc","Giao tiếp khi đi xa","Ôn tập"];
  host.innerHTML=`<div class="folio-copy"><div class="flag">Lộ trình học</div>
      <h2><em>Lộ trình cá nhân hoá,</em> học theo cách của bạn</h2>
      <div id="route-detail" aria-live="polite"></div>
      <button class="lf-begin" data-check>Tìm điểm bắt đầu</button>
      <small>5 câu ngữ pháp · Khoảng 2 phút</small>
    </div>
    <div class="stage-deck" role="group" aria-label="Xem từng chặng học">
      ${subjects.slice(0,4).map((name,i)=>`<button data-step="${i}" class="stage-card">
        <strong>${name}</strong><span>Chặng ${i+1} · ${stages[i][0]}</span>
        ${stageArt(i)}
      </button>`).join("")}
      <button class="stage-final" data-step="4">Chặng 5 · Về đích ${icon("arrow-right")}</button>
    </div>
    <dialog id="lf-test" aria-labelledby="lf-test-title"><div class="lf-between"><b id="lf-test-title">Gợi ý trình độ học</b>
      <button class="lf-round" data-exit aria-label="Đóng">×</button></div>
      <div id="lf-test-content"></div></dialog>`;
  const steps = host.querySelectorAll("[data-step]");
  function setStep(n) {
    steps.forEach((b, i) => b.setAttribute("aria-pressed", String(i === n)));
    host.querySelector("#route-detail").innerHTML=`<p>${stages[n][1]}</p>`;
    host.style.setProperty("--route", n);
  }
  setStep(0);
  const deck=host.querySelector(".stage-deck");
  // Only animate the illustrations while the deck is visible.
  if("IntersectionObserver" in window){
    const observer=new IntersectionObserver(([entry])=>{
      deck.classList.toggle("in-view",entry.isIntersecting);
    });
    observer.observe(deck);
  }else deck.classList.add("in-view");
  let selected=0;
  steps.forEach((b,i)=>{
    b.onclick=()=>{
      setStep(selected=i);
      if(i===4)start();
    };
    b.onpointerenter=e=>{if(e.pointerType==="mouse")setStep(i)};
    b.onfocus=()=>setStep(i);
  });
  deck.onpointerleave=()=>setStep(selected);
  deck.onfocusout=e=>{if(!deck.contains(e.relatedTarget))setStep(selected)};
  const dialog = host.querySelector("dialog"),
    content = host.querySelector("#lf-test-content");
  let index, score;
  function ask() {
    if (index === prompts.length) {
      const level = suggestedLevel(score);
      content.innerHTML = `<div class="lf-grade">${level}</div>
        <strong>Bạn làm đúng ${score}/${prompts.length} câu.</strong>
        <p>Hãy thử bài học ${level}. Kết quả chỉ gợi ý độ khó dựa trên ngữ pháp, chưa đánh giá đầy đủ các kỹ năng theo CEFR.</p>
        <div class="lf-between"><button class="lf-pill" data-again>Làm lại</button><button class="lf-button lf-primary" data-show>Xem bài ${level} ${icon("arrow-right")}</button></div>`;
      content.querySelector("[data-again]").onclick = start;
      content.querySelector("[data-show]").onclick = () => {
        dialog.close();
        showLevel(level);
        const library = document.querySelector("#lessons");

        library.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
      };
      content.querySelector("[data-show]").focus();
      return;
    }
    const [line, options, answer, hint] = prompts[index];
    content.innerHTML = `<p>Câu ${index + 1} / ${prompts.length}</p><strong class="lf-question" lang="en">${line}</strong>
      <div class="lf-answers">${options.map((t, i) => `<button lang="en"><span>${String.fromCharCode(65 + i)}</span>${t}</button>`).join("")}</div>
      <div class="lf-feedback" role="status"></div><button class="lf-button lf-primary" data-continue disabled>${index === 4 ? "Xem kết quả" : "Câu tiếp"} ${icon("arrow-right")}</button>`;
    const choices = content.querySelectorAll(".lf-answers button"),
      next = content.querySelector("[data-continue]");
    choices.forEach(
      (b, i) =>
        (b.onclick = () => {
          if (i === answer) score++;
          choices.forEach((o, j) => {
            o.disabled = true;
            o.classList.toggle("lf-good", j === answer);
            o.classList.toggle("lf-wrong", j === i && j !== answer);
          });
          content.querySelector("[role=status]").textContent =
            (i === answer ? "Đúng rồi! " : "Chưa đúng. ") + hint;
          next.disabled = false;
          next.focus();
        }),
    );
    next.onclick = () => {
      index++;
      ask();
    };
    choices[0].focus();
  }
  function start() {
    index = score = 0;
    if (!dialog.open) dialog.showModal();
    ask();
  }
  host.querySelector("[data-check]").onclick = start;
  host.querySelector("[data-exit]").onclick = () => dialog.close();
}
