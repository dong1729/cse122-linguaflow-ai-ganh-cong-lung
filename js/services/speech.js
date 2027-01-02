import {lines,samples} from "../domain/plans.js";
import {sharedBackend, request} from "./shared-backend.js";

const synth=globalThis.speechSynthesis;
let deviceReady=Promise.resolve();
let userKey,serial=0,finish,player,system=false,engine="macOS";
const voices=()=>synth?.getVoices().filter(v=>/^en[-_]/i.test(v.lang))||[];
const rates=[.75,.9,1,1.1,1.25];
export function settings(){
  try {return {voice:"",accent:"US",rate:1,...JSON.parse(localStorage.getItem(userKey))};}
  catch{return {voice:"",accent:"US",rate:1};}
}
export function initVoice(id){
  const next="lf.speech.2."+(sharedBackend?"server.":"demo.")+id;
  if(userKey===next)return;
  stop();
  userKey=next;
  if(sharedBackend)deviceReady=request("voice").then(r=>{system=r.device;engine=r.engine||"macOS";window.dispatchEvent(new Event("lf-voices"));}).catch(()=>{});
}
export function stop(){
  ++serial;
  finish?.(false);
  player?.pause();
  player=null;
  synth?.cancel();
}
export function configure(u,opts=settings()){
  const list=voices().filter(v=>v.localService!==false||v.voiceURI===opts.voice);
  u.lang="en-"+opts.accent;
  u.voice=list.find(v=>v.voiceURI===opts.voice)||list.find(v=>v.lang.replace("_","-")===u.lang)||list[0]||null;
  u.rate=Number(opts.rate)||1;
  return u;
}
function playOne(text,opts,token){
  return new Promise(resolve=>{
    let started=false;
    const timer=setTimeout(()=>{if(token===serial){stop();}},Math.max(15000,text.length*170));
    const done=ok=>{clearTimeout(timer);if(finish===done)finish=null;resolve(ok&&started&&token===serial);};
    finish=done;
    const start=()=>{if(token===serial){started=true;opts.onstart?.();}};
    const index=lines.indexOf(text);
    const useServer=system&&index>=0&&(opts.voice==="mac"||!opts.voice&&!voices().length);
    if(useServer){
      const audio=player=new Audio("/api/voice?line="+index+"&accent="+opts.accent);
      audio.onplaying=start;
      audio.playbackRate=opts.rate;
      audio.onended=()=>done(true);
      audio.onerror=()=>done(false);
      audio.play().catch(()=>done(false));
    }else if(synth&&globalThis.SpeechSynthesisUtterance){
      const u=configure(new SpeechSynthesisUtterance(text),opts);
      if(!u.voice){done(false);return;}
      u.onstart=start;
      u.onend=()=>done(true);
      u.onerror=e=>{
        // Trang tự ngắt câu đọc (đổi màn, bấm phát video) thì không phải lỗi giọng đọc.
        if(["interrupted","canceled"].includes(e.error)&&token===serial)++serial;
        done(false);
      };
      synth.speak(u);
    }else done(false);
  });
}
export async function speakLines(texts,opts={}){
  stop();
  document.querySelectorAll("audio,video").forEach(a=>/** @type {HTMLMediaElement} */(a).pause());
  window.dispatchEvent(new Event("lf-stop-media"));
  const token=serial;
  if(sharedBackend&&!voices().length)await deviceReady;
  if(token!==serial)return null;
  for(const [i,text] of texts.entries()){
    opts.part?.(i);
    if(!await playOne(text,{...settings(),...opts},token))return token===serial?false:null;
    if(token!==serial)return null;
  }
  return token===serial;
}
globalThis.addEventListener?.("pagehide",stop);
globalThis.addEventListener?.("hashchange",stop);

