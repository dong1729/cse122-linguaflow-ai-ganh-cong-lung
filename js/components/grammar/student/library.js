import {esc} from "../../../ui.js";

// Dùng đúng bài CMS trả về cho tài khoản này, không tự tạo số liệu tiến độ.
const fold=text=>text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replaceAll("đ","d");
const lessonLink=l=>"?lesson="+encodeURIComponent(l.id);
export function libraryView(root, groups, notes, key, readOnly) {
  const lessons=groups.flatMap(g=>g.lessons);
  let last;
  try{last=localStorage.getItem(key)}catch{}
  const complete=l=>!!notes[l.id]?.completed;
  const passed=lessons.filter(complete).length;
  const previous=lessons.find(l=>l.id===last && !complete(l));
  const next=previous || lessons.find(l=>!complete(l)) || lessons[0];
  const query=root.querySelector("#gc-query")?.value || "";
  const filter=root.querySelector("#gc-filter")?.value || "all";
  root.innerHTML=`<section class="gc gc-library">
    <div class="gc-top"><div><small>GIÁO TRÌNH · ${lessons.length} BÀI</small><h1>Ngữ pháp</h1></div>
      <div class="row"><a class="btn sm" href="student-personal-learning.html#/grammar">Ôn nhanh & sổ lỗi</a>
      <a class="btn sm" href="grammar-lab.html">Phòng thực hành ↗</a></div></div>
    <p id="gc-info" role="status">${readOnly?"Đang ở chế độ chỉ đọc.":""}</p>
    ${next?`<div class="gc-resume"><div><small>${previous?"ĐANG HỌC":passed===lessons.length?"ÔN LẠI":"BÀI TIẾP THEO"} · ${esc(next.level)}</small>
    <h2>${esc(next.title)}</h2><span>${passed}/${lessons.length} bài đã hoàn thành</span>
    <progress value="${passed}" max="${lessons.length}" aria-label="Số bài đã hoàn thành"></progress></div>
    <a class="btn" href="${lessonLink(next)}">${previous?"Học tiếp":passed===lessons.length?"Ôn lại":"Bắt đầu"} →</a></div>`:""}
    <div class="gc-filters">
      <input type="search" id="gc-query" maxlength="120" aria-label="Tìm bài ngữ pháp" placeholder="Tìm bài, nhóm hoặc trình độ…" value="${esc(query)}">
      <select aria-label="Tiến độ bài học" id="gc-filter"><option value="all">Mọi trạng thái</option><option value="new">Chưa học</option>
      <option value="active">Đang học</option><option value="done">Đã hoàn thành</option><option value="star">Đã đánh dấu</option></select>
    </div>
    <div id="gc-matches" aria-live="polite"></div></section>`;
  const search=root.querySelector("#gc-query"), status=root.querySelector("#gc-filter");
  status.value=filter;
  function draw(){
    const term=fold(search.value.trim());
    let count=0;
    const content=groups.map(group=>{
      const cards=group.lessons.map(l=>{
        const note=notes[l.id]||{};
        const state=complete(l)?"done":(last===l.id||note.history?.length||note.note||note.star)?"active":"new";
        if(status.value==="star"?!note.star:status.value!=="all"&&state!==status.value)return "";
        if(!fold([group.title,l.title,l.goal,l.level].join(" ")).includes(term))return "";
        count++;
        const best=Math.max(0,...(note.history||[]).map(h=>h.total?h.score/h.total:0));
        return `<a class="gc-unit" href="${lessonLink(l)}">
          <div><b>${esc(l.level)}</b><small>${note.star?"★ ":""}${({done:"Đã hoàn thành",active:"Đang học",new:"Chưa học"})[state]}</small></div>
          <strong>${esc(l.title)}</strong><span>${l.exercises.length} bài tập · ${l.minutes} phút</span>
          ${note.history?.length?`<small>Điểm cao nhất · ${Math.round(best*100)}%</small><progress max="1" value="${best}" aria-label="Điểm cao nhất"></progress>`:""}</a>`;
      }).join("");
      return cards?`<section><h3>${esc(group.title)} <small>${group.lessons.filter(complete).length}/${group.lessons.length}</small></h3><div class="gc-units">${cards}</div></section>`:"";
    }).join("");
    root.querySelector("#gc-matches").innerHTML=count?content:lessons.length?'<p>Không có bài phù hợp. <button class="btn sm" type="button" id="gc-clear">Xóa bộ lọc</button></p>':"<p>Chưa có bài được xuất bản.</p>";
    const clear=root.querySelector("#gc-clear");
    if(clear) clear.onclick=()=>{search.value="";status.value="all";draw();search.focus()};
  }
  search.oninput=draw;status.onchange=draw;draw();
}
