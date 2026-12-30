import {esc,icon} from "../ui.js";
import {course} from "../domain/ipa-course.js";
import {average,sections,heard,sampleList} from "../domain/ipa-path.js";
import {sharedBackend,providerName} from "../services/shared-backend.js";

const pct=(n,total)=>Math.round(100*n/total);
const bar=(value,max,label)=>`<progress aria-label="${label}" value="${value}" max="${max}"></progress>`;
const lessonName=u=>`Âm /${u.sound}/ — ${u.words.slice(0,3).map(w=>w[0]).join(", ")}`;
export const badge=(unit,i)=>`<button type="button" data-unit="${unit.id}">/${unit.sound}/ <small>${unit.words[0][0]}</small>${i?" ✓":""}</button>`;
const wave=()=>`<div class="ipa-wave" aria-hidden="true">${[18,32,24,39,22,36,46,30,21,38,28,19,36,30,45,23,33,28,39,20,29,38,19,34,27].map(h=>`<i style="height:${h}px"></i>`).join("")}</div>`;
const linkVideo=id=>`<a target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/watch?v=${id}">Mở trên YouTube ↗</a>`;
export function videoCard(unit) {
  return `<article class="ipa-card">
    <div class="ipa-line"><b class="ipa-label">Video hướng dẫn</b>${linkVideo(unit.video)}</div>
    <div class="ipa-movie"><button data-video aria-label="Phát video BBC Learning English về âm ${unit.sound}">
      <img src="https://i.ytimg.com/vi/${unit.video}/hqdefault.jpg" referrerpolicy="no-referrer" loading="lazy" alt="BBC Learning English · Cách phát âm /${unit.sound}/">
      <span>${icon("play")}</span></button></div>
    <small>BBC Learning English · English Pronunciation Tips · /${unit.sound}/</small>
  </article>`;
}

export function dashboard(data,active,hasDraft){
  const {stats,avg,passed,errors,due,week}=data;
  const section=sections.find(s=>s.units.includes(active));
  const issue=errors[0]?.unit||active;
  const unlock=stats.slice(0,20).every(s=>s.passed);
  return `<div class="ipa-line ipa-top"><div><h1>Luyện phát âm</h1><p>7 nhóm · 44 bài IPA · Giọng Anh–Anh</p></div>
    <div class="ipa-line"><button data-pairs>${icon("headphones")} Luyện theo câu</button>
    <a href="#pronounce-search">Kho từ ↓</a></div></div>
    <article class="ipa-card ipa-overall"><b>${pct(passed,44)}%</b><div>${bar(passed,44,"Số bài đạt")}
    <div class="ipa-line"><small>${passed}/44 bài đạt · Còn ${44-passed}</small><small>Điểm TB <b>${avg??"—"}</b></small></div></div></article>
    <article class="ipa-card ipa-feature">
      <div><span class="ipa-label">${hasDraft?"Đang luyện":"Gợi ý hôm nay"} · S${section.index} ${section.title}</span>
      <h2>Âm /${active.sound}/ — bài ${section.units.indexOf(active)+1}/${section.units.length}</h2>
      <p>${active.words.slice(0,3).map(x=>x[0]).join(", ")} · 8 từ, 3 câu · Khoảng 6 phút</p></div>
      <div>${wave()}<div class="ipa-line"><button data-preview>${icon("volume")} Nghe mẫu</button>
        <button class="ipa-primary" data-continue>${hasDraft?"Luyện tiếp":"Bắt đầu"} →</button></div></div>
    </article>
    <section class="ipa-card ipa-review"><h3>${icon("calendar")} Ôn tập hôm nay</h3>
      ${due.length?`<div class="ipa-chips">${due.map(s=>badge(s.unit,s.passed)).join("")}</div>`:"<p>Chưa có bài đến hạn. Hãy chọn một âm mới để luyện.</p>"}
    </section>
    <div class="ipa-layout">
      <section class="ipa-groups">
        <div class="ipa-line"><h3>Nhóm âm</h3><input type="search" placeholder="Tìm âm hoặc từ…" aria-label="Tìm âm hoặc từ mẫu" data-filter></div>
        <div class="ipa-chips" data-filter-list hidden></div>
        <div class="ipa-tiles">${sections.map(({units,title,index})=>{
          const count=units.filter(u=>stats[u.id-1].passed).length;
          return `<article class="ipa-card ipa-tile">
            <div class="ipa-row"><span class="ipa-number ${units.includes(active)?"hot":""}">S${index}</span>
              <div><b>${title}</b><small>${units.length?count+"/"+units.length+" bài đạt":"Bài mở rộng"}</small></div></div>
            ${units.length?`${bar(count,units.length,title)}
              <details ${units.includes(active)?"open":""}><summary>Xem các âm · ${units.length-count} còn lại</summary>
              <div class="ipa-chips">${units.map(u=>badge(u,stats[u.id-1].passed)).join("")}</div></details>`:
              unlock?`<button data-bonus="${index}">Vào luyện →</button>`:"<small>Mở khi hoàn thành S1–S3.</small>"}
            </article>`;
        }).join("")}</div>
      </section>
      <aside class="ipa-stack">
        <article class="ipa-card"><h3>Âm cần luyện thêm</h3><small>30 ngày qua · lượt nghe sai, bỏ qua hoặc mục dưới 70 điểm</small>
          ${errors.map(s=>`<button class="ipa-issue" data-unit="${s.unit.id}"><b>/${s.unit.sound}/</b><span>${s.mistakes} mục · ${s.unit.words[0][0]}${bar(s.mistakes,errors[0].mistakes,"Số mục cần ôn")}</span> Luyện</button>`).join("")||"<p>Hoàn thành một bài để xem thống kê.</p>"}
        </article>
        <article class="ipa-card"><h3>7 ngày qua</h3><small>Điểm trung bình mỗi ngày</small>
          <div class="ipa-week">${week.map(d=>`<div title="${d.date}"><small>${d.value??"–"}</small><i style="height:${Math.max(2,(d.value||0)*.72)}px"></i><small>${["CN","T2","T3","T4","T5","T6","T7"][new Date(d.date).getUTCDay()]}</small></div>`).join("")}</div>
        </article>
        <article class="ipa-card ipa-lumi"><h3>${icon("sparkles")} Lumi gợi ý · /${issue.sound}/</h3><p>${issue.tip}</p>
          ${sharedBackend&&providerName?`<details><summary>Nhờ AI gợi ý thêm</summary>
            <small>Gửi âm /${issue.sound}/ và ba từ mẫu tới ${esc(providerName)}. Không gửi bản thu hoặc thông tin cá nhân.</small>
            <button data-ai="${issue.id}">Đồng ý gửi</button><p data-suggestion role="status"></p></details>`:""}</article>
      </aside>
    </div>`;
}

