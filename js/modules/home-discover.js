import {href,icon,toast} from "../ui.js";
import {speakLines,stop} from "../services/speech.js";

const levels=[
  ["A1","Bắt đầu","Giới thiệu tên, nơi ở và hiểu câu hỏi ngắn khi người đối diện nói chậm.","I live near the library."],
  ["A2","Cơ bản","Trao đổi thông tin quen thuộc, chẳng hạn hỏi giờ hoặc nhờ bạn đổi lịch.","Can we meet at four instead?"],
  ["B1","Độc lập","Giải thích lựa chọn, kể trải nghiệm và đưa ra lý do cho kế hoạch của mình.","I'd rather meet upstairs because it's quieter there."],
  ["B2","Tự tin","Trình bày quan điểm rõ ràng và so sánh các giải pháp cho một vấn đề.","Moving the session online would make it easier for everyone to attend."],
  ["C1","Linh hoạt","Điều chỉnh cách diễn đạt theo người nghe và xử lý ý nghĩa hàm ẩn.","Given the circumstances, it might be worth rethinking our approach."],
  ["C2","Thành thạo","Nhận ra sắc thái tinh tế và diễn đạt chính xác trong tình huống phức tạp.","What looked like a concession was, in hindsight, a deft change of tack."],
];
const sounds=[
  ["think","/θɪŋk/","thing","/θɪŋ/","Ở cuối think, chặn rồi bật nhẹ âm /k/ sau /ŋ/. Thing dừng lại ở /ŋ/."],
  ["ship","/ʃɪp/","sheep","/ʃiːp/","Với ship, thả lỏng lưỡi khi đọc /ɪ/. Với sheep, nâng lưỡi cao hơn và kéo dài âm /iː/."],
  ["fan","/fæn/","van","/væn/","Răng trên chạm nhẹ môi dưới. Đặt tay lên cổ để cảm nhận độ rung khi đọc /v/ trong van."],
];
const reading=[
  ["Kỹ năng nghe","Nghe một đoạn theo ba lượt","campus","Bắt đầu bằng một lượt nghe để nắm ý chính. Nghe lần hai, dừng ở mỗi câu và ghi những từ bạn bắt được. Lần cuối, mở phụ đề để tìm đúng chỗ mình đã nghe nhầm. Tắt chữ và thử nói cùng nhân vật.", "#try-video","Thử với video"],
  ["Ngữ pháp","Khi nào dùng for và since?","lumi-path","Nếu muốn nói quãng thời gian, dùng for như trong “for two hours”. Nếu muốn chỉ mốc bắt đầu, dùng since như trong “since nine”. Hãy thử cùng một hoạt động với cả hai cách kể trong phòng học của Lumi.",href("grammar-lab")+"?trial=1&lesson=library","Đến thư viện của Lumi"],
  ["Từ vựng","Biến một từ thành cả câu","lumi-flight","Đừng chỉ ghi nghĩa của instead. Hãy gắn nó với một việc bạn thường làm, chẳng hạn “Can we meet at four instead?”. Ngày mai, thử dùng lại câu với một giờ khác trước khi xem thẻ.",href("trial")+"?skill=cards","Lật thẻ cùng Lumi"],
];
const chapter=(number,name,detail)=>`<div class="chapter" data-number="${number}"><span><b>(${number})</b> ${name}</span><span>${detail}</span></div>`;
const cefrNames=["Mới bắt đầu","Sơ cấp","Trung cấp","Trung cao cấp","Cao cấp","Thành thạo"];
export const placementBlock=()=>`<section id="levels" class="folio ice"><div class="lf-bound">
  ${chapter("01","Kiểm tra trình độ","Thang CEFR · A1 → C2")}
  <div class="folio-cols">
  <div class="folio-copy"><div class="flag">Kiểm tra trình độ</div>
    <h2>Bạn đang ở đâu<br><em>trên thang CEFR?</em></h2>
    <p>Khám phá sáu bậc tiếng Anh từ A1 đến C2. Chọn một bậc để nghe câu mẫu, sau đó làm bài kiểm tra để tìm điểm bắt đầu phù hợp.</p>
    <div class="lf-facts"><span><b>6</b>Bậc tham khảo</span><span><b>A1–C2</b>Thang CEFR</span><span><b>0đ</b>Kiểm tra thử</span></div>
  </div>
  <div class="cefr-lab">
    <div class="level-line" role="group" aria-label="Chọn bậc CEFR">
      <div class="level-pointer" aria-hidden="true"><i>Đang xem</i></div>
      ${levels.map(([level],i)=>`<button data-cefr="${i}"><b>${level}</b><span>${cefrNames[i]}</span></button>`).join("")}
    </div>
    <div id="level-sample" aria-live="polite"></div>
    <div class="level-actions"><button id="sample-audio">${icon("volume")} Nghe mẫu</button>
    <a class="lf-begin lf-test" href="${href('placement')}">Kiểm tra trình độ</a></div>
  </div></div></div></section>`;

