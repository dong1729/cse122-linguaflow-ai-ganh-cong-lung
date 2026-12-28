import {figure} from "../components/wardrobe.js";

async function picture(path) {
  const response=await fetch(path);
  if(!response.ok)throw Error();
  const blob=await response.blob();
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result);
    reader.onerror=reject;
    reader.readAsDataURL(blob);
  });
}

// The sentence lives in this dialog only. Export a standalone file with embedded art.
export async function postcard(host,w,words,milestone=0){
  if(milestone) words=["Đã học",milestone+" ngày","cùng Lumi"];
  const scene=w.equipped.scene;
  const style=getComputedStyle(document.documentElement);
  host.innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 660 420" style="width:100%" font-family="sans-serif">
    <defs><linearGradient id="paper" x2="1" y2="1"><stop stop-color="${style.getPropertyValue("--sky")||"#81d9ef"}"/><stop offset="1" stop-color="${style.getPropertyValue("--horizon")||"#e9d6ff"}"/></linearGradient></defs>
    <rect width="660" height="420" rx="28" fill="url(#paper)"/>
    <image width="660" height="240" preserveAspectRatio="xMaxYMid slice"/>
    <circle cx="144" cy="135" r="119" fill="#fff" opacity=".6"/>
    <clipPath id="lumi-card-crop"><rect x="20" y="10" width="248" height="248"/></clipPath>
    <g clip-path="url(#lumi-card-crop)">${figure(8,w.equipped,248)}</g>
    <rect x="286" y="30" width="352" height="180" rx="19" fill="#142755" opacity=".89"/>
    <g fill="white" font-size="28"><text x="312" y="67" font-size="17" letter-spacing="3">LINGUAFLOW  /  LUMI</text>
    <text x="312" y="112"/><text x="312" y="149"/><text x="312" y="186"/></g>
    <rect x="22" y="262" width="616" height="136" rx="19" fill="#fffcf3"/>
    <g fill="#16274c" font-size="23"><text x="46" y="307"/><text x="46" y="340"/><text x="46" y="373"/></g></svg>
    <p>Chỉ xem riêng. Hãy viết một câu với ba từ đã ôn, không kèm thông tin cá nhân.</p>
    <label>Câu của bạn<input maxlength="78" placeholder="My week with Lumi…"></label>
    <p role="status"></p><button class="lf-btn lf-main" disabled>Lưu SVG về máy</button>`;
  const svg=host.querySelector("svg"),art=svg.querySelector("svg"),images=svg.querySelectorAll("image");
  art.style.overflow="hidden";art.style.maxWidth="none";art.style.height="248px";art.setAttribute("height",248);art.setAttribute("width",248);art.setAttribute("y",10);art.setAttribute("x",20);
  const texts=svg.querySelectorAll("text");
  words.forEach((word,i)=>{
    const t=texts[i+1];
    t.textContent=word;
    if(t.getComputedTextLength()>296)t.setAttribute("font-size",28*296/t.getComputedTextLength());
  });
  const status=host.querySelector('[role="status"]'),btn=host.querySelector("button"),input=host.querySelector("input");
  try{
    images[1].setAttribute("href",await picture(images[1].getAttribute("href")));
    if(["theme_library","theme_sakura","theme_rain","theme_skyport"].includes(scene))
      images[0].setAttribute("href",await picture("../assets/images/home/"+scene+".svg"));
    else images[0].remove();
  }catch{status.textContent="Chưa tải được ảnh. Hãy thử lại khi có kết nối.";return;}
  if(words.length<3)status.innerHTML='<a href="student-flashcard.html">Ôn đủ ba từ khác nhau để lưu bưu thiếp.</a>';
  input.oninput=()=>{
    const chars=Array.from(input.value.trim());
    for(let i=4;i<=6;i++){
      const t=texts[i];t.textContent="";
      while(chars.length){
        t.textContent+=chars.shift();
        if(t.getComputedTextLength()>550&&i<6){
          const last=t.textContent.lastIndexOf(" ");
          if(last>20){chars.unshift(...t.textContent.slice(last+1));t.textContent=t.textContent.slice(0,last);}
          break;
        }
      }
      t.setAttribute("font-size",23);
      if(t.getComputedTextLength()>564)t.setAttribute("font-size",23*564/t.getComputedTextLength());
    }
    btn.disabled=words.length<3||!input.value.trim();
  };
  if(milestone){
    input.value="Lần tới, hãy ôn lại một từ và dùng từ đó trong câu của bạn nhé.";
    input.closest("label").hidden=true;
    host.querySelector("p").textContent="Ảnh chỉ có Lumi, số ngày đã học và gợi ý tiếp theo. Chỉ tải khi bạn chọn.";
  }
  input.oninput();
  btn.onclick=()=>{
    const a=document.createElement("a");
    a.download="Lumi-"+w.today+".svg";
    a.href=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:"image/svg+xml"}));
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  };
}
