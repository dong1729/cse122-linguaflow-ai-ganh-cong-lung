import {request,sharedBackend} from "../services/shared-backend.js";
import {pageGroup} from "../domain/trial.js";
import {esc,toast} from "../ui.js";

import {guides} from "../domain/tour-content.js";
const slug=link=>link.pathname.split("/").pop().replace(/^student-|\.[^.]+$/g,"");
export async function learnerGate(page){
  const {features}=await request("me/capabilities");
  const key=page.replace(/^student-/,"");
  const rule=features[pageGroup[key]];
  if(rule&&["off","maintenance"].includes(rule.mode)){
    document.querySelector("#app").innerHTML=`<main class="card"><h1>Tính năng tạm đóng</h1><p>${esc(rule.message||"Hãy chọn nội dung khác trong lúc chờ.")}</p><a href="student-personal-learning.html#/profile">Hồ sơ</a></main>`;
    return false;
  }
  return features;
}
export async function guide(page,features,user,member){
  const path=page.replace(/^student-/,"");
  for(const a of document.querySelectorAll('a[href*="student-"]')){
    const section=a.hash.startsWith("#/")?a.hash.slice(2):slug(a);
    if(["off","maintenance"].includes(features[pageGroup[section]]?.mode))a.hidden=true;
  }
  const localKey="lf.tours."+window.LF_MEMBER_USER_ID;
  const local=d=>{
    const pages=JSON.parse(localStorage.getItem(localKey)||"[]").filter(s=>s.page!==d?.page);
    if(d){pages.push({...d,version:1});localStorage.setItem(localKey,JSON.stringify(pages))}
    return {first:false,pages};
  };
  const tours=data=>sharedBackend?request("me/tours",data):local(data);
  let state=await tours(),step=0,dialog;
  if(member&&!member.main.isConnected)return;
  const edition=state.editions?.[path];
  const save=async (page,phase,idx=0,extra={})=>state=await tours({page,state:phase,step:idx,version:page===path&&edition?edition.version:1,...extra});
  // Mất kết nối vẫn phải đóng được hộp hướng dẫn. Chưa lưu thì lần mở trang sau sẽ hỏi lại.
  const keep=async(...args)=>{
    try{await save(...args);return true}
    catch{(member?window.LF.ui.toast:toast)("Chưa lưu được lựa chọn hướng dẫn. Trang sẽ hỏi lại lần sau.");return false}
  };
  const button=document.createElement("button");
  button.className="btn sm";button.textContent="?";button.title="Hướng dẫn cùng Lumi";
  button.setAttribute("aria-label",button.title);
  if(member){
    button.className="lf-help";
    (member.main.querySelector(".practice-top-right")||document.querySelector(".topbar .top-actions")||member.main).prepend(button);
  }else document.querySelector(".topbar-actions")?.prepend(button);
  const originals=member?.steps||guides[path]||[["#content h1","Khám phá bài học","Đọc mục tiêu trước khi bắt đầu."],["#content .card","Tự làm thử","Thử một thao tác, rồi kiểm tra phản hồi."]];
  const target=edition?.steps.map(s=>[originals[s.target]?.[0],s.title,s.body])||originals;
  const findSteps=()=>target.map(([q,...rest],i)=>{
    const el=document.querySelector(q);
    if(el)el.dataset.tourId=path+"-"+(edition?.steps[i].target??i);
    return [el,...rest];
  }).filter(([e])=>e?.getClientRects().length);
  let steps;
  const focus=document.activeElement;
  function close(){
    dialog?.close();dialog?.remove();document.querySelector(".lf-highlight")?.classList.remove("lf-highlight");
    if(focus===document.body)button.focus({preventScroll:true});else focus?.focus({preventScroll:true});
  }
  function pop(content){
    close();dialog=document.createElement("dialog");dialog.className="lf-guide";
    dialog.setAttribute("aria-label","Hướng dẫn cùng Lumi");dialog.innerHTML=content;document.body.append(dialog);
    dialog.oncancel=e=>{e.preventDefault();keep(path,"skipped",step);close()};
    dialog.showModal();
  }
  async function run(i){
    steps=findSteps();
    if(document.querySelector("dialog[open]:not(.lf-guide),[data-recording=true],.exam-running,.exam-stage,.is-recording")){
      if(member)window.LF.ui.toast("Hãy kết thúc lượt đang làm trước khi xem hướng dẫn.");
      return;
    }
    if(!steps.length){
      const el=member?.main.querySelector(".lumi-banner,.lf-panel,.card")||document.querySelector("#content h1");
      if(!el)return;
      steps=[[el,"Khám phá cùng Lumi","Hãy mở bài và đọc yêu cầu trước khi làm thử."]];
    }
    step=Math.max(0,Math.min(i,steps.length-1));
    const [el,title,desc]=steps[step];
    const last=step===steps.length-1;
    pop(`<b>Lumi · ${step+1}/${steps.length}</b><h2>${esc(title)}</h2><p>${esc(desc)}</p>
      <div class="row"><button class="btn" id="prev" ${!step?"disabled":""}>Quay lại</button>
      <button class="btn primary" id="next">${last?"Tự làm thử":"Tiếp theo"}</button></div>
      <button class="btn sm" id="skip">Bỏ qua trang này</button> <button class="btn sm" id="off">Tắt tất cả</button>`);
    el.classList.add("lf-highlight");el.scrollIntoView({block:"center"});
    function place(){dialog.style.margin=el.getBoundingClientRect().top>innerHeight/2?"10px auto auto":"auto auto 10px"}
    const current=dialog;
    place();window.addEventListener("resize",place);dialog.onclose=()=>{
      window.removeEventListener("resize",place);current.remove();
      if(current===dialog)el.classList.remove("lf-highlight");
    };
    const finish=async phase=>{await keep(path,phase,step);close();el.focus?.({preventScroll:true})};
    dialog.querySelector("#next").onclick=()=>last?finish("done"):run(step+1);
    dialog.querySelector("#prev").onclick=()=>run(step-1);
    dialog.querySelector("#skip").onclick=()=>finish("skipped");
    dialog.querySelector("#off").onclick=async()=>{await keep("all","off");close()};
    await keep(path,"active",step);
  }
  button.onclick=()=>run(0);
  if(member&&new URLSearchParams(location.hash.split("?")[1]).has("guide")){
    history.replaceState(null,"",location.pathname+location.search+location.hash.split("?")[0]);
    await run(0);return;
  }
  const pref=state.pages.find(x=>x.page==="all"),seen=state.pages.find(x=>x.page===path);
  function showImports(){
    if(!state.carried?.last||path!=="dashboard"||document.querySelector("#trial-imports"))return;
    const box=document.createElement("section");box.className="card mb";
    box.id="trial-imports";
    box.innerHTML=`<strong>Tiếp tục sau buổi học thử</strong><div class="row">
      ${state.carried.words.length?'<a class="btn sm" href="student-dictionary.html#saved-words">Xem sổ từ</a>':""}
      ${state.carried.writing&&features.writing?.allowed?'<a class="btn sm" href="student-personal-learning.html#/write?prompt=meetup">Viết tiếp tin nhắn</a>':""}
      ${state.carried.lessons?.length?'<a class="btn sm" href="grammar-lab.html">Học tiếp ngữ pháp</a>':""}
      <a href="trial.html?skill=${esc(state.carried.last)}">Mở lại nhóm học thử →</a></div>`;
    document.querySelector("#content").prepend(box);
  }
  showImports();
  if(!state.first)return;
  if(!pref){
    pop(`<b>Lumi · ${esc(user.level)}</b><h2>Chào ${esc(user.name)}!</h2><p>Đã kích hoạt tài khoản. Bạn có thể bật lại hướng dẫn bằng dấu hỏi trên thanh công cụ.</p>
      ${state.canImport?'<label><input type="checkbox" id="carry"> Chuyển từ đã lưu, ngữ pháp, sổ lỗi, bản nháp viết và tùy chọn từ buổi học thử. Chỉ chuyển một lần, giữ nguyên dữ liệu đã có. Không chuyển xu hay đồ thử.</label>':""}
      <div class="row"><button id="tour" class="btn primary">Khám phá cùng Lumi</button><button id="free" class="btn">Tự khám phá</button></div>`);
    dialog.oncancel=e=>{e.preventDefault();dialog.querySelector("#free").click()};
    for(const key of ["tour","free"])dialog.querySelector("#"+key).onclick=async()=>{
      if(!state.canImport||await keep("all","active",0,{import:dialog.querySelector("#carry").checked?"yes":"no"}))
        await keep("all",key==="free"?"off":"active");
      close();showImports();if(key==="tour")run(0);
    };
  }else if(pref.state!=="off"&&edition?.trigger!=="manual"&&(!seen||seen.state==="active")){
    run(seen?.version===(edition?.version||1)?seen.step:0);
  }
}
