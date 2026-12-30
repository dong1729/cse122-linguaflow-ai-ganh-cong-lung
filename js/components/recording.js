import {providerName} from "../services/shared-backend.js";
import {esc} from "../ui.js";

const valid = meta => /^[a-f0-9]{40}$/.test(meta?.fileId || "");
const urlFor = meta => "/api/recordings/" + meta.fileId;
const date = value => new Date(value).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"});
function player(meta) {
  if (!valid(meta)) return `<p class="small muted">${meta?.name ? esc(meta.name)+" · Chỉ có tên tệp." : "Chưa có bản thu."}</p>`;
  if (meta.expiresAt && Date.parse(meta.expiresAt) <= Date.now()) return '<p class="note">Đã hết hạn lưu tạm. Thêm bản thu mới để nộp cùng kịch bản.</p>';
  return `<p class="small">${esc(meta.name)} · ${meta.expiresAt ? "Bản nháp riêng tư đến " + date(meta.expiresAt) : "Âm thanh đã nộp"}</p>
    <audio controls preload="metadata" aria-label="Nghe bài nói" src="${urlFor(meta)}"></audio>`;
}
export function recordingBox(meta,locked) {
  return `<section class="record-box lf-recording">
    <h3>Bản thu bài nói</h3><div data-saved-recording>${player(meta)}</div>
    ${locked ? "" : `<p class="small muted">Nghe thử trên máy trước khi đính kèm. Khi đính kèm, máy chủ giữ tệp riêng 7 ngày. Chỉ sau khi nộp, giảng viên phụ trách mới nghe được.</p>
      <div class="row"><button class="btn" type="button" id="record">● Thu bằng micro</button>
        <button class="btn" type="button" id="record-stop" hidden>Dừng và nghe</button></div>
      <label>Hoặc chọn tệp · 0,5 giây đến 5 phút, tối đa 10 MB
        <input id="audio-file" type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg,.webm"></label>
      <div data-clip hidden><strong>Nghe thử trên máy</strong><audio aria-label="Nghe thử trước khi gửi" controls></audio>
        ${globalThis.document?.querySelector?.('meta[name="lf-voice"]')?.content==="cloud"?
          `<div class="stack"><p class="small">Tùy chọn · Chỉ gửi tối đa 30 giây đầu tới ${esc(providerName)} để nhận dạng tiếng Anh. Tránh ghi thông tin riêng tư.</p>
          <button type="button" class="btn sm" data-hear-clip>Đồng ý gửi và xem lời nhận dạng</button>
          <p role="status" data-clip-text></p></div>`:""}
        <div class="row"><button type="button" class="btn primary" data-attach>Đính kèm vào nháp</button>
        <button type="button" class="btn" data-discard>Bỏ lần thu này</button></div></div>
      <button type="button" class="btn" data-remove-clip ${meta ? "" : "hidden"}>Gỡ khỏi nháp</button>`}
    <p data-rec-status role="status" class="small"></p></section>`;
}
export function mountRecording(form,id,initial,onChange) {
  const box=form.querySelector(".lf-recording"), get=s=>box.querySelector(s);
  const mic=get("#record"),stop=get("#record-stop"), input=get("#audio-file"), status=get("[data-rec-status]");
  const clip=get("[data-clip]"), preview=clip?.querySelector("audio"), attach=get("[data-attach]"),discard=get("[data-discard]"),remove=get("[data-remove-clip]");
  let recorder,stream,xhr,clock,blob,localURL,closed=false,working=false,meta=initial;
  const hear=get("[data-hear-clip]"),output=get("[data-clip-text]");
  let pendingSpeech;
  if(hear)hear.onclick=async()=>{
    if(!blob||closed||working||pendingSpeech)return;
    const job=pendingSpeech=new AbortController();
    hear.disabled=true;
    output.textContent="Đang nhận dạng…";
    try{
      const {decode}=await import("../learning/pronunciation-audio.js");
      if(job!==pendingSpeech)return;
      const {pcm}=await decode(blob);
      if(job!==pendingSpeech)return;
      const res=await fetch("/api/pronunciation/recognize",{method:"POST",
        headers:{"Content-Type":"application/octet-stream","X-LF-Consent":"cloud-once","X-LF-Provider":providerName},
        signal:job.signal,body:pcm});
      if(!res.ok)throw Error();
      const result=await res.json();
      if(job===pendingSpeech)output.textContent="Lời nhận dạng · "+result.text+" "+(result.tip||"")+" Hãy nghe lại và tự kiểm tra.";
    }catch{
      if(job===pendingSpeech)output.textContent="Chưa nghe rõ hoặc AI đang tắt. Bạn vẫn có thể đính kèm và tự viết kịch bản.";
    }finally{if(job===pendingSpeech){pendingSpeech=null;hear.disabled=false}}
  };
  function say(text){status.textContent=text}
  function controls(){
    mic.disabled=input.disabled=remove.disabled=working||!!blob;
    attach.disabled=discard.disabled=working;
    stop.hidden=!recorder||recorder.state!=="recording";
    mic.hidden=!stop.hidden;
    clip.hidden=!blob;
    remove.hidden=!meta;
  }
  function release(){
    clearInterval(clock);
    stream?.getTracks().forEach(t=>t.stop());
    stream=null;
  }
  function clean(){
    pendingSpeech?.abort();pendingSpeech=null;
    if(hear){output.textContent="";hear.disabled=false}
    if(localURL){preview.pause();preview.removeAttribute("src");preview.load();URL.revokeObjectURL(localURL)}
    localURL=null;
    blob=null;
    if(input)input.value="";
  }
  function dispose(){
    closed=true;
    if(recorder?.state==="recording")recorder.stop();
    xhr?.abort();release();clean();
    box.querySelectorAll("audio").forEach(a=>a.pause());
    window.removeEventListener("pagehide",dispose);
  }
  box.addEventListener("error",e=>{
    if(e.target.tagName==="AUDIO" && !closed)
      say("Không phát được bản thu. Kiểm tra tệp, kết nối hoặc đăng nhập lại.");
  },true);
  window.addEventListener("pagehide",dispose,{once:true});
  if(!mic)return {dispose};
  function stage(file) {
    working=false;
    if(!file||file.size<44||file.size>10*1024*1024){
      clean();controls();say("Cần một tệp có âm thanh, tối đa 10 MB.");return;
    }
    blob=file;localURL=URL.createObjectURL(blob);preview.src=localURL;
    say("Chưa gửi. Chọn đính kèm để giữ bản thu này.");controls();
  }
  function change(value){
    meta=value;
    get("[data-saved-recording]").innerHTML=player(meta);
    controls();onChange(meta);
  }
  input.onchange=()=>{if(input.files.length)stage(input.files[0])};
  discard.onclick=()=>{clean();controls();say("Đã bỏ bản nghe thử.")};
  remove.onclick=()=>{change(null);say("Đã gỡ khỏi nháp. Bài đã nộp chỉ thay đổi khi bạn nộp lại.")};
  mic.onclick=async()=>{
    if(!navigator.mediaDevices?.getUserMedia || !globalThis.MediaRecorder)
      return say("Trình duyệt cần HTTPS và hỗ trợ micro. Bạn có thể chọn tệp.");
    working=true;controls();say("Đang chờ quyền dùng micro…");
    try{
      stream=await navigator.mediaDevices.getUserMedia({audio:true});
      if(closed){release();return}
      recorder=new MediaRecorder(stream,{audioBitsPerSecond:64000});
      const parts=[], since=Date.now();
      let broken=false;
      recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
      recorder.onerror=()=>{broken=true;release();working=false;controls();say("Ghi âm gián đoạn. Hãy thử lại hoặc chọn tệp.")};
      recorder.onstop=()=>{
        release();if(closed||broken)return;
        stage(new Blob(parts,{type:recorder.mimeType||"audio/webm"}));
      };
      recorder.start(1000);controls();
      say("Đang thu âm…");
      clock=setInterval(()=>{
        const secs=Math.floor((Date.now()-since)/1000);
        say("Đang thu · "+secs+" / 300 giây");
        if(secs>=299 && recorder.state==="recording")recorder.stop();
      },500);
    }catch{
      release();working=false;controls();say("Chưa dùng được micro. Kiểm tra quyền hoặc chọn tệp sẵn có.");
    }
  };
  stop.onclick=()=>{if(recorder?.state==="recording")recorder.stop()};
  attach.onclick=()=>{
    if(working||!blob)return;
    preview.pause();working=true;controls();say("Đang gửi…");
    xhr=new XMLHttpRequest();xhr.open("POST","/api/recordings?assignment="+id);
    xhr.timeout=60000;xhr.responseType="json";
    xhr.setRequestHeader("Content-Type",blob.type||"application/octet-stream");
    xhr.upload.onprogress=e=>{if(e.lengthComputable)say("Đang gửi · "+Math.round(100*e.loaded/e.total)+"%")};
    xhr.onloadend=()=>{
      if(closed)return;
      working=false;
      if(xhr.status===201&&valid(xhr.response)){
        clean();change(xhr.response);
        say("Đã đính kèm vào nháp. Chưa nộp cho giảng viên.");
      }else{controls();say(xhr.response?.error||"Chưa gửi được. Giữ tab này để thử lại.")}
    };
    xhr.send(blob);
  };
  controls();
  return {dispose, pending:()=>working||!!blob};
}
