import {classMistakes} from "../domain/reteach.js";
import {esc,href} from "../ui.js";

export function reteach(root,db,user){
  const key="lf.teach.2."+LFSession.scope+"."+user.id;
  const part=document.createElement("details");
  part.className="card mb";
  part.innerHTML='<summary>Soạn 5 phút từ lỗi chung · Thử nghiệm</summary><label class="inline-check"><input type="checkbox"> Bật gợi ý từ quiz tôi tạo</label><div></div>';
  root.append(part);
  const toggle=part.querySelector("input"),box=part.querySelector("div");
  try{toggle.checked=localStorage.getItem(key)==="true"}catch{}
  toggle.onchange=()=>{
    try{localStorage.setItem(key,JSON.stringify(toggle.checked))}catch{}
    draw();
  };
  function draw(){
    box.replaceChildren();
    if(!toggle.checked)return;
    const items=(db.classMistakes||classMistakes(db,user.id)).map(r=>{
      const quiz=db.quizzes.find(q=>q.id===r.quizId&&q.ownerId===user.id);
      return {...r,quiz,q:quiz?.questions[r.index]};
    }).filter(r=>r.q);
    if(!items.length){box.textContent="Chưa có câu bị ít nhất hai người trả lời sai trong các nhóm đang học.";return}
    box.innerHTML=`<p>Tất cả nhóm đang giao · Mỗi người lấy một lượt gần nhất của cùng phiên bản.</p>
      <label>Chọn lỗi <select>${items.map((r,i)=>`<option value="${i}">${esc(r.quiz.title)} · câu ${r.index+1} · ${r.count} lần sai</option>`).join("")}</select></label><div></div>`;
    const select=box.querySelector("select"),panel=box.querySelector("div");
    select.onchange=()=>{
      const {q,quiz,index}=items[Number(select.value)];
      const description="Trong 5 phút, trả lời câu hỏi sau và viết hai câu giải thích lựa chọn của bạn.\n"+q.question+"\n"+q.options.map((o,j)=>"ABCD"[j]+". "+o).join("\n")+"\nNguồn học · "+quiz.title+" · Câu "+(index+1);
      panel.innerHTML=`<label>Yêu cầu có thể chỉnh sửa<textarea rows="6" maxlength="3000">${esc(description)}</textarea></label>
        <label>Thử đáp án của câu gốc<select><option value="">Chọn đáp án</option>${q.options.map((v,i)=>`<option value="${i}">${esc(v)}</option>`).join("")}</select></label>
        <p role="status"></p><button class="btn" type="button">Mở nháp và chọn người nhận</button>`;
      const msg=panel.querySelector("p");
      panel.querySelector("select").onchange=e=>{
        msg.textContent=!e.target.value?"":(Number(e.target.value)===q.answer?"Đúng":"Xem lại")+" · "+q.options[q.answer]+" · "+(q.explain||"");
      };
      panel.querySelector("button").onclick=()=>{
        const text=panel.querySelector("textarea").value.trim();
        if(!text){msg.textContent="Cần có yêu cầu bài học.";return}
        try{
          sessionStorage.setItem(key,JSON.stringify({description:text,title:("Ôn 5 phút · "+quiz.title).slice(0,120)}));
          location.href=href("teacher-assignment")+"?draft=review";
        }catch{msg.textContent="Trình duyệt chưa lưu được nháp."}
      };
    };
    select.onchange();
  }
  draw();
}
