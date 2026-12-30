import {videos} from "../domain/trial-videos.js";
import {api,esc,icon,$,show,on,onListen,problem} from "./entry-ui.js";
import {groups,words,capabilities,record,modules,updateNotebook} from "../domain/trial.js";
import {server} from "../runtime.js";
import {dialogue} from "../domain/plans.js";
import {speakLines,stop} from "../services/speech.js";
import {figure} from "../components/wardrobe.js";
import {goods} from "../domain/reward-engine.js";
const sampleKey="lf.trial.3";
let state,active;
async function update(group,unit){
  if(server)state=await api("trial/usage",group?{group,unit}:null);
  else{
    const data=JSON.parse(localStorage.getItem(sampleKey)||"{}");
    if(group){
      record(data,group,unit);
      if(group==="planner"&&!data.focusUntil)data.focusUntil=Date.now()+300000;
      data.last=group;
      localStorage.setItem(sampleKey,JSON.stringify(data));
    }
    state={data,features:capabilities(data)};
  }
  if(group)localStorage.setItem("lf.trial.last",group);
}
async function saveNotebook(changes){
  const edit={rev:state.data.notebook?.rev||0,...changes};
  if(server)state=await api("trial/notebook",edit);
  else{
    const data=JSON.parse(localStorage.getItem(sampleKey)||"{}");
    updateNotebook(data,edit);
    localStorage.setItem(sampleKey,JSON.stringify(data));
    state={data,features:capabilities(data)};
  }
  localStorage.setItem("lf.trial.last",state.data.last);
}
const choose='<a class="button primary" href="placement.html">Kiểm tra trình độ để đăng ký</a>';
const more='<a href="trial.html">Thử kỹ năng khác</a>';
const categories=[
  ["Kỹ năng",["listening","speaking","reading","writing","pronunciation","chat"]],
  ["Bài học",["video","grammar","dictionary","words","cards"]],
  ["Mục tiêu",["planner","quiz","exams","classroom","rewards"]]
];
function home(){
  const {features,data}=state;
  const tried=modules.filter(k=>features[k].used).length;
  show(`<div class="stack"><section class="panel between trial-front"><div><span class="pill">Đang dùng bản trải nghiệm</span>
    <h1>Học thử cùng Lumi</h1><p>Đã thử ${tried} / ${modules.length} nhóm · ${server?"Lượt thử theo phiên khách":"Dữ liệu mẫu trên trình duyệt"}</p>
    <progress max="${modules.length}" value="${tried}"></progress><div class="row">${data.last?`<a class="button primary" href="?skill=${data.last}">Tiếp tục học thử</a>`:""}<a href="placement.html">Kiểm tra trình độ →</a></div></div>
    <div class="flight">${figure(12,{},200)}</div></section>
    <div class="between trial-nav"><div class="row" aria-label="Nhóm học thử" role="group">${["Tất cả",...categories.map(x=>x[0])].map((label,i)=>`<button data-topic="${i}" aria-pressed="${i===0}">${label}</button>`).join("")}</div>
      <label class="trial-search"><input id="trial-query" type="search" placeholder="Tìm hoạt động…" aria-label="Tìm hoạt động"></label></div>
    <div class="three trial-selection">${modules.map(k=>{
      const f=features[k],[name,,extra,ic]=groups[k];
      return `<a class="panel trial-tile" data-skill="${k}" href="?skill=${k}"><div class="between"><span class="trial-glyph">${icon(ic)}</span><span class="pill">Học thử · ${f.mode!=="open"?"Tạm khóa":f.remaining?"Còn "+f.remaining+"/"+f.limit+" lượt":"Đã dùng hết lượt"}</span></div>
        <h2>${name}</h2><small>${esc(f.message)||"Sau duyệt · "+extra}</small></a>`;
    }).join("")}</div><p id="trial-none" class="panel" role="status" hidden>Chưa tìm thấy hoạt động phù hợp. Hãy đổi từ khóa hoặc chọn tất cả.</p></div>`);
  const normalize=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replaceAll("đ","d");
  let category=0;
  function filter(){
    const query=normalize($("#trial-query").value.trim());
    let hits=0;
    for(const a of document.querySelectorAll("[data-skill]")){
      const k=a.dataset.skill;
      a.hidden=!!category&&!categories[category-1][1].includes(k)||!normalize(groups[k][0]+" "+groups[k][2]).includes(query);
      if(!a.hidden)hits++;
    }
    $("#trial-none").hidden=hits>0;
  }
  $("#trial-query").oninput=filter;
  for(const btn of document.querySelectorAll("[data-topic]"))btn.onclick=()=>{
    category=Number(btn.dataset.topic);
    for(const other of document.querySelectorAll("[data-topic]"))other.setAttribute("aria-pressed",String(btn===other));
    filter();
  };
}
function body(html){
  stop();
  show(`<div class="narrow panel stack"><div class="between"><a href="trial.html">← Học thử</a><span class="pill">${state.features[active].remaining} lượt còn lại</span></div>
    <h1>${groups[active][0]}</h1>${html}</div>`);
}
function end(text=""){
  const f=state.features[active];
  body(`<div class="slab"><b>${esc(f.message)||"Đã dùng "+f.used+"/"+f.limit+" lượt mẫu"}</b><p>${esc(text)}</p>${f.remaining?'<a href="">Lượt tiếp theo →</a>':""}</div>
    <p>Sau duyệt · ${groups[active][2]}</p>${choose}${more}<a href="../index.html?login=1">Đã có tài khoản</a>`);
}
function listen(lines){
  onListen("#play",async()=>{
    const ok=await speakLines(lines);
    if(ok===false)throw Error("Máy chưa có giọng đọc phù hợp. Mở lời thoại bên dưới.");
  });
}
const script=lines=>`<button id="play">${icon("headphones")} Nghe lại</button><details><summary>Xem lời thoại</summary>${lines.map(s=>`<p lang="en">${esc(s)}</p>`).join("")}</details>`;
const questions={
  listening:[["Where will they meet?",["At the café","In the study room"],1,"The study room upstairs is open until six."]],
  reading:[["What should you do at 4 p.m.?",["Use the upstairs room","Wait at the café"],0,"The café closes at three."]],
  quiz:[["Can we meet at four ___?",["instead","until"],0,"Instead diễn tả lựa chọn thay thế."]],
  exams:[["The lab ___ at two every day.",["open","opens"],1,"The lab là chủ ngữ số ít."],["I have been here ___ two.",["since","for"],0,"Two là mốc bắt đầu."],["The meeting was moved to Friday. When is it now?",["Friday","Thursday"],0,"Moved to chỉ ngày mới."]]
};
function quiz(i=0,count=0){
  const [title,options,answer,why]=questions[active][i];
  body(`${active==="listening"?script(dialogue):active==="reading"?'<blockquote lang="en">The café closes at three. Study room B, upstairs, is available until six.</blockquote>':""}
    <h2 lang="en">${title}</h2>${options.map((s,j)=>`<button id="pick${j}">${s}</button>`).join("")}<div id="why"></div>`);
  listen(dialogue);
  options.forEach((_,j)=>on("#pick"+j,()=>{
    document.querySelectorAll("[id^=pick]").forEach(b=>b.disabled=true);
    count+=Number(j===answer);
    $("#why").innerHTML=`<div class="slab"><b>${j===answer?"Chính xác":"Đáp án · "+options[answer]}</b>${why}</div><button class="primary" id="next">Tiếp tục</button>`;
    on("#next",async()=>{
      if(i+1<questions[active].length)return quiz(i+1,count);
      await update(active,0);end("Đúng "+count+"/"+questions[active].length+" câu.");
    });
  }));
}
function lexicon(){
  body(`<p>Tra từ trong bộ “Đổi lịch học nhóm”. Mỗi từ mới chỉ trừ một lượt.</p><div class="row">${words.map(([w],i)=>`<button data-word="${i}">${w}</button>`).join("")}</div><div id="term"></div>
    <h3>Đã lưu</h3><div id="book"></div>${more}`);
  const book=()=>$("#book").textContent=(state.data.words||[]).map(i=>words[i].join(" · ")).join(" / ")||"Chưa có từ nào";
  book();
  document.querySelectorAll("[data-word]").forEach(b=>on('[data-word="'+b.dataset.word+'"]',async()=>{
    const i=Number(b.dataset.word);
    await update("dictionary",i);
    const [word,meaning]=words[i];
    $("#term").innerHTML=`<div class="slab"><h2>${word}</h2><p>${meaning}</p><button id="play">Nghe</button> <button id="save" ${state.data.words?.includes(i)?"disabled":""}>${state.data.words?.includes(i)?"Đã lưu":"Lưu từ · Còn "+state.features.words.remaining+" lượt"}</button></div>`;
    listen([word]);on("#save",async()=>{await update("words",i);book();$(".pill").textContent=state.features[active].remaining+" lượt còn lại";$("#save").textContent="Đã lưu";$("#save").disabled=true});
    $(".pill").textContent=state.features[active].remaining+" lượt còn lại";
  }));
}
function cards(i=0){
  body(`<p>Thẻ ${i+1}/10</p><button id="flip" class="slab"><h1>${words[i][0]}</h1>Lật thẻ</button><button id="continue" disabled>Tiếp tục</button>`);
  on("#flip",()=>{$("#flip").textContent=words[i][1];$("#continue").disabled=false});
  on("#continue",async()=>{if(i<9)return cards(i+1);await update("cards",0);end("Đã ôn 10 từ trong bộ Đổi lịch học nhóm.")});
}
function video(unit){
  const {title,name,lines}=videos[unit];
  const key="lf.trial.clip."+unit;
  const saved=JSON.parse(sessionStorage.getItem(key)||"{}");
  let i=Math.max(0,Math.min(lines.length-1,Number(saved.line)||0)),loop=false,hidden=false,bilingual=true;
  const drafts=saved.drafts||{};
  const persist=()=>sessionStorage.setItem(key,JSON.stringify({line:i,drafts}));
  body(`<div class="between"><h2>${title}</h2><span class="pill">${unit+1}/2 · Giọng máy</span></div>
    <video id="film" controls playsinline preload="auto"></video>
    <div class="slab cue-rail"><div class="between"><b id="cue-count"></b><button id="hide">Ẩn phụ đề</button></div>
    <div id="cue" lang="en"></div><div id="cue-vi" lang="vi"></div><div id="meaning"></div></div>
    <div class="row"><button id="before">← Câu trước</button><button id="replay">Nghe lại</button>
    <button id="repeat" aria-pressed="false">Lặp câu</button><button id="after">Câu sau →</button></div>
    <div class="row"><button id="translate" aria-pressed="true" aria-controls="cue-vi">Ẩn bản dịch</button><button id="term">Tra cụm từ</button>
      <label class="inline">Tốc độ<select id="speed"><option>0.75</option><option selected>1</option><option>1.25</option></select></label></div>
    <label>Chép lại câu đang nghe<input id="dictate" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="240"></label>
    <div id="reveal" role="status"></div><button id="check">Đối chiếu</button>
    <button class="primary" id="done">Xong đoạn phim</button>${more}`);
  const film=$("#film"),input=$("#dictate");
  const showCue=()=>{
    $("#cue").textContent=hidden?"•••":lines[i].text;
    $("#cue-vi").textContent=lines[i].vi;
    $("#cue-vi").hidden=hidden||!bilingual;
    $("#translate").disabled=hidden;
    $("#cue-count").textContent="Câu "+(i+1)+" / "+lines.length;
    $("#before").disabled=i===0;$("#after").disabled=i===lines.length-1;
    $("#meaning").textContent=$("#reveal").textContent="";
    input.value=drafts[i]||"";
    persist();
  };
  const go=async n=>{
    if(!film.readyState)throw Error("Video đang tải. Hãy thử lại sau vài giây.");
    i=n;showCue();film.currentTime=lines[i].start;
    await film.play();
  };
  // Short local samples also work on static hosts without Range support.
  const url="../assets/video/"+name;
  let objectUrl;
  fetch(url).then(response=>{
    if(!response.ok)throw Error("Không thể tải bài nghe.");
    return response.blob();
  }).then(blob=>{
    if(!film.isConnected)return;
    objectUrl=URL.createObjectURL(blob);film.src=objectUrl;
  }).catch(()=>{film.src=url});
  const release=()=>{if(objectUrl)URL.revokeObjectURL(objectUrl)};
  window.addEventListener("pagehide",e=>{if(!e.persisted)release()});
  film.onloadedmetadata=()=>{if(i)film.currentTime=lines[i].start};
  film.onseeked=()=>{
    const next=Math.max(0,lines.findLastIndex(line=>line.start<=film.currentTime+.02));
    if(i!==next){i=next;showCue()}
  };
  const sync=()=>{
    if(film.seeking)return;
    if(loop&&lines[i+1]&&film.currentTime>=lines[i+1].start-.08){film.currentTime=lines[i].start;return}
    const n=lines.findLastIndex(line=>line.start<=film.currentTime+.02);
    if(n>=0&&n!==i){i=n;showCue()}
  };
  film.ontimeupdate=sync;
  film.onended=()=>{if(loop)go(i).catch(problem)};
  film.onerror=()=>problem(Error("Chưa mở được video. Bạn vẫn có thể chọn từng câu và đọc lời thoại."));
  input.oninput=()=>{drafts[i]=input.value;persist()};
  input.onfocus=()=>{if(!loop)film.pause()};
  $("#speed").onchange=e=>film.playbackRate=Number(e.target.value);
  on("#hide",button=>{hidden=!hidden;button.textContent=hidden?"Hiện phụ đề":"Ẩn phụ đề";showCue()});
  on("#translate",button=>{
    bilingual=!bilingual;
    $("#cue-vi").hidden=!bilingual;
    button.setAttribute("aria-pressed",String(bilingual));
    button.textContent=bilingual?"Ẩn bản dịch":"Hiện bản dịch";
  });
  on("#term",()=>$("#meaning").textContent=lines[i].term+" · "+lines[i].meaning);
  on("#before",()=>go(i-1));on("#after",()=>go(i+1));on("#replay",()=>go(i));
  on("#repeat",button=>{
    loop=!loop;button.setAttribute("aria-pressed",String(loop));button.textContent=loop?"Dừng lặp":"Lặp câu";
    if(loop)return go(i);
  });
  on("#check",()=>{
    film.pause();
    const clean=v=>v.toLowerCase().replace(/[.!?,’']/g,"").replace(/\s+/g," ").trim();
    $("#reveal").textContent=clean(input.value)===clean(lines[i].text)?"Chính xác!":"Câu mẫu · "+lines[i].text;
  });
  on("#done",async()=>{film.pause();await update(active,unit);release();sessionStorage.removeItem(key);end("Bạn đã luyện theo video "+(unit+1)+".")});
  showCue();
}
function practice(unit){
  const chat=["Can we meet on Friday?","What time works for you?","Where shall we meet?","Can you bring your notes?","Could you confirm the plan?"];
  const lines=active==="chat"?[chat[unit]]:dialogue.slice(0,2);
  const live=state.provider&&["writing","chat"].includes(active);
  const oral=active==="speaking";
  body(`<div class="slab">${active==="chat"?"Hội thoại theo kịch bản · Không dùng AI trực tiếp":active==="classroom"?"Lớp mẫu · Nộp thử, không gửi cho người thật":"Đổi lịch học nhóm"}</div>
    ${oral||active==="chat"?script(lines):""}
    <p lang="en">${active==="chat"?lines[0]:oral?"Read aloud. Suggest a new meeting time.":"Write to Maya. Move the meeting to 4 p.m. in the upstairs study room."}</p>
    ${oral?"<p>Đọc theo mẫu rồi tự kiểm tra âm cuối và nhịp. Lượt này không chấm giọng.</p>":'<label>Câu trả lời<textarea id="draft" maxlength="600"></textarea></label>'}
    ${active==="writing"?`<div><p><small>${server?"Chỉ lưu khi bạn bấm Lưu nháp. Bạn có thể chuyển bản nháp sau khi kích hoạt.":"Bản nháp chỉ lưu trên trình duyệt."} Không ghi thông tin cá nhân.</small></p>
      <button id="save-writing">Lưu nháp</button> <span id="saved" role="status"></span></div>`:""}
    ${live?`<details><summary>Nhận góp ý từ AI · 1 lượt</summary>
      <p>Chỉ gửi câu trả lời tới ${esc(state.provider)}. Tránh nhập thông tin cá nhân. Nếu có lỗi, bạn giữ nguyên lượt.</p>
      <button id="aiSend" type="button">Đồng ý gửi câu này</button><p role="status" id="aiWait"></p></details>`:""}
    <button id="done" class="primary">${oral?"Đã tự luyện":"Gửi câu trả lời"}</button>`);
  listen(lines);
  if(active==="writing"){
    const draft=$("#draft");
    draft.value=state.data.notebook?.draft||"";
    draft.oninput=()=>$("#saved").textContent="Chưa lưu thay đổi";
    on("#save-writing",async()=>{
      const text=draft.value;
      await saveNotebook({kind:"draft",text});
      $("#saved").textContent=draft.value!==text?"Chưa lưu thay đổi":text.trim()?"Đã lưu bản nháp":"Đã xóa bản nháp";
    });
  }
  on("#aiSend",async el=>{
    const draft=$("#draft"),text=draft.value.trim();
    if(!text)throw Error("Hãy nhập câu cần góp ý.");
    el.disabled=draft.readOnly=true;$("#aiWait").textContent="Đang đọc câu của bạn…";
    try{
      state=await api("trial/coach",{provider:state.provider,group:active,unit,text,accepted:true});
      const r=state.result;
      localStorage.setItem("lf.trial.last",active);
      body(`<p>Gợi ý AI · ${esc(r.source)}</p><p lang="en">${esc(text)}</p>
        <div class="slab" lang="en">${active==="chat"?esc(r.reply):esc(r.original)+" → "+esc(r.replacement)}</div>
        <p>${esc(r.reason||r.hint)}</p>
        ${active==="writing"?'<label>Bản của bạn<textarea id="revise" maxlength="1200"></textarea></label><div class="row"><button id="accept">Dùng gợi ý</button><button id="undo">Giữ câu gốc</button></div>':""}
        ${state.features[active].remaining?'<button class="primary" id="nextTurn">Lượt tiếp theo</button>':choose}${more}`);
      if($("#revise"))$("#revise").value=text;
      on("#accept",()=>{$("#revise").value=text.slice(0,r.start)+r.replacement+text.slice(r.end)});
      on("#undo",()=>{$("#revise").value=text});
      on("#nextTurn",()=>practice(unit+1));
    }catch{
      if($("#aiWait")){$("#aiWait").textContent="AI chưa sẵn sàng. Câu trả lời vẫn còn, bạn có thể tiếp tục theo kịch bản.";el.hidden=true}
    }finally{
      el.disabled=draft.readOnly=false;
      if(!el.hidden&&$("#aiWait"))$("#aiWait").textContent="";
    }
  });
  on("#done",async()=>{
    const v=$("#draft")?.value.trim();
    if(!oral&&!v)throw Error("Viết thử một câu trước khi gửi.");
    await update(active,unit);
    if(active==="chat"&&state.features.chat.remaining)return practice(unit+1);
    end(oral?"Thử nói lại không nhìn lời.":active==="chat"?"Bạn đã hoàn tất cuộc hẹn mẫu.":((/four|4/i.test(v)&&/room|upstairs/i.test(v)?"Bạn đã nêu giờ và địa điểm. ":"Bổ sung giờ và địa điểm. ")+"Câu mẫu · Can we meet in the upstairs study room at four instead?"));
  });
}
function planner(){
  const prefs=state.data.notebook?.preferences||{minutes:20,accent:"US"};
  body(`<p>Tuần mẫu · Thứ hai nghe, thứ tư đọc, thứ sáu viết.</p>
    <label>Giờ học hôm nay<input id="time" type="time" required></label>
    <div class="slab stack"><h2>Mục tiêu của bạn</h2><div class="split">
      <label>Mỗi ngày<select id="minutes">${[10,20,30,45,60].map(n=>`<option value="${n}">${n} phút</option>`).join("")}</select></label>
      <label>Giọng đọc<select id="accent"><option value="US">Anh – Mỹ</option><option value="GB">Anh – Anh</option></select></label></div>
      <button id="keep-prefs">Lưu lựa chọn</button><small id="saved" role="status">${server?"Bạn có thể mang theo lựa chọn này khi kích hoạt tài khoản.":"Chỉ lưu trên trình duyệt."}</small>
    </div>
    <button class="primary" id="go">Bắt đầu 5 phút</button><div id="clock" role="timer"></div>`);
  $("#time").value=localStorage.getItem("lf.trial.time")||"19:00";
  $("#minutes").value=prefs.minutes;$("#accent").value=prefs.accent;
  on("#keep-prefs",async()=>{
    await saveNotebook({kind:"preferences",minutes:Number($("#minutes").value),accent:$("#accent").value});
    $("#saved").textContent="Đã lưu lựa chọn";
  });
  function resume(){
    const left=state.data.focusUntil-(state.now||Date.now());
    const endAt=performance.now()+left;
    body(`<h2>5 phút tập trung</h2><p>Giờ đã chọn · ${esc(localStorage.getItem("lf.trial.time")||"19:00")}</p>
      <div class="slab"><div id="clock" role="timer"></div><progress id="focus-meter" max="300"></progress></div>
      <p>Hãy nói lại lời hẹn bên dưới ba lần. Lần thứ hai, thay đổi giờ. Lần cuối, thử nói mà không nhìn câu mẫu.</p>
      <blockquote lang="en">Can we meet in the upstairs study room at four?</blockquote>${more}`);
    function tick(){
      const s=Math.max(0,Math.ceil((endAt-performance.now())/1000));
      $("#clock").textContent=Math.floor(s/60)+":"+String(s%60).padStart(2,"0");
      $("#focus-meter").value=300-s;
      if(!s){clearInterval(timer);end("Đã hết 5 phút tập trung.")}
    }
    const timer=setInterval(tick,500);tick();
    window.addEventListener("pagehide",()=>clearInterval(timer),{once:true});
  }
  if(state.data.focusUntil)return resume();
  on("#go",async()=>{
    const field=$("#time");
    if(!field.reportValidity())return;
    await update(active,0);
    localStorage.setItem("lf.trial.time",field.value);
    resume();
  });
}
async function start(){
  await update();
  active=new URLSearchParams(location.search).get("skill");
  if(!modules.includes(active))return home();
  const rule=state.features[active],unit=rule.used;
  if(active==="planner"&&rule.mode==="open"&&rule.limit&&(rule.remaining||state.data.focusUntil))return planner();
  if(rule.mode!=="open"||!rule.limit||!rule.remaining&&!["words","dictionary","rewards","grammar"].includes(active))return end();
  if(questions[active])return quiz();
  if(active==="grammar")return location.replace("grammar-lab.html?trial=1");
  if(active==="words"||active==="dictionary")return lexicon();
  if(active==="cards")return cards();
  if(active==="pronunciation"){
    const {ipaSession}=await import("../learning/ipa-session.js");
    show(`<div class="between"><a href="trial.html">← Học thử</a><span class="pill">${rule.remaining} lượt còn lại</span></div>
      <div class="ipa-lab ipa-app" id="ipa-course"></div>`);
    return ipaSession($("#ipa-course"),{trial:unit,onFinish:async()=>{
      await update("pronunciation",unit);end("Đã hoàn thành lượt luyện phát âm.");
    }});
  }
  if(active==="video")return video(unit);
  if(active==="rewards"){
    const items=goods.filter(g=>["body","neck","pin"].includes(g.slot));
    body(`<div id="lumi" class="flight"></div><select id="wear" aria-label="Trang phục">${items.map((g,i)=>`<option value="${i}">${esc(g.title)} · ${g.price} xu</option>`).join("")}</select>
      <p>Thử đồ tùy thích. Hoàn thành một nhóm học để nhận 300 xu thử. Không chuyển vào ví thật.</p><button id="buy">Đổi một món</button>${more}`);
    const item=()=>items[Number($("#wear").value)];
    ($("#wear").onchange=()=>$("#lumi").innerHTML=figure(8,{[item().slot]:item().id}))();
    const old=localStorage.getItem("lf.trial.item");
    if(!rule.remaining){$("#buy").disabled=true;$("#buy").textContent=old?"Đã đổi · "+old:"Đã hết lượt";}
    on("#buy",async()=>{
      if(!modules.some(k=>k!=="rewards"&&state.features[k].used))throw Error("Hãy thử một nhóm học để nhận xu.");
      await update(active,0);localStorage.setItem("lf.trial.item",item().title);end("Đã đổi "+item().title+". Còn "+(300-item().price)+" xu thử.");
    });return;
  }
  practice(unit);
}
window.addEventListener("pagehide",stop);
start().catch(problem);