export function heading(u,step,trial){
  const steps=["Học","Luyện nói","Kết quả"];
  return `<div class="ipa-crumb">${trial?'<a href="trial.html">Học thử</a>':'<button data-home>Luyện phát âm</button>'}
      <span>›</span> Âm /${u.sound}/ <span>›</span> <b>${steps[step-1]}</b></div>
    <div><h1>${lessonName(u)}</h1>
    ${step===1?"<p>Nghe mẫu, so sánh hai âm dễ nhầm rồi xem trước từ cần luyện.</p>":step===2?"<p>Hoàn thành phần nghe, sau đó đọc từng từ và câu ngắn.</p>":""}</div>
    <ol class="ipa-steps">${steps.map((s,i)=>`<li class="${step>i?"reached":""}" ${step===i+1?'aria-current="step"':""}>
      <small>Bước ${i+1}</small> <b>${s}</b> ${step>i+1?"✓":""}</li>`).join("")}</ol>`;
}

const advice=u=>`<article class="ipa-card ipa-warn"><b class="ipa-label">Lỗi thường gặp</b><p>${u.tip}</p></article>`;
export function lessonView(u){
  const compare=[u.words[u.indices[0]],u.contrasts[0]];
  return `<div class="ipa-layout">
    <div class="ipa-stack">
      <article class="ipa-card ipa-blue">
        <div class="ipa-label">Âm cần học</div>
        <strong>/${u.sound}/</strong>
        <p lang="en">${u.words.slice(0,3).map(w=>w[0]).join(" · ")}</p>
        <div class="ipa-row"><button data-sample="0">${icon("volume")} Nghe “${u.words[0][0]}”</button>
          <button data-sample="0" data-slow>${icon("volume")} Nghe chậm</button></div>
      </article>
      ${videoCard(u)}
      <article class="ipa-card"><h3>So với âm dễ nhầm</h3><p>Chú ý điểm khác nhau khi chuyển từ ${compare[0][0]} sang ${compare[1][0]}.</p>
        <div class="ipa-pair">${compare.map(([word,ipa],i)=>`<button data-sample="${i?8:u.indices[0]}">
          <small class="ipa-label">${i?"Dễ nhầm":"Âm mục tiêu"}</small><b lang="en">${word}</b><span>/${ipa}/</span>
          <span>${icon("volume")} Nghe</span></button>`).join("")}</div></article>
      <article class="ipa-card">
        <div class="ipa-line"><h3>Từ bạn sẽ luyện</h3><button data-all>${icon("headphones")} Nghe tất cả</button></div>
        <div class="ipa-chips">${u.words.map(([word,ipa],i)=>`<button data-sample="${i}" lang="en">${word} <small>/${ipa}/</small></button>`).join("")}</div>
        <p>Sau 8 từ đơn, bạn sẽ đọc 3 câu ngắn. Giọng mẫu được tổng hợp để luyện nghe.</p>
        <button data-start class="ipa-primary">Bắt đầu luyện →</button>
      </article>
    </div>
    <aside class="ipa-stack">
      ${advice(u)}
      <article class="ipa-card"><h3>Cách tự kiểm</h3><p>Đọc lần lượt <b>${compare[0][0]}</b> và <b>${compare[1][0]}</b>. Nghe lại ở tốc độ chậm. So sánh khẩu hình và nhịp với người hướng dẫn.</p></article>
      <button data-start class="ipa-primary">Sẵn sàng luyện nói →</button>
    </aside>
  </div>`;
}