export const pathway=()=>`<section id="path" class="folio"><div class="lf-bound">
   ${chapter("02","Lộ trình học","Chặng học → Bài luyện → Kiểm tra")}
   <div id="lf-explorer"></div></div></section>
   <div class="lf-marquee" aria-label="Kỹ năng trên LinguaFlow"><div class="marquee-track">${[0,1].map(k=>`<div ${k?'aria-hidden="true"':""}>${[["headphones","Listening"],["mic","Speaking"],["book","Reading"],["clipboard","Writing"],["layers","Grammar"],["video","Video Studio"]].map(([ic,label])=>`<span>${icon(ic)} ${label}</span>`).join("")}</div>`).join("")}</div></div>`;

const talks=[
 ["CF","Gọi món ở quán","nhân viên quán","A2","What can I get you today?","I'd like two ice coffees, please.","iced coffees","Of course. Would you like milk with those?","Yes, just a little milk, please."],
 ["HT","Nhận phòng khách sạn","lễ tân","A2","Good evening. How can I help you?","I booked a room for two night.","two nights","Could I have your name, please?","It's under the name Nguyen."],
 ["JB","Phỏng vấn thực tập","nhà tuyển dụng","B1","What did you learn from your last project?","I learned how to working in a team.","how to work","Can you give me an example?","I helped my team divide the work."],
 ["CL","Hẹn học nhóm","bạn học","B1","What time works for you?","Let's meet in four o'clock.","at four o'clock","Great. Where should we meet?","Let's meet by the library stairs."]
];
const phrase=[
 ["I","aɪ","/aɪ/","Mở miệng rồi đưa lưỡi dần lên cao. Nối hai phần thành một âm liền."],
 ["think","θɪŋk","/θ/","Đặt đầu lưỡi nhẹ giữa hai hàm răng và thổi hơi. Giữ cổ họng không rung, tránh bật thành âm /t/."],
 ["this","ðɪs","/ð/","Vẫn đặt đầu lưỡi giữa hai hàm răng như khi đọc think, lần này thêm rung ở cổ họng."],
 ["is","ɪz","/z/","Giữ tiếng rung ở cuối từ, sau đó nối nhẹ sang từ tiếp theo."],
 ["the","ðə","/ə/","Đọc nhẹ và ngắn trước phụ âm đầu của right."],
 ["right","raɪt","/r/","Nâng đầu lưỡi nhưng không chạm vòm miệng. Đừng bỏ âm /t/ cuối."],
 ["path","pɑːθ","/θ/","Kết thúc bằng một luồng hơi qua đầu lưỡi. Đây là cách đọc Anh – Anh."]
];
export const voiceBlock=()=>`<section class="folio ice" id="pronunciation"><div class="lf-bound">
 ${chapter("03","Học & luyện","Phát âm · Hội thoại")}
 <div class="folio-cols voice-layout">
  <div class="folio-copy"><div class="flag">Luyện phát âm IPA</div><h2>Nghe từng âm,<br>nói rõ <em>từng từ.</em></h2>
    <p>Chọn một từ trong câu để xem cách đặt lưỡi, môi và điều chỉnh luồng hơi. Nghe giọng mẫu rồi tự đọc lại cả câu.</p>
    <ol><li>Đọc phiên âm ngay dưới mỗi từ</li><li>Phân biệt âm hữu thanh và vô thanh</li><li>Nghe và đối chiếu các cặp âm dễ nhầm</li></ol>
    <a class="lf-begin" href="${href('trial')}?skill=pronunciation">Vào luyện phát âm</a>
  </div>
  <div class="sound-lab">
    <div class="sound-title"><span>●</span> Bài nói · /θ/ &amp; /ð/ <button id="sentence">${icon("volume")} Nghe cả câu</button></div>
    <div class="sound-body">
      <div class="ipa-words">${phrase.map(([word,ipa],i)=>`<button lang="en" data-sound="${i}"><b>${word}</b>/${ipa}/</button>`).join("")}</div>
      <div id="sound-hint" aria-live="polite"></div>
      <button class="wave" id="sound-play"><b>▶</b><span aria-hidden="true">${Array.from({length:67},(_,i)=>`<i style="--bar:${10+Math.round(38*Math.abs(Math.cos(i*28)*Math.sin(i/7)))}px;--delay:${-i*.12}s"></i>`).join("")}</span><strong>Nghe từ</strong></button>
      <div class="voice-actions"><div id="voice-pair"></div><button id="pair-next">Cặp tiếp theo ${icon("arrow-right")}</button></div>
    </div>
  </div>
 </div>
 <div id="talk" class="chat-layout">
  <div class="talk-demo">
   <div class="talk-topics">${talks.map(([code,name,role,level],i)=>`<button data-topic="${i}"><b>${code}</b><span><strong>${name}</strong><small>Vai ${role}</small></span><i>${level}</i></button>`).join("")}</div>
   <div class="talk-scene"><div class="talk-header"></div><div id="talk-lines"></div>
    <div class="talk-buttons"><button id="hear-talk" aria-label="Nghe hội thoại">${icon("volume")}</button><button id="your-turn">Thử trả lời →</button><button id="hold-talk" aria-label="Dừng đổi tình huống">Ⅱ</button></div>
   </div>
  </div>
  <div class="folio-copy"><div class="flag">Lumi Talk</div><h2>Thử nhập vai,<br><em>luyện phản xạ.</em></h2>
    <p>Chọn một tình huống, nhận ra lỗi trong câu trả lời mẫu rồi thử nói theo cách của bạn.</p>
    <a class="lf-begin" href="${href("trial")}?skill=chat">Hội thoại 5 lượt</a>
  </div>
 </div>
 </div></section>`;
