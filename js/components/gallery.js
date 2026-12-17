import {figure} from "./wardrobe.js";
const outfits={
  pilot:{body:"jacket_pilot",neck:"scarf_sunrise",scene:"theme_skyport"},
  library:{body:"coat_library",pin:"pin_book",scene:"theme_library"},
  orbit:{body:"suit_orbit",scene:"theme_rain"}
};
const select=document.querySelector("#outfit");
// These previews never grant a purchase or read the viewer's wallet.
for(const [slot,label,items] of [
  ["neck","Khăn",{scarf_sunrise:"Khăn Bình Minh"}],
  ["pin","Ghim",{pin_book:"Huy hiệu Sách Mở"}],
  ["body","Trang phục",{jacket_pilot:"Áo khoác Phi Công",coat_library:"Áo len Thủ Thư",suit_orbit:"Bộ đồ Phi Hành Gia"}],
  ["frame","Viền",{frame:"Viền nắng",orbit:"Quỹ đạo"}],
  ["scene","Nền",{coast:"Biển ban mai",aurora:"Cực quang",garden:"Khu vườn",peach:"Hoàng hôn",theme_library:"Thư Viện Nửa Đêm",theme_sakura:"Sân Trường Hoa Nở",theme_rain:"Góc Học Ngày Mưa",theme_skyport:"Trạm Mây"}]
]){
  const group=document.createElement("optgroup");
  group.label=label;
  for(const [id,title] of Object.entries(items)){
    const key=slot+":"+id;
    outfits[key]={[slot]:id};
    group.append(new Option(title,key));
  }
  select.append(group);
}
function draw(){
  const e=outfits[select.value]||{};
  document.querySelector("#poses").innerHTML=Array.from({length:13},(_,i)=>
    `<section class="lf-panel"><h2>Tư thế ${i+1}</h2>${[56,112,240].map(size=>`<div class="lf-scene" data-scene="${e.scene||""}" data-frame="${e.frame||""}"><div class="lf-orb">${figure(i,e,size)}</div><small>${size} px</small></div>`).join("")}</section>`).join("");
}
select.onchange=draw;
document.querySelector("#motion").onchange=e=>document.body.classList.toggle("moving",e.target.checked);
document.querySelector("#night").onchange=e=>document.body.classList.toggle("dark",e.target.checked);
draw();