export function practiceView(u,a,content){
  const correct=heard(a),listen=a.part==="listen",locked=a.choices.length<4||correct<3;
  const marked=a.marks.filter(Boolean),avg=average(marked.map(m=>m.score));
  return `<div class="ipa-layout">
    <div class="ipa-stack">
      <div class="ipa-row ipa-tabs">
        <button data-part="listen" aria-pressed="${listen}">① Nghe & phân biệt · ${correct}/4 đúng</button>
        <button data-part="read" aria-pressed="${!listen}" ${locked?"disabled":""}>② Đọc theo · ${marked.length}/11</button>
      </div>
      ${content}
    </div>
    <aside class="ipa-stack">
      <article class="ipa-card">
        <div class="ipa-line"><h3>Các mục</h3>${marked.length}/11 xong</div>
        <div class="ipa-numbers">${a.marks.map((m,i)=>`<button data-jump="${i}" aria-label="Mục ${i+1}${m?", "+m.score+" điểm":""}"
          class="${m?m.score>=70?"ok":"redo":""}" aria-pressed="${!listen&&i===a.index}" ${locked?"disabled":""}>${i+1}</button>`).join("")}</div>
        <small>Mục 1–8 là từ đơn. Mục 9–11 là câu ngắn.</small>
      </article>
      ${advice(u)}
      <article class="ipa-card"><h3>Điểm trung bình</h3><p data-mean>${avg===null?"Chưa có mục nào được đánh giá.":avg+" / 100 · "+marked.length+" mục"}</p></article>
    </aside>
  </div>`;
}

export function listenView(u,a){
  const i=a.position,choice=a.choices[i],answered=choice!==undefined;
  const pair=[u.words[u.indices[i]],u.contrasts[i]],target=a.targets[i];
  const retry=i===3&&answered&&heard(a)<3;
  return `<article class="ipa-card">
      <div class="ipa-line"><b class="ipa-label">Phần 1 · Nghe và phân biệt</b> Câu ${i+1}/4</div>
      ${bar(i+1,4,"Câu đang nghe")}
      <h2>Bạn nghe thấy từ nào?</h2><p>Chọn đúng ít nhất 3 trong 4 câu để mở phần đọc.</p>
      <button class="ipa-primary" data-quiz-play>${icon("volume")} Nghe rồi chọn</button>
      <div class="ipa-pair">${pair.map(([word,ipa],j)=>`<button data-pick="${j}" disabled class="${!answered?"":j===target?"ok":j===choice?"redo":""}">
        <b lang="en">${word}</b><span>/${ipa}/</span></button>`).join("")}</div>
      <p role="status" data-listen-note>${!answered?"Nghe mẫu để mở hai đáp án.":(choice===target?"Chính xác! ":choice===-1?"Bạn đã bỏ qua. ":"Chưa đúng. ")+"Đáp án là "+pair[target][0]+" /"+pair[target][1]+"/."}</p>
      ${retry?"<b>Bạn cần nghe lại để đạt 3/4 câu.</b>":""}
    </article>
    <div class="ipa-line">
      <button data-back>← ${i?"Câu trước":"Về bài học"}</button>
      <div class="ipa-row">${answered?"":'<button data-skip>Bỏ qua</button>'}
        <button data-forward class="ipa-primary" ${answered?"":"disabled"}>${i<3?"Câu tiếp theo":retry?"Nghe lại 4 câu":"Vào phần đọc"} →</button></div>
    </div>`;
}