export const exploreMore=()=>`<section id="plans" class="lf-bound lf-plans">
  <div class="lf-caption">Chọn cách học</div><h2>Học thử trước, quyết định sau.</h2>
  <div class="study-options">
    <article><h3>Học thử</h3><strong>Miễn phí</strong><p>Thử 16 nhóm hoạt động theo hạn mức. Học cùng Lumi và làm bài mẫu trước khi đăng ký.</p><a href="${href('trial')}" class="lf-begin">Vào học thử</a></article>
    <article><h3>Tài khoản học viên</h3><strong>Theo lớp học</strong><p>Lưu tiến độ, nhận bài từ giảng viên và ôn theo lịch cá nhân sau khi được duyệt. Thông tin học phí do lớp cung cấp.</p><a href="${href('placement')}" class="lf-begin">Kiểm tra đầu vào</a></article>
  </div></section>
  </dialog>
  <section class="folio" id="journal"><div class="lf-bound">
    ${chapter("04","Góc tự học","Thử thách · Bài viết")}
    <div class="community-grid">
      <div><h2>Hôm nay bạn sẽ nói gì?</h2><p>Thử thách một phút cùng Lumi. Chọn câu hợp với tình huống.</p>
        <div class="quick-practice"><img loading="lazy" src="assets/images/home/lumi-flight.webp" width="165" height="132" alt="Lumi">
        <div id="daily-example"></div></div>
      </div>
      <div><h2>Bài viết mới</h2><div class="link-list">${reading.map(([kind,title,art],i)=>`<button data-read="${i}" aria-haspopup="dialog">
        <img src="assets/images/home/${art}.webp" loading="lazy" alt="">
        <span><strong>${title}</strong><small>${kind}</small></span>${icon('arrow-right')}</button>`).join("")}</div>
      </div>
    </div>
    <dialog aria-labelledby="tip-title" id="read-tip"></dialog>
  </div></section>
  <div class="lf-bound faq-hat">${chapter("05","Hỏi đáp","Đồng hành cùng bạn")}</div>`;

