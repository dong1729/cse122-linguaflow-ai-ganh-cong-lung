import {postcard} from "./postcard.js";
import {figure,decorate} from "../components/wardrobe.js";
import {wallet,readyCoins,transact,readWallet} from "../services/wallet.js";
import {request} from "../services/shared-backend.js";
import {esc} from "../ui.js";
const tabs={earn:"Kiếm xu",shop:"Cửa hàng",closet:"Tủ đồ",history:"Lịch sử"};
const slots={neck:"Khăn",body:"Áo",pin:"Ghim",scene:"Bối cảnh",frame:"Khung"};
const button=(act,text,main=false,key="")=>`<button type="button" class="lf-btn${main?" lf-main":""}" data-do="${act}" data-key="${esc(key)}">${text}</button>`;
const item=id=>wallet.goods.find(g=>g.id===id);
const wearing=g=>wallet.equipped[g.slot]===g.id;
function preview(g){
  const next={...wallet.equipped,[g.slot]:g.id};
  if(g.id==="suit_orbit")delete next.neck;
  if(g.id==="scarf_sunrise"&&next.body==="suit_orbit")delete next.body;
  return next;
}
function swap(g){
  const after=preview(g);
  const lost=Object.entries(wallet.equipped).filter(([slot,key])=>key&&key!==after[slot]).map(([,key])=>item(key)?.title);
  return lost.length?"Sẽ tháo "+lost.join(", ")+".":"";
}
export function stage(e,pose=8,size=220){
  return `<div class="lf-scene" data-backdrop="${decorate(e).scene||""}" data-rim="${decorate(e).frame||""}" data-scene="${e.scene||""}" data-frame="${e.frame||""}"><div class="lf-orb">${figure(pose,e,size)}</div></div>`;
}
function menu(w,tab){
  return `<header class="lf-total"><div><small>VÍ LINGUAFLOW · HẠNG ${1+Math.floor(w.earned/100)}</small><h2>${w.balance} xu</h2></div>
    <div><strong>${w.earned} xu đã kiếm</strong><progress value="${w.earned%100}" max="100" aria-label="Tiến độ hạng"></progress><small>Còn ${100-w.earned%100} xu để lên hạng</small></div>
    <a href="student-listening.html?lesson=plans">← Quay lại bài</a></header>
    <nav class="lf-tabs" aria-label="Phần thưởng">${Object.entries(tabs).map(([t,title])=>`<button data-do="tab" data-key="${t}" aria-pressed="${tab===t}">${title}${t==="earn"&&readyCoins(w)?" · "+readyCoins(w):""}</button>`).join("")}</nav>`;
}
function earn(w){
  return `<div class="lf-columns"><section class="lf-panel">${stage(w.equipped)}
    <h2>${readyCoins(w)} xu có thể nhận</h2>
    ${readyCoins(w)?button("all","Nhận hết",true):button("tab","Thử đồ cho Lumi",true,"shop")}
    <p>Hoàn thành hoạt động rồi nhận xu trong ngày. Nhiệm vụ tuần làm mới vào thứ Hai, theo giờ Việt Nam.</p>
    <div class="lf-week">${w.activity.map((v,i)=>`<span class="${v?"done":""}">${i===6?"CN":"T"+(i+2)} ${v?"✓":""}</span>`).join("")}</div>
    <h3>Huy hiệu hành trình</h3>${w.badges.map(b=>`<div class="lf-mission"><div><b>${b.title}</b><small>${b.hint}</small></div><b>${b.date?"✓ "+b.date:b.percent+"%"}</b></div>`).join("")}
    ${button("post","Tạo bưu thiếp riêng")}</section>
    <section class="lf-panel"><h2>Nhiệm vụ</h2>${w.missions.map(m=>`<div class="lf-mission"><div><b>${m.title}</b><small>${m.value}/${m.goal} · +${m.coins} xu</small></div>
      ${m.claimed?"✓ Đã nhận":m.value>=m.goal?button("claim","Nhận",true,m.key):`<a class="lf-btn" href="${m.url}">Luyện →</a>`}</div>`).join("")}</section></div>`;
}
function history(list,next){
  return `<section class="lf-panel"><h2>Biến động xu</h2>${list.map(e=>`<div class="lf-mission"><div><strong>${esc(e.label)}</strong>
    <small>${new Date(e.stamp).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"})}</small></div>
    <div><strong>${e.amount>0?"+":""}${e.amount} xu</strong><small>Số dư ${e.balanceAfter}</small></div></div>`).join("")||"<p>Chưa có giao dịch. Bắt đầu với một bài nghe ngắn.</p>"}
    ${next?button("more","Xem thêm"):""}</section>`;
}
function suggest(g,w){
  const missing=g.price-w.balance;
  const open=w.missions.filter(m=>!m.claimed&&(m.key!=="week"||m.value===m.goal||m.value===4&&!w.activity[(new Date(w.today).getUTCDay()+6)%7]));
  open.sort((a,b)=>Number(b.value===b.goal)-Number(a.value===a.goal));
  let left=missing;
  const links=[];
  for(const m of open){
    if(left<=0)break;
    links.push(m.value===m.goal?button("tab","Nhận "+m.coins+" xu · "+m.title,false,"earn"):`<a href="${m.url}">${m.title} · +${m.coins} xu</a>`);
    left-=m.coins;
  }
  return `<div class="lf-suggest"><b>Thiếu ${missing} xu</b>${links.join("")}${left>0?`<small>Còn ${left} xu cho ngày khác. Làm mới lúc 0 giờ.</small>`:""}</div>`;
}
function mySets(w){
  return `<section class="lf-panel lf-sets"><h2>Bộ phối của tôi · ${w.outfits.length}/3</h2>
    <div class="lf-actions">${Object.values(w.equipped).some(Boolean)?(w.outfits.length<3?button("saveOutfit","Lưu bộ phối",true):"")+button("clear","Tháo tất cả"):"Hãy mặc một món để lưu bộ phối."}
    ${button("post","Bưu thiếp của Lumi")}</div>
    ${w.outfits.map(s=>`<div class="lf-mission">${stage(s.items,8,94)}<strong>${esc(s.name)}</strong>
    <div class="lf-actions">${button("applyOutfit","Mặc cả bộ",true,s.id)}${button("renameOutfit","Đổi tên",false,s.id)}${button("deleteOutfit","Xóa bộ",false,s.id)}</div></div>`).join("")}</section>`;
}
function shop(w,g,tab,pose,before,filter){
  const owned=w.owned.includes(g.id),on=wearing(g),canBuy=w.balance>=g.price;
  const list=w.goods.filter(a=>(!filter||a.slot===filter)&&(tab==="shop"?!a.retired:w.owned.includes(a.id)));
  const outfit=before?w.equipped:preview(g);
  return `<div class="lf-market"><section class="lf-panel lf-fitting">
    <div class="lf-preview"><span>${on?"Đang mặc":before?"Hiện tại":"Đang thử"}</span>${stage(outfit,pose)}</div>
    <div class="lf-actions">${button("compare",before?"Xem thử":"Trước / sau")}${button("pose","Đổi tư thế")}${button("zoom","Phóng to")}</div>
    <h2>${g.title}</h2><p>${g.desc} ${swap(g)}</p>
    ${owned?button(on?"unequip":"equip",on?"Tháo "+slots[g.slot].toLowerCase():"Mặc ngay",true,g.id):canBuy?button("buy","Đổi · "+g.price+" xu",true,g.id):suggest(g,w)}
    ${!owned?button("favorite",w.favorite===g.id?"♥ Đã đặt mục tiêu · Bỏ":"♡ Đặt làm mục tiêu",false,w.favorite===g.id?"":g.id):""}
    ${w.equipped.scene?button("unequip","Dùng giao diện gốc",false,w.equipped.scene):""}
    </section><section><div class="lf-filters">${["",...Object.keys(slots)].map(k=>`<button data-do="filter" data-key="${k}" aria-pressed="${filter===k}">${slots[k]||"Tất cả"}</button>`).join("")}</div>
    <div class="lf-goods">${list.map(a=>`<button class="lf-product" data-do="pick" data-key="${a.id}" aria-pressed="${a.id===g.id}">
      ${stage({[a.slot]:a.id},a.slot==="body"?8:2,112)}
      <strong>${a.title}</strong><small>${wearing(a)?"✓ Đang dùng":w.owned.includes(a.id)?"Đã sở hữu":"✦ "+a.price+" xu"}</small></button>`).join("")||`<p>Chưa có món nào ở đây. ${button("tab","Xem cửa hàng",false,"shop")}</p>`}</div></section></div>`;
}
export function mount(host){
  const params=new URLSearchParams(location.hash.split("?")[1]);
  let tab=Object.hasOwn(tabs,params.get("tab"))?params.get("tab"):"earn";
  let selected=params.get("item")||"scarf_sunrise",pose=8,before=false,filter="",busy=false,extra=[],cursor=wallet.next;
  function update(msg="",focus){
    const w=wallet;
    if(tab==="shop"&&item(selected)?.retired)selected="scarf_sunrise";
    if(tab==="closet"&&!w.owned.includes(selected)&&w.owned.length)selected=w.owned[0];
    const g=item(selected)||item("scarf_sunrise");
    host.innerHTML=menu(w,tab)+`<div role="status" class="lf-notice">${esc(msg)}</div>`+
      (tab==="earn"?earn(w):tab==="history"?history([...w.history,...extra],cursor):
      tab==="closet"&&!w.owned.length?`<section class="lf-panel">${stage({})}<h2>Tủ đồ còn trống</h2>${button("tab","Xem cửa hàng",true,"shop")}</section>`:shop(w,g,tab,pose,before,filter));
    if(tab==="closet"&&w.owned.length)host.insertAdjacentHTML("beforeend",mySets(w));
    if(focus)host.querySelector(focus)?.focus({preventScroll:true});

  }
  function dialog(html,confirm,label="Đổi và mặc"){
    const d=document.createElement("dialog");
    d.className="lf-dialog";
    d.setAttribute("aria-label",label);
    d.innerHTML=html+`<div class="lf-actions"><button class="lf-btn" data-cancel>${confirm?"Hủy":"Đóng"}</button>${confirm?'<button class="lf-btn lf-main" data-ok>'+label+'</button>':""}</div>`;
    host.append(d);
    d.onclose=()=>d.remove();
    d.querySelector("[data-cancel]").onclick=()=>d.close();
    if(confirm)d.querySelector("[data-ok]").onclick=()=>{if(d.querySelector("input")&&!d.querySelector("input").reportValidity())return;d.close();confirm(d);};
    d.showModal();
    d.querySelector("input")?.focus();
    return d;
  }
  async function send(action,key,extraData){
    if(busy)return;
    busy=true;
    host.querySelectorAll("button").forEach(el=>el.disabled=true);
    try{
      const result=await transact(action,key,extraData);
      extra=[];cursor=wallet.next;before=false;
      LF.shell.refresh();
      update(action==="favorite"?(key?"Đã ghim mục tiêu ở Tổng quan.":"Đã bỏ mục tiêu."):action==="buy"?`Đã đổi ${item(key).title} · còn ${wallet.balance} xu`:result.delta?`Đã nhận ${result.delta} xu`:"Đã cập nhật tủ đồ.");
    }catch(e){update(e.message);}
    finally{busy=false;}
  }
  host.onclick=async event=>{
    const b=event.target.closest("[data-do]");
    if(!b||busy)return;
    const {do:action,key}=b.dataset;
    const g=item(selected)||item("scarf_sunrise");
    if(action==="post"){
      const d=dialog(`<h2>Bưu thiếp của Lumi</h2><div data-post></div>`,null,"Bưu thiếp");
      return postcard(d.querySelector("[data-post]"),wallet,window.LF.postWords||[]);
    }
    if(action==="saveOutfit"||action==="renameOutfit"){
      const name=wallet.outfits.find(s=>s.id===key)?.name||"";
      return dialog(`<label>Tên bộ phối<input maxlength="32" required value="${esc(name)}"></label>`,d=>send(action,key,{name:d.querySelector("input").value}),"Lưu tên");
    }
    if(action==="deleteOutfit")return dialog("<h2>Xóa bộ phối?</h2><p>Các món vẫn ở trong tủ của bạn.</p>",()=>send(action,key),"Xóa bộ");
    if(action==="buy")return dialog(`<h2>Đổi ${g.title}?</h2>${stage(preview(g),pose,150)}<p>Giá ${g.price} xu · Số dư ${wallet.balance} → ${wallet.balance-g.price} xu</p><p>${swap(g)} Món mới sẽ được mặc ngay.</p>`,()=>send("buy",g.id,{expectedPrice:g.price}));
    if(action==="zoom")return dialog(stage(before?wallet.equipped:preview(g),pose,440));
    if(action==="tab"){
      if(["shop","closet"].includes(key)){
        busy=true;
        try{await readWallet();}catch(e){update(e.message);return}finally{busy=false}
      }
      tab=key;filter="";before=false;
    }
    else if(action==="filter"){filter=key;}
    else if(action==="pose")pose=(pose+1)%13;
    else if(action==="pick"){selected=key;before=false;}
    else if(action==="compare")before=!before;
    else if(action==="more"){
      b.disabled=true;
      try{const page=await request("rewards?before="+cursor);if(page.student!==wallet.student)throw Error("Phiên đã thay đổi.");extra.push(...page.history);cursor=page.next;}
      catch(e){update(e.message);return;}
    }else return send(action,key);
    update("",`[data-do="${action}"][data-key="${key||""}"]`);
    if(action==="pick"&&matchMedia("(max-width:850px)").matches)host.querySelector(".lf-fitting")?.scrollIntoView({block:"center"});
  };
  host.addEventListener("error",e=>{
    if(e.target.tagName.toLowerCase()==="image"){
      host.querySelectorAll('[data-do="buy"]').forEach(b=>b.disabled=true);
      host.querySelector(".lf-notice").textContent="Không tải được ảnh Lumi. Tải lại để kiểm tra trước khi đổi.";
    }
  },true);
  window.onExternalStudio=()=>{if(host.isConnected){LF.shell.refresh();extra=[];cursor=wallet.next;update("Ví đã cập nhật ở tab khác. Hãy xem lại trước khi đổi.");}};
  update();
}
window.addEventListener("lf-external-wallet",()=>window.onExternalStudio?.());