export function readView(u,a){
  const i=a.index,[value,note]=sampleList(u)[i];
  return `<article class="ipa-card">
      <div class="ipa-line"><b class="ipa-label">Phần 2 · ${i<8?"Từ đơn":"Câu ngắn"}</b> Mục ${i+1}/11</div>
      ${bar(i+1,11,"Mục đang đọc")}
      <h2 class="ipa-target" lang="en-GB">${value}</h2><p>${i<8?"/"+note+"/":note}</p>
      <div class="ipa-row"><button data-hear data-sample="${i<8?i:i+4}">${icon("volume")} Nghe mẫu</button>
        <button data-hear data-sample="${i<8?i:i+4}" data-slow>Nghe chậm</button></div>
      <div class="ipa-record"></div>
      <div class="ipa-answer" hidden role="status"></div>
      <div class="ipa-mark">
        <b>Tự đánh giá sau khi nghe lại</b>
        <div class="ipa-row"><button data-self="40">Cần luyện thêm</button><button data-self="100">Đã đọc rõ</button></div>
        <small>Tự đánh giá tương ứng 40 hoặc 100 điểm. Bỏ qua tính 0 điểm.</small>
      </div>
      <p data-marked role="status"></p>
    </article>
    <div class="ipa-line"><button data-back>← Mục trước</button>
      <div class="ipa-row"><button data-skip>Bỏ qua</button><button data-forward class="ipa-primary">Mục tiếp theo →</button></div>
    </div>`;
}

export function resultView(u,a,r,next,trial,review){
  const weak=r.weak.map(i=>sampleList(u)[i][0]);
  return `<section class="ipa-result ipa-stack">
    <article class="ipa-card">
      <div class="ipa-ring ${r.pass?"passed":""}" style="--score:${r.score}%"><div><b>${r.score}</b> / 100</div></div>
      <h3>${r.pass?"Đã đạt":"Cần luyện thêm"} · Âm /${u.sound}/</h3>
      <p>Nghe ${r.listening}/4 · Từ ${r.words}% · Câu ${r.sentences}%</p>
      <p>${r.pass?"Bạn đã đạt yêu cầu của bài.":"Để qua bài, cần tổng từ 80 điểm, phần câu từ 70% và nghe đúng ít nhất 3/4."}</p>
      <small>Điểm luyện tập dựa trên nghe, đối chiếu từ và tự đánh giá. Điểm này chưa đo độ chính xác của từng âm vị.</small>
      <details><summary>Cách tính điểm bài luyện</summary>
        <p>Nghe chiếm 20%, từ đơn 40%, câu ngắn 40%. Số mục tự đánh giá là ${r.self}, gõ lại là ${r.typed}, nhận dạng là ${r.recognized}. Mục bỏ qua tính 0.</p>
        <p>Điểm khớp lời dựa vào số từ đúng, tính cả từ thừa.</p></details>
    </article>
    <article class="ipa-card"><h3>${weak.length||!r.pass?"Cần cải thiện":"Tiếp tục duy trì"}</h3>
      ${weak.length?`<p>${weak.map(esc).join(" · ")}</p>`:""}<p>${u.tip}</p>
      ${weak.length?'<button data-revisit>Luyện mục cần sửa</button>':""}
    </article>
    <article class="ipa-card"><h3>${icon("calendar")} Ôn nhanh ${review?"ngày "+review.split("-").reverse().join("/"):""}</h3>
      <p>${trial?"Lượt thử được tính khi bạn bấm Hoàn thành lượt.":"Khi đến hạn, bài sẽ xuất hiện ở mục Ôn tập hôm nay."}</p></article>
    <a class="ipa-card" href="${trial?"trial.html?skill=speaking":"student-talk.html"}">Thử dùng âm /${u.sound}/ trong hội thoại →</a>
    <div class="ipa-line"><button data-restart>Luyện lại</button>${!trial&&next?`<button class="ipa-primary" data-next-lesson ${r.pass?"":"disabled"}>Bài kế tiếp →</button>`:""}
      ${trial?'<button class="ipa-primary" id="done">Hoàn thành lượt →</button>':'<button data-home>Về tổng quan</button>'}</div>
    <p role="status" data-result-state></p>
  </section>`;
}
