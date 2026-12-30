import {createSentenceRecorder} from "../domain/sentence-recorder.js";
import {sharedBackend,providerName} from "../services/shared-backend.js";
import {stop} from "../services/speech.js";
import {icon,esc} from "../ui.js";

// Derive both the amplitude envelope and little-endian mono PCM from one clip.
export async function decode(blob) {
  const context=new OfflineAudioContext(1,1,16000);
  const buffer=await context.decodeAudioData(await blob.arrayBuffer());
  const samples=buffer.getChannelData(0).subarray(0,480000);
  const pcm=new DataView(new ArrayBuffer(samples.length*2));
  const peaks=new Array(84).fill(0);
  for(let i=0;i<samples.length;i++){
    const v=Math.max(-1,Math.min(1,samples[i]));
    const bin=Math.floor(i*peaks.length/samples.length);
    peaks[bin]=Math.max(peaks[bin],Math.abs(v));
    pcm.setInt16(i*2,Math.round(v*32767),true);
  }
  return {peaks,pcm:pcm.buffer};
}

export function recordPanel(host,{member,compare,clear,stopSample=stop}) {
  const mode=document.querySelector('meta[name="lf-voice"]')?.content;
  const cloud=mode==="cloud";
  const remote=member&&sharedBackend&&(cloud||mode==="local");
  const source=cloud?providerName:"Whisper trên máy chủ LinguaFlow";
  host.innerHTML=`<div class="ipa-line">
    <button data-mic type="button" class="ipa-primary">${icon("mic")} Thu âm</button>
    <span data-time role="status">Tối đa 30 giây</span>
    <button type="button" data-remove hidden>Xóa bản thu</button>
    </div>
    <div class="ipa-preview" hidden>
      <div class="ipa-signal" aria-hidden="true"></div>
      <audio controls aria-label="Bản thu vừa đọc"></audio>
      ${remote?`<small>Bấm nút bên dưới để gửi riêng bản thu này tới ${esc(source)} để chuyển thành chữ. Không đọc thông tin riêng tư. Bạn cũng có thể tự gõ.</small>
      <button type="button" data-recognize disabled>Đồng ý gửi và đối chiếu</button>`:""}
    </div>
    <p data-audio-info role="status">Bản thu tạm trên thiết bị. Đổi câu sẽ xóa bản thu.</p>
    <details><summary>Đối chiếu bằng lời bạn gõ lại</summary>
      <form><label>Nghe bản thu rồi gõ những gì bạn nghe thấy
        <input type="text" lang="en" required maxlength="400" spellcheck="false" autocomplete="off"></label>
        <button type="submit">So với câu mẫu</button></form>
    </details>`;
  const q=s=>host.querySelector(s),audio=q("audio"),mic=q("[data-mic]"),info=q("[data-audio-info]");
  const recognize=q("[data-recognize]"),signal=q(".ipa-signal");
  let url,pcm,job,closed=false;
  const cancel=()=>{job?.abort();job=null;pcm=null;clear()};
  const busy=s=>["recording","requesting","stopping"].includes(s);
  const recorder=createSentenceRecorder({onChange:draw});
  function draw(s){
    if(closed)return;
    const capturing=busy(s.state);
    mic.disabled=s.state==="stopping";
    mic.classList.toggle("is-live",capturing);
    mic.innerHTML=icon("mic")+" "+(s.state==="requesting"?"Hủy":capturing?"Dừng thu":s.url?"Thu lại":"Thu âm");
    q("[data-time]").textContent=(s.state==="requesting"?"Đang xin quyền micro…":s.state==="idle"?"Tối đa 30 giây":(s.elapsedMs/1000).toFixed(1)+" / 30 giây");
    host.closest(".ipa-lab")?.querySelectorAll("[data-hear],[data-test],[data-self],[data-accept]").forEach(el=>el.disabled=capturing);
    q("[data-remove]").hidden=q(".ipa-preview").hidden=capturing||!s.url;
    if(s.error)info.textContent=s.error.message||"Hãy cho phép micro hoặc thử đối chiếu bằng chữ.";
    if(capturing||s.url===url)return;
    url=s.url;cancel();audio.pause();audio.removeAttribute("src");signal.replaceChildren();
    if(recognize)recognize.disabled=true;
    if(!url){audio.load();return}
    audio.src=url;
    info.textContent="Hãy nghe lại và so sánh với mẫu.";
    decode(s.blob).then(result=>{
      if(closed||url!==s.url||busy(recorder.getState().state))return;
      pcm=result.pcm;
      const top=Math.max(.01,...result.peaks);
      for(const peak of result.peaks){
        const bar=document.createElement("i");
        bar.style.height=Math.max(3,peak/top*100)+"%";
        signal.append(bar);
      }
      if(recognize)recognize.disabled=false;
    }).catch(()=>{if(!closed&&url===s.url)info.textContent="Thiết bị chưa đọc được dạng sóng. Bạn có thể so sánh bằng chữ."});
  }
  audio.onplay=stopSample;
  audio.ontimeupdate=()=>{
    const duration=Number.isFinite(audio.duration)?audio.duration:recorder.getState().elapsedMs/1000;
    [...signal.children].forEach((bar,i)=>bar.classList.toggle("heard",i<84*audio.currentTime/duration));
  };
  mic.onclick=()=>{
    stopSample();audio.pause();
    if(busy(recorder.getState().state))return void recorder.stop();
    cancel();url=undefined;q("input").value="";info.textContent="Chỉ thu khi bạn cho phép micro.";
    void recorder.start();
  };
  q("[data-remove]").onclick=()=>{
    audio.pause();cancel();recorder.reset();info.textContent="Đã xóa bản thu.";q("input").value="";
  };
  q("form").onsubmit=e=>{
    e.preventDefault();
    const text=q("input").value.trim();
    if(!/[a-z]/i.test(text)){info.textContent="Hãy gõ lại lời tiếng Anh của bạn.";return}
    compare(text,"Bạn tự gõ");
  };
  if(recognize)recognize.onclick=async()=>{
    if(!pcm||job)return;
    recognize.disabled=true;
    const request=job=new AbortController();
    info.textContent="Đang nhận dạng giọng đọc…";
    try{
      const response=await fetch(new URL("../../api/pronunciation/recognize",import.meta.url),{
        method:"POST",signal:request.signal,headers:{"Content-Type":"application/octet-stream","X-LF-Consent":cloud?"cloud-once":"once",...(cloud?{"X-LF-Provider":source}:{})},body:pcm
      });
      const data=await response.json();
      if(job!==request)return;
      if(!response.ok)throw Error(data.error);
      info.textContent=(data.tip?data.tip+" ":"")+"Nhận dạng có thể sai. Hãy nghe lại trước khi tự đánh giá.";
      q("input").value=data.text;
      compare(data.text,"Lời nhận dạng");
    }catch(e){if(job===request){info.textContent="Chưa nhận dạng được. Hãy nghe lại và tự gõ câu vừa đọc.";q("details").open=true}}
    finally{if(job===request){recognize.disabled=false;job=null}}
  };
  return ()=>{closed=true;cancel();audio.pause();recorder.dispose();stop()};
}
