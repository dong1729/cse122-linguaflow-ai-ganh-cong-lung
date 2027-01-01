// Loaded before the styles in both shells. No account data goes into URLs.
(() => {
  const backend=!!document.querySelector('meta[name="linguaflow-backend"]');
  const scope=backend?"server":"demo";
  const read=key=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}};
  const root=document.documentElement;
  const media=matchMedia("(prefers-color-scheme: dark)");
  const member=document.querySelector('meta[name="lf-member"]')?.content;
  const goals=[10,20,30,45,60];
  let id=member?JSON.parse(decodeURIComponent(member)).id:null;
  try{id??=JSON.parse(sessionStorage.getItem("linguaflow.session"))?.id}catch{}
  const key=()=>`lf.theme.2.${scope}.${id||"guest"}`;
  const profile=uid=>read("linguaflow.member.v1:"+uid)?.profile||{};
  const account=member?JSON.parse(decodeURIComponent(member)):null;
  const {rev=0,...remote}=account?.preferences||{};
  const labels={alias:"Tên",theme:"Giao diện",minutes:"Phút/ngày",goal:"Mục tiêu",style:"Cách học",interests:"Sở thích",accent:"Vùng giọng",rate:"Tốc độ"};
  // Mã lưu trữ ("dark", "daily"...) đổi sang nhãn người dùng đã thấy lúc chọn.
  const names={theme:{light:"Sáng",dark:"Tối",system:"Theo hệ thống"},accent:{US:"Mỹ",GB:"Anh"}};
  const lists={goal:"goals",style:"styles",interests:"interests"};
  const readable=(k,value)=>value==null?"mặc định":[].concat(value).map(v=>
    names[k]?.[v]||window.LF?.data?.[lists[k]]?.find(item=>item.id===v)?.label||String(v)).join(", ");
  const draftKey=account && "lf.preferences.2."+scope+"."+account.id;
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const fields=data=>Object.fromEntries(Object.entries(data||{}).filter(([k])=>Object.hasOwn(labels,k)));
  const draft=account&&read(draftKey);
  let version=rev, queue=fields(draft?.patch), baseRev=draft?.rev??rev, active=false;
  let state="", timer=null, retries=0, durable=true;
  const dirty=()=>Object.keys(queue).length>0;
  const saveDraft=()=>{
    try{
      if(dirty())localStorage.setItem(draftKey,JSON.stringify({rev:baseRev,patch:queue}));
      else localStorage.removeItem(draftKey);
      durable=true;
    }catch{durable=false}
  };
  // A successful POST can lose its response. Only retry changes that still differ.
  if(account&&dirty()){
    for(const k in queue)if(same(queue[k],remote[k]))delete queue[k];
    if(!dirty())saveDraft();
    else if(baseRev!==version)state="conflict";
  }
  function hydrate(prefs,drop=[]){
    if(!account)return;
    try{
      const k="linguaflow.member.v1:"+account.id;
      const data=read(k)||{};
      for(const key of drop)if(data.profile)delete data.profile[key];
      if(drop.includes("alias")&&data.profile)data.profile.name=account.name;
      data.profile={name:account.name,level:account.level,goal:"daily",style:"visual",interests:["travel","food"],minutes:20,placementDone:true,...data.profile,...prefs};
      if(prefs.alias)data.profile.name=prefs.alias;
      if(data.progress)data.progress.dailyGoal=data.profile.minutes*2;
      localStorage.setItem(k,JSON.stringify(data));
      if(prefs.accent || prefs.rate || drop.includes("accent") || drop.includes("rate")) {
        const voiceKey="lf.speech.2.server."+account.id;
        const old=read(voiceKey)||{};
        const accent=prefs.accent||"US",rate=prefs.rate||1;
        localStorage.setItem(voiceKey,JSON.stringify({voice:old.accent===accent?old.voice:"",accent,rate}));
      }
      if(prefs.theme||drop.includes("theme"))localStorage.setItem(key(),prefs.theme||"system");
    }catch{}
  }
  if(version||dirty())hydrate({...remote,...queue});
  function showPreferences(){
    if(!document.body)return;
    const marker=document.querySelector("[data-pref-sync]");
    if(marker)marker.textContent=!account?"Cài đặt chỉ lưu trên máy này":state==="saving"?"Đang lưu cài đặt…":
      dirty()?"Cài đặt chưa đồng bộ":version?"Đã lưu cài đặt trên máy chủ":"Cài đặt mặc định";
    let warning=document.getElementById("pref-warning");
    if(!account||!dirty()||!state||state==="saving"){warning?.remove();return}
    if(!warning){
      warning=document.createElement("div");
      warning.id="pref-warning";warning.className="note card card-pad";warning.setAttribute("role","alert");
    }
    const host=marker?.parentElement||document.querySelector("main")||document.body;
    if(marker)marker.after(warning);else host.prepend(warning);
    const line=text=>{const p=document.createElement("p");p.textContent=text;warning.append(p)};
    const button=(key,name,action)=>{
      const b=document.createElement("button");
      b.type="button";b.dataset.prefAction=key;b.className="btn btn-soft btn-sm";
      b.textContent=name;b.onclick=action;warning.append(b,document.createTextNode(" "));
    };
    warning.replaceChildren();
    line((marker?"":"Chưa đồng bộ cài đặt. ")+(durable?"Đã giữ thay đổi trên máy này.":"Hãy giữ trang mở để gửi lại."));
    if(state==="conflict"){
      line("Cài đặt đã thay đổi ở thiết bị khác. Chọn bản muốn giữ.");
      for(const [k,value] of Object.entries(queue)){
        line(labels[k]+" · Máy này "+readable(k,value)+" · Máy chủ "+readable(k,remote[k]));
      }
      button("mine","Giữ bản máy này",()=>{baseRev=version;saveDraft();retry()});
      button("server","Dùng bản máy chủ",()=>{
        hydrate(remote,Object.keys(queue));queue={};saveDraft();location.reload();
      });
    } else if(state==="newer"||state==="auth"){
      line(state==="auth"?"Phiên đăng nhập đã đổi. Mở lại đúng tài khoản để tiếp tục.":"Có phiên bản mới. Tải lại để so sánh trước khi lưu.");
      button("refresh","Tải lại",()=>location.reload());
    } else {
      line(state==="invalid"?"Kiểm tra lại cài đặt trước khi gửi.":"Khi có mạng, hệ thống sẽ thử lại.");
      button("retry","Thử lại",retry);
    }
  }
  function retry(){
    if(!account||active||!dirty()||baseRev!==version||state==="auth"||state==="newer")return;
    retries=0;send();
  }
  async function send(){
    if(!dirty()||active||baseRev!==version||String(id)!==String(account.id))return;
    clearTimeout(timer);
    const patch={...queue};
    active=true;state="saving";showPreferences();
    try{
      const res=await fetch("/api/preferences",{method:"POST",keepalive:true,signal:AbortSignal.timeout(12000),
        headers:{"Content-Type":"application/json"},body:JSON.stringify({owner:account.id,rev:version,patch})});
      if(!res.ok){
        if(res.status>=500)throw Error();
        state=res.status===409?"newer":[401,403].includes(res.status)?"auth":"invalid";
        return;
      }
      const data=await res.json();
      if(!Number.isSafeInteger(data.rev))throw Error();
      // A later edit from this tab must survive an earlier response. Another
      // tab's disk copy must also survive until its own acknowledgement.
      const ownsDraft=!durable||same(read(draftKey)?.patch,queue);
      version=baseRev=data.rev;
      Object.assign(remote,patch);
      for(const k in patch)if(same(patch[k],queue[k]))delete queue[k];
      if(ownsDraft)saveDraft();
      state="";retries=0;
    }catch{
      state="offline";
      if(navigator.onLine && retries<2)timer=setTimeout(send,1500*2**retries++);
    }finally{
      active=false;showPreferences();
      if(!state&&dirty())send();
    }
  }
  function sync(changes){
    if(!account||String(account.id)!==String(id))return;
    for(const [k,value] of Object.entries(fields(changes))){
      if(!same(Object.hasOwn(queue,k)?queue[k]:remote[k],value))queue[k]=value;
    }
    if(!dirty())return;
    saveDraft();
    retry();
    if(state==="conflict")showPreferences();
  }
  document.addEventListener("DOMContentLoaded",()=>{showPreferences();retry()},{once:true});
  window.addEventListener("online",retry);
  const valid=v=>["light","dark","system"].includes(v);
  const preference=()=>{
    try{
      let pref=localStorage.getItem(key());
      if(!valid(pref)){
        const old=profile(id).theme||localStorage.getItem("linguaflow.theme");
        pref=valid(old)?old:"system";
        if(valid(old))localStorage.setItem(key(),pref);
        if(id)localStorage.removeItem("linguaflow.theme");
      }
      return pref;
    }catch{return "system"}
  };
  function apply(uid=id,choice){
    id=uid;
    if(valid(choice))try{localStorage.setItem(key(),choice);sync({theme:choice})}catch{}
    const pref=preference(),dark=pref==="system"?media.matches:pref==="dark";
    root.dataset.surface=dark?"dark":"light";
    root.style.colorScheme=root.dataset.surface;
    // CSS dùng chung đọc body.dark, khu Tự học đọc data-surface: luôn đặt cả hai để không lẫn màu sáng/tối.
    document.body?.classList.toggle("dark",dark);
    window.dispatchEvent(new Event("lf-surface"));
    return pref;
  }
  apply();
  document.addEventListener("DOMContentLoaded",()=>apply());
  media.addEventListener("change",()=>apply());
  window.addEventListener("storage",e=>{if(e.key===key())apply()});
  const personal="student-personal-learning";
  // Shared destinations. Keep native pages and their self-study equivalents in sync.
  // [page, label, icon, fragment, self-study icon, badge, alternate fragment]
  const studyGroups=[
    {label:"Học tập",items:[
      ["student-dashboard","Tổng quan","home","","home"],
      ["student-submission","Bài được giao","clipboard","","check"],
      [personal,"Lộ trình","map","path","map"],
      [personal,"Lịch học","calendar","planner","calendar"],
      ["student-video","Học qua video","play","","play"]
    ]},
    {label:"Kỹ năng",items:[
      ["student-listening","Luyện nghe","headphones","","headphones","","listen"],
      ["student-talk","Luyện nói","mic","","mic","","speak"],
      ["student-pronunciation","Phát âm IPA","volume","","volume","","pron"],
      ["student-reading","Luyện đọc","book","","book","","read"],
      [personal,"Luyện viết","pen","write","pen"]
    ]},
    {label:"Ôn tập",items:[
      ["student-flashcard","Thẻ từ vựng","layers","","layers","","flashcards"],
      ["student-quiz","Trắc nghiệm","checks","","target"],
      [personal,"Luyện đề","graduation","exams","graduation"],
      ["student-grammar","Ngữ pháp","check","","check","","grammar"],
      ["student-dictionary","Từ điển","search","","search","","dictionary"]
    ]},
    {label:"Khám phá",items:[
      [personal,"Hội thoại AI","message","chat","message","AI"],
      [personal,"Phòng tự học","clock","focus","clock","Mới"],
      [personal,"Phần thưởng","gift","rewards","gift"],
      [personal,"Hồ sơ học tập","user","profile","user"]
    ]}
  ];
  const main=studyGroups.flatMap(g=>g.items);
  const url=([slug,,,route])=>slug+".html"+(route?"#/"+route:"");
  const dock=[["dashboard","Tổng quan","home","student-dashboard.html"],
    ["practice","Luyện tập","book","student-dashboard.html#/practice"],
    ["submission","Bài tập","clipboard","student-submission.html"],
    ["video","Video","video","student-video.html"],["profile","Tôi","users",personal+".html#/profile"]];
  const todayXp=uid=>{
    const p=read("linguaflow.member.v1:"+uid)?.progress;
    const today=new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Ho_Chi_Minh"});
    return p?.today===today&&Number.isFinite(p.dailyXp)?Math.max(0,p.dailyXp):0;
  };
  const revealNav=nav=>{
    const current=nav?.querySelector('[aria-current="page"]');
    if(!current)return;
    const box=nav.getBoundingClientRect(),active=current.getBoundingClientRect();
    if(active.bottom>box.bottom-16||active.top<box.top)nav.scrollTop+=active.top-box.top-box.height/2+active.height/2;
  };
  const pages="dashboard personal-learning video dictionary submission talk flashcard listening reading grammar pronunciation quiz".split(" ");
  const routes="dashboard path planner profile rewards listen read write speak pron grammar exams chat flashcards dictionary onboard onboarding placement focus practice".split(" ");
  function safe(target,role){
    if(!target||target.length>1400||/[\x00-\x1f\\]/.test(target))return "";
    const m=/^([\w-]+)\.html(\?[^#]*)?(#\/([\w-]+)(?:\?[^#]*)?)?$/.exec(target);
    if(m?.[1]==="student-grammar"&&["teacher","admin"].includes(role)&&!m[4])return target;
    if(!m||!m[1].startsWith(role+"-")||m[4]&&!routes.includes(m[4]))return "";
    if(role==="student"?!pages.includes(m[1].slice(8)):! /^(teacher-(dashboard|assignment|grading|content-build|vocab-manage)|admin-(dashboard|user-management|config))$/.test(m[1]))return "";
    return target;
  }
  const here=()=>location.pathname.split("/").pop()+location.search+location.hash;
  window.LFSession={apply,sync,showPreferences,preference,profile,goals,main,studyGroups,todayXp,revealNav,dock,url,safe,here,scope,userId:()=>id,
    minutes:uid=>goals.includes(profile(uid).minutes)?profile(uid).minutes:20};
})();