export function voicePanel(host){
  const saved=settings();
  host.innerHTML=`<details class="lf-voice"><summary>Giọng đọc · Anh–${saved.accent==="US"?"Mỹ":"Anh"} · ${saved.rate}×</summary>
    <small>Tự động ưu tiên giọng cài trên máy. Chọn giọng mạng có thể gửi câu đọc đến dịch vụ của trình duyệt. Video luôn giữ âm thanh gốc.</small><label>Mẫu nghe thử<select id="lf-sample"></select></label>
    <div class="lf-columns">${["A","B"].map(name=>`<fieldset><legend>Giọng ${name}</legend>
    <label>Vùng<select class="accent"><option value="US">Mỹ</option><option value="GB">Anh</option></select></label>
    <label>Nguồn<select class="voices"></select></label>
    <button type="button" class="lf-btn" data-play>Nghe ${name}</button>
    <button type="button" class="lf-btn lf-main" data-use>Dùng ${name}</button></fieldset>`).join("")}</div>
    <label>Tốc độ chung<select id="lf-rate">${rates.map(r=>`<option value="${r}">${r}×</option>`).join("")}</select></label>
    <button class="lf-btn" type="button" data-stop>Dừng</button>
    <p role="status">Giọng tổng hợp. Lựa chọn lưu trên trình duyệt này khi bấm Dùng. Bản thu gốc luôn được ưu tiên.</p></details>`;
  const rate=host.querySelector("#lf-rate"),sample=host.querySelector("#lf-sample"),status=host.querySelector("p");
  samples.forEach((s,i)=>sample.add(new Option(s,String(i))));
  rate.value=saved.rate;
  const updates=[];
  host.querySelectorAll("fieldset").forEach((box,i)=>{
    const accent=box.querySelector(".accent"),select=box.querySelector(".voices");
    accent.value=i?(saved.accent==="US"?"GB":"US"):saved.accent;
    function populate(){
      const prev=select.value||(!i?saved.voice:"");
      select.replaceChildren(new Option("Tự động",""));
      if(system)select.add(new Option(engine+" · "+(engine==="macOS"?(accent.value==="US"?"Samantha":"Daniel"):"Anh–"+(accent.value==="US"?"Mỹ":"Anh"))+" (mẫu)","mac"));
      voices().filter(v=>v.lang.replace("_","-")==="en-"+accent.value).forEach(v=>select.add(new Option(v.name+(v.localService?" · máy":" · mạng"),v.voiceURI)));
      if([...select.options].some(o=>o.value===prev)){
        select.value=prev;
        if(status.textContent.startsWith("Thiếu giọng"))status.textContent="Đã tải giọng đã chọn.";
      }
      else if(prev)status.textContent="Thiếu giọng đã chọn. Dùng giọng mặc định của thiết bị.";
    }
    populate();updates.push(populate);accent.onchange=populate;
    const read=()=>({accent:accent.value,voice:select.value,rate:+rate.value});
    let verified="";
    const fingerprint=()=>JSON.stringify([read(),sample.value]);
    box.querySelector("[data-play]").onclick=async()=>{
      const choice=fingerprint();
      verified="";
      status.textContent="Đang thử giọng "+(i?"B":"A")+"…";
      const ok=await speakLines([samples[sample.value]],read());
      if(ok===null)return;
      if(ok&&choice===fingerprint())verified=choice;
      status.textContent=ok?"Đã phát xong. Thử giọng còn lại với cùng câu.":"Đã dừng hoặc chưa phát được giọng này. Thử nguồn khác.";
    };
    box.querySelector("[data-use]").onclick=()=>{
      stop();
      if(verified!==fingerprint()){
        status.textContent="Hãy nghe hết câu mẫu ở tốc độ đã chọn trước khi lưu.";
        return;
      }
      localStorage.setItem(userKey,JSON.stringify(read()));
      window.LFSession?.sync({accent:read().accent,rate:read().rate});
      host.querySelector("summary").textContent="Giọng đọc · Anh–"+(accent.value==="US"?"Mỹ":"Anh")+" · "+rate.value+"×";
      status.textContent="Đã lưu lựa chọn. Giọng máy chủ chỉ dùng cho câu mẫu, nội dung khác dùng giọng trình duyệt.";
    };
  });
  const update=()=>updates.forEach(f=>f());
  synth?.addEventListener?.("voiceschanged",update);
  window.addEventListener("lf-voices",update);
  host.querySelector("[data-stop]").onclick=()=>{stop();status.textContent="Đã dừng."};
  host.querySelector("details").ontoggle=e=>{if(!e.target.open)stop();};
  return ()=>{synth?.removeEventListener?.("voiceschanged",update);window.removeEventListener("lf-voices",update);stop();};
}