export const showcase=()=>`<dialog class="showcase" aria-labelledby="showcase-title">
  <div class="panel-bar"><span id="showcase-title"></span><form method="dialog"><button aria-label="Đóng cửa sổ" autofocus>×</button></form></div>`;

export function showcaseTabs(host){
  const dialog=host.querySelector(".showcase");
  const panes=[...dialog.querySelectorAll(":scope > section")];
  const titles={"home-video":"Luyện tại chỗ",lessons:"Thư viện bài học",teaching:"Dành cho giảng viên",gifts:"Quà tặng",plans:"Gói học"};
  const stopPreview=()=>{
    dialog.querySelectorAll("audio,video").forEach(m=>m.pause());
    stop();
  };
  dialog.addEventListener("close",()=>{
    stopPreview();
    if(/^#(try-|features|lessons|home-video|gifts|plans|teaching)/.test(location.hash))
      history.replaceState(null,"",location.pathname+location.search);
  });
  dialog.addEventListener("click",e=>{
    if(e.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
  });
  return id=>{
    // Trang chủ dựng lại sau nút Thử lại: bộ nghe của lần dựng trước không được mở hộp thoại đã gỡ.
    if(!dialog.isConnected)return true;
    if(id==="features")id="home-video";
    if(!panes.some(p=>p.id===id)){
      if(dialog.open)dialog.close();
      return false;
    }
    stopPreview();
    for(const p of panes)p.hidden=p.id!==id;
    host.querySelector("#showcase-title").textContent="LinguaFlow · "+titles[id];
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;
    return true;
  };
}
export function footer(brand){
  const columns=[
    ["Khám phá",["Thang CEFR","#levels"],["Kiểm tra đầu vào",href("placement")],["Lộ trình cá nhân","#path"],["Bài học theo trình độ","#lessons"],["Học thử và học phí","#plans"]],
    ["Thực hành",["Hội thoại cùng Lumi","#talk"],["Video và phụ đề","#try-video"],["Ngữ pháp 3D",href("grammar-lab")+"?trial=1"],["Phát âm IPA","#pronunciation"],["Từ điển",href("trial")+"?skill=dictionary"]],
    ["Đồng hành",["Quà tặng","#gifts"],["Góc tự học","#journal"],["Dành cho giảng viên","#teaching"],["Hỏi đáp","#questions"],["Học thử cùng Lumi",href("trial")]]
  ];
  return `<footer class="lf-bottom"><div class="lf-bound">
    <div class="lf-links"><div>${brand}<p>Học từ một câu ngắn.<br>Tự tin trong từng cuộc trò chuyện.</p></div>
    ${columns.map(([heading,...links])=>`<nav aria-label="${heading}"><strong>${heading}</strong>${links.map(([name,url])=>`<a href="${url}">${name}</a>`).join("")}</nav>`).join("")}</div>
    <div class="lf-credits"><small>LinguaFlow · Đồ án học tiếng Anh CSE122</small><a href="#intro">Về đầu trang ↑</a></div>
  </div></footer>`;
}
export function bindDiscovery(host){
  const get=s=>host.querySelector(s);
  let sample=0,pair=0,session=0;
  const say=async text=>{
    stop(); const token=++session;
    const ok=await speakLines([text]).catch(()=>false);
    if(ok===false && session===token)toast("Chưa phát được giọng mẫu. Bạn có thể đọc theo phần chữ.");
  };
  function select(n){
    sample=n;
    const [level,,desc,line]=levels[n];
    get(".level-line").style.setProperty("--pos",100*(n+.5)/6+"%");
    host.querySelectorAll("[data-cefr]").forEach((b,i)=>b.setAttribute("aria-pressed",String(i===n)));
    get("#level-sample").innerHTML=`<div><small>Ở bậc ${level}, bạn có thể</small><p>${desc}</p></div><div><small>Câu mẫu</small><p lang="en">“${line}”</p></div><div><small>Bậc</small><b>${n+1}/6</b></div>`;
  }
  host.querySelectorAll("[data-cefr]").forEach((b,i)=>{
    b.onclick=()=>select(i);
    b.onkeydown=e=>{
      if(!["ArrowRight","ArrowLeft"].includes(e.key))return;
      e.preventDefault();select((i+(e.key==="ArrowRight"?1:5))%6);
      get(`[data-cefr="${sample}"]`).focus();
    };
  });
  select(1);
  get("#sample-audio").onclick=()=>say(levels[sample][3]);
  let chosen=1;
  function pick(n){
    chosen=n;
    host.querySelectorAll("[data-sound]").forEach((b,i)=>b.setAttribute("aria-pressed",String(i===n)));
    const [word,,symbol,hint]=phrase[n];
    get("#sound-hint").innerHTML=`<strong>${symbol}</strong><div><small>Cách đọc · ${word}</small><p>${hint}</p></div>`;
  }
  host.querySelectorAll("[data-sound]").forEach((b,i)=>b.onclick=()=>pick(i));
  pick(1);
  const play=get("#sound-play");
  const voice=async line=>{
    const mine=session+1;
    play.classList.add("playing");
    await say(line);
    // Câu trước bị ngắt thì để câu đang đọc giữ hiệu ứng.
    if(session===mine)play.classList.remove("playing");
  };
  play.onclick=()=>voice(phrase[chosen][0]);
  get("#sentence").onclick=()=>voice(phrase.map(p=>p[0]).join(" "));
  function renderPair(){
    const items=sounds[pair];
    get("#voice-pair").innerHTML=[0,2].map(i=>`<button lang="en" title="${items[i+1]}">${icon("volume")} ${items[i]}</button>`).join("")+`<small>${items[4]}</small>`;
    get("#voice-pair").querySelectorAll("button").forEach((b,i)=>b.onclick=()=>voice(items[i*2]));
  }
  get("#pair-next").onclick=()=>{pair=(pair+1)%sounds.length;renderPair()};
  renderPair();
  const talk=get(".talk-demo"),hold=get("#hold-talk"),turn=get("#your-turn");
  let topic=0,paused=false,answered=false,timer;
  const still=()=>document.body.classList.contains("lf-still")||matchMedia("(prefers-reduced-motion: reduce)").matches;
  function schedule(){
    clearTimeout(timer);
    if(!paused&&!still()&&!document.hidden&&!talk.matches(":hover,:focus-within")){
      timer=setTimeout(()=>{if(!host.isConnected)return;const r=talk.getBoundingClientRect();
        if(r.bottom>0&&r.top<innerHeight)draw((topic+1)%talks.length);
        else schedule();
      },6900);
    }
    hold.textContent=paused||still()?"▶":"Ⅱ";
    hold.hidden=still();
    hold.setAttribute("aria-label",paused?"Tiếp tục đổi tình huống":"Dừng đổi tình huống");
  }
  function draw(n){
    topic=n;answered=false;
    const [,,role,level,first,response,fix,reply]=talks[n];
    get(".talk-header").innerHTML=`<span>●</span> Vai ${role} <small>Mẫu · ${level}</small>`;
    get("#talk-lines").innerHTML=`<p lang="en">${first}</p><p lang="en">${response}</p><b>Gợi ý sửa · ${fix}</b><p lang="en">${reply}</p>`;
    host.querySelectorAll("[data-topic]").forEach((b,i)=>b.setAttribute("aria-pressed",String(n===i)));
    turn.textContent="Thử trả lời →";
    schedule();
  }
  function pause(){paused=true;schedule()}
  host.querySelectorAll("[data-topic]").forEach((b,i)=>b.onclick=()=>{pause();draw(i)});
  get("#hear-talk").onclick=()=>{pause();const t=talks[topic];say(t[4]+" "+t[7])};
  turn.onclick=()=>{
    pause();
    if(answered)return draw(topic);
    answered=true;
    get("#talk-lines").innerHTML=`<p lang="en">${talks[topic][7]}</p><label>Đến lượt bạn<input maxlength="160" id="talk-reply" placeholder="Trả lời bằng tiếng Anh"></label><details><summary>Xem một cách trả lời</summary>${talks[topic][8]}</details><button id="read-reply">Nghe câu của bạn</button>`;
    get("#read-reply").onclick=()=>{const v=get("#talk-reply").value.trim();if(v)say(v);else toast("Hãy viết một câu trước khi nghe.")};
    turn.textContent="Xem lại hội thoại"; get("#talk-reply").focus();
  };
  hold.onclick=()=>{paused=!paused;if(!paused&&answered)draw(topic);schedule()};
  for(const e of ["pointerenter","pointerleave","focusin","focusout"])talk.addEventListener(e,()=>queueMicrotask(schedule));
  document.addEventListener("visibilitychange",schedule);
  get("[data-motion]").addEventListener("click",()=>queueMicrotask(schedule));
  draw(0);
  const mini=[
    ["Bạn muốn hẹn bạn học vào lúc bốn giờ.","Can we meet at four?","Can we meet in four?",0,"Dùng at trước một giờ cụ thể. In four hours có nghĩa là bốn tiếng nữa."],
    ["Bạn muốn nói mình đã chờ suốt 20 phút.","I've waited since 20 minutes.","I've waited for 20 minutes.",1,"For đi với khoảng thời gian. Since dùng để chỉ mốc bắt đầu."],
    ["Bạn đang ở quán và muốn gọi hai ly trà.","Two teas, please.","Two tea, please.",0,"Khi gọi món, teas có thể chỉ các phần trà. Bạn cũng có thể nói two cups of tea."]
  ];
  function quick(n){
    const [prompt,a,b,answer,why]=mini[n],target=get("#daily-example");
    target.innerHTML=`<small>THỬ THÁCH ${n+1} / ${mini.length}</small><h3>${prompt}</h3>
      <button lang="en">${a}</button><button lang="en">${b}</button><div role="status"></div>`;
    const options=[...target.querySelectorAll("button")];
    options.forEach((btn,i)=>btn.onclick=()=>{
      options.forEach(o=>o.disabled=true);
      options[answer].classList.add("correct");
      target.lastElementChild.innerHTML=`<p><b>${i===answer?"Chính xác!":"Thử nhớ mẹo này."}</b> ${why}</p><button>${n===mini.length-1?"Làm lại":"Tình huống tiếp theo"} →</button>`;
      target.lastElementChild.querySelector("button").onclick=()=>{quick((n+1)%mini.length);target.querySelector("button").focus({preventScroll:true})};
    });
  }
  quick(0);
  const dialog=get("#read-tip");
  host.querySelectorAll("[data-read]").forEach((b,i)=>b.onclick=()=>{
    const [kind,title,,copy,url,action]=reading[i];
    dialog.innerHTML=`<form method="dialog"><button class="lf-round" aria-label="Đóng bài viết">×</button></form><div class="lf-caption">${kind}</div><h2 id="tip-title">${title}</h2><p>${copy}</p><a class="lf-begin" href="${url}">${action}</a>`;
    dialog.querySelector("a").onclick=()=>dialog.close();
    dialog.showModal();
  });
}
