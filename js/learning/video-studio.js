import {mountVietnamese,vietnameseStatus} from "./video-vietnamese.js";
import {sourceCover} from "../components/video-cover.js";
import {providerName} from "../services/shared-backend.js";
import { $, $$, esc, icon, toast } from "../ui.js";
import { readCaptions, buildLesson, toSrt } from "../domain/studio.js";
import { youtubeVideoId } from "../domain/video.js";
import { formatVideoDuration } from "../domain/video-time.js";

async function service(path="", data, method=data?"POST":"GET") {
  const file = data instanceof File;
  let res;
  const timeout=path.startsWith("/upload")?360000:path==="/captions"?65000:90000;
  try {res=await fetch("/api/studio"+path,{method,cache:"no-store",signal:AbortSignal.timeout(timeout),
    headers:data?{...(path==="/suggest"?{"X-LF-Provider":providerName}:{}),"Content-Type":file?(data.name.toLowerCase().endsWith(".webm")?"video/webm":"video/mp4"):"application/json"}:{},
    body:file?data:JSON.stringify(data)});
  }catch(e){if(e.name==="TimeoutError")throw Error("Máy chủ phản hồi chậm. Hãy giữ trang mở và thử lại.");throw Error("Không kết nối được máy chủ. Giữ trang mở, kiểm tra mạng rồi thử lại.");}
  const result=await res.json().catch(()=>{throw Error("Phản hồi máy chủ bị gián đoạn. Hãy thử lại.");});
  if(!res.ok) throw Error(result.error || "Không thể xử lý video.");
  return result;
}

function downloadSrt(segments,duration,title) {
  const url=URL.createObjectURL(new Blob([toSrt(segments,duration)],{type:"text/plain;charset=utf-8"}));
  const link=document.createElement("a");
  link.href=url;
  link.download=(title.replace(/[^\p{L}\d _-]/gu,"").trim().slice(0,80)||"phu-de")+".en.srt";
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function mountStudio(host,{open,progress,onRemove,catalog}) {
  let lessons=[], clip, busy=false, translations;
  const sample={title:"Ghosting hurts so much! ⏲️ 6 Minute English",url:"https://www.youtube.com/watch?v=f2FlKi3GNvQ"};
  const featured=catalog?.channels?.some(c=>c.videos.some(v=>youtubeVideoId(v[2])===youtubeVideoId(sample.url)));
  host.innerHTML=`<div class="vs-hero">
    <div><span class="vs-label">HỌC QUA VIDEO</span><h2>Nghe từng câu, hiểu từng ý</h2>
    <p>Phân tích lời thoại, luyện nói theo và chép chính tả từ video bạn chọn.</p>
    <div class="row"><button type="button" class="vs-start" id="vs-start">＋ Thêm video</button>
    <button class="vs-start" type="button" id="vs-sample">Thử MP4 mẫu</button></div>
    <p id="vs-tools" role="status">Đang kiểm tra máy chủ phụ đề…</p></div>
    ${featured?`<button type="button" class="vs-featured" id="vs-bbc" aria-label="Phân tích phụ đề Ghosting hurts so much! từ YouTube">
      ${sourceCover(sample.url,sample.title,true)}<span>BBC Learning English · Phân tích phụ đề →</span></button>`:""}
    </div><div id="vs-editor" hidden></div><div id="vs-library"></div>`;
  service("/status").then(r=>{
    const methods=[r.youtube&&"YouTube",r.whisper&&"Whisper",r.vietnamese&&"Anh–Việt",r.embedded&&"Phụ đề nhúng",r.subtitles&&"SRT/VTT"].filter(Boolean);
    $("#vs-tools",host).textContent="Đã kết nối · "+methods.join(" · ")+(r.youtube?"":" · Muốn đọc YouTube tự động, chạy npm run setup:captions trên máy chủ.");
  }).catch(()=>{$("#vs-tools",host).textContent="Không kết nối được dịch vụ phụ đề. Hãy kiểm tra lại phiên đăng nhập."});
  const editor=$("#vs-editor",host), library=$("#vs-library",host);
  function render() {
    library.innerHTML=lessons.length?`<div class="video-section-head"><h2>Bài học đã tạo</h2><span class="badge">${lessons.length} bài riêng tư</span></div><div class="vs-tiles">${lessons.map(l=>{
      const p=progress(l.id);
      return `<article><button type="button" data-study-cover="${l.id}" class="vs-poster" aria-label="Học ${esc(l.title)}">${sourceCover(l.sourceUrl,l.title)}<span>${icon("play")}</span></button><span class="vs-label">${l.level} · ${youtubeVideoId(l.sourceUrl)?"Phụ đề đến ":""}${formatVideoDuration(l.duration_sec)} · ${l.segments.length} câu</span>
        <h3>${esc(l.title)}</h3><p>${l.analysis.keywords.slice(0,4).map(k=>esc(k.word)).join(" · ")}</p>
        <progress max="100" aria-label="Đã xem" value="${Math.min(100,100*(p?.watchedSeconds?.length||0)/Math.floor(l.duration_sec))}"></progress>
        <div class="row"><button class="btn primary sm" data-study="${l.id}">${p?.position?"Học tiếp":"Vào học"} →</button>
        <button class="btn sm" data-download="${l.id}" aria-label="Tải phụ đề tiếng Anh">↓ SRT</button><button class="btn sm" data-remove="${l.id}" aria-label="Xóa bài ${esc(l.title)}">Xóa</button></div></article>`;
    }).join("")}</div>`:"";
    $$("[data-study-cover]",library).forEach(b=>b.onclick=()=>open(Number(b.dataset.studyCover)));
    $$("[data-study]",library).forEach(b=>b.onclick=()=>open(Number(b.dataset.study)));
    $$("[data-download]",library).forEach(b=>b.onclick=()=>{
      const l=lessons.find(l=>l.id===Number(b.dataset.download));
      downloadSrt(l.segments,l.duration_sec,l.title);
    });
    $$("[data-remove]",library).forEach(b=>b.onclick=async()=>{
      if(!confirm("Xóa bài học và tệp video riêng của bài này? Các từ đã lưu vẫn nằm trong sổ từ."))return;
      try {
        await service("/"+b.dataset.remove,undefined,"DELETE");
        lessons=lessons.filter(l=>l.id!==Number(b.dataset.remove));
        await onRemove?.(Number(b.dataset.remove));
        render();
      } catch(e){toast(e.message);}
    });
  }
  const ready=service().then(r=>{lessons=r.lessons;render();}).catch(e=>{library.textContent=e.message;});
  function reset() {
    translations?.stop();
    if(clip?.media) service("/media/"+clip.media,undefined,"DELETE").catch(()=>{});
    clip=null;
  }
  function show({url="",title="",quick=false}={}) {
    if(busy) return;
    if(!editor.hidden && !confirm("Bỏ bản đang chỉnh và tạo bài khác?")) return;
    reset();
    editor.hidden=false;
    editor.innerHTML=`<div class="vs-top"><h3>Video mới</h3><button class="btn sm" id="vs-discard">Đóng</button></div>
      <form id="vs-form">
      <fieldset><div class="vs-tabs"><button type="button" aria-pressed="${!url}" data-source="file">${icon("video")} Tệp trên máy</button><button type="button" aria-pressed="${!!url}" data-source="url">YouTube</button></div>
      <div class="vs-fields"><label id="vs-file-wrap">Video MP4 hoặc WebM<input type="file" id="vs-file" accept=".mp4,.webm"></label>
      <label id="vs-url-wrap">Liên kết YouTube<input type="url" id="vs-url" placeholder="https://youtu.be/…" value="${esc(url)}"></label>
      <label>Tên bài học<input id="vs-title" required maxlength="120" placeholder="Ví dụ, Một ngày ở trường" value="${esc(title)}"></label></div>
      <div id="vs-source" hidden></div><label>Nguồn lời thoại<select id="vs-method"><option value="auto">Tự động nhận diện tiếng Anh</option><option value="manual">Nhập phụ đề SRT / VTT hoặc bản chép lời</option></select></label>
      <div id="vs-import" hidden><label>Chọn tệp UTF-8<input type="file" id="vs-sub" accept=".srt,.vtt,.txt"></label>
      <label>Hoặc dán bản chép lời có mốc 0:00, 0:05… (giây kết thúc dòng cuối được ước tính nếu thiếu thời lượng)<textarea id="vs-text" maxlength="300000" rows="5" placeholder="00:00:00,000 --> 00:00:03,000&#10;Welcome to the library."></textarea></label>
      <label id="vs-length">Thời lượng YouTube tính bằng giây (để trống sẽ dùng mốc cuối)<input type="number" id="vs-duration" min="1" max="7200"></label></div>
      <p id="vs-privacy"></p><button class="btn primary" id="vs-analyze">Phân tích video →</button></fieldset>
      </form><div id="vs-review"></div><p id="vs-status" role="status"></p>
      <button class="btn sm" type="button" id="vs-retry" hidden>Thử đọc lại từ YouTube</button>`;
    const el=id=>$("#vs-"+id,editor);
    const status=text=>el("status").textContent=text;
    const file=el("file"), link=el("url"), method=el("method"), form=el("form");
    let local=!url,edited=false;
    const leaveEdits=()=>!edited||confirm("Phụ đề đã sửa chưa lưu. Bỏ các thay đổi này?");
    function source(){
      const key=youtubeVideoId(link.value);
      el("source").hidden=local||!key;
      if(el("source").hidden)return;
      el("source").innerHTML=`${sourceCover(link.value,"Ảnh bìa YouTube",true)}<b>${esc(el("title").value||"YouTube")}</b>`;
    }
    link.oninput=source;
    el("title").oninput=()=>{const label=$("b",el("source"));if(label)label.textContent=el("title").value};
    function toggle(isFile) {
      if(local!==isFile) reset();
      local=isFile;source();el("retry").hidden=true;
      $$("[data-source]",editor).forEach(b=>b.setAttribute("aria-pressed",String((b.dataset.source==="file")===local)));
      el("file-wrap").hidden=!local;
      el("url-wrap").hidden=local;
      link.disabled=local;
      link.required=!local;
      file.required=local;file.disabled=!local;
      el("duration").disabled=local||method.value==="auto";
      el("length").hidden=local;
      el("import").hidden=method.value==="auto";
      el("privacy").textContent=local?
        "Tối đa 100 MB và 10 phút. Máy chủ LinguaFlow xử lý tệp riêng tư, ưu tiên phụ đề nhúng rồi dùng Whisper. Bản tạm hết hạn sau 1 giờ.":
        "Chỉ dùng video được phép học. Chế độ tự động gửi mã video đến YouTube để đọc phụ đề tiếng Anh công khai. Không tải video xuống.";
    }
    const lock=on=>{busy=on; $("fieldset",editor).disabled=on; el("discard").disabled=on;};
    toggle(local);
    method.onchange=()=>toggle(local);
    el("retry").onclick=()=>{
      if(busy)return;
      method.value="auto";toggle(false);form.requestSubmit();
    };
    $$("[data-source]",editor).forEach(b=>b.onclick=()=>toggle(b.dataset.source==="file"));
    let suggested="";
    file.onchange=()=>{
      reset();
      const typed=el("title").value.trim();
      // Giữ tên người dùng tự đặt, chỉ thay tên đã lấy từ tệp chọn trước.
      if(file.files[0]&&(!typed||typed===suggested))
        el("title").value=suggested=file.files[0].name.replace(/\.\w+$/,"").slice(0,120).trim();
    };
    // Mở hộp chọn là bỏ tệp cũ, để sửa phụ đề rồi chọn lại cùng tệp vẫn được nạp.
    el("sub").onclick=()=>{el("sub").value=""};
    el("sub").onchange=async()=>{
      const f=el("sub").files[0];
      if(!f)return;
      if(f.size>600000)return status("Tệp phụ đề quá lớn.");
      el("text").value=await f.text();
    };
    el("discard").onclick=()=>{if(!leaveEdits())return;reset();editor.hidden=true;editor.innerHTML="";$("#vs-start").focus();};
    form.onsubmit=async event=>{
      event.preventDefault();
      if(busy)return;
      lock(true);el("retry").hidden=true;
      const manual=method.value==="manual";
      try {
        const title=el("title").value.trim();
        if(!title)throw Error("Hãy đặt tên bài học.");
        if(!local && !youtubeVideoId(link.value))throw Error("Liên kết YouTube chưa hợp lệ.");
        if(local && file.files[0].size>100*1024**2)throw Error("Hãy chọn tệp dưới 100 MB.");
        const captions=manual?readCaptions(el("text").value,local?0:Number(el("duration").value)):null;
        status(local?"Đang đọc video và xử lý âm thanh trên máy chủ…":"Đang phân tích phụ đề…");
        if(local && (!clip || (!manual && !clip.segments?.length))) {
          reset();
          clip=await service("/upload?mode="+method.value,file.files[0]);
        }
        if(!local) clip=manual?{duration:Number(el("duration").value)||Math.ceil(captions.at(-1).end)}:
          await service("/captions",{url:link.value});
        const rows=manual?captions:clip.segments;
        if(!rows?.length) {
          method.value="manual"; toggle(local);
          throw Error(clip.warning || "Cần thêm phụ đề.");
        }
        const info=manual?await service("/analyze",{subtitles:el("text").value,duration:clip.duration}):
          local?await service("/analyze",{segments:rows,duration:clip.duration}):clip;
        review(info,manual?"SRT / VTT":clip.origin);
        form.hidden=true;
        status("");
      } catch(e){
        if(!local&&!manual&&youtubeVideoId(link.value)){method.value="manual";toggle(false);el("retry").hidden=false}
        status(e.message);
      }finally{lock(false);}
    };
    function review(info,origin) {
      const area=el("review");
      const saveId=crypto.randomUUID();
      area.innerHTML=`<div class="vs-top"><strong>${esc(origin)} · ${formatVideoDuration(clip.duration)}</strong><button class="btn sm" id="vs-change">Đổi nguồn</button></div>
        <p>Nghe lại để kiểm tra câu và mốc giây. Nhận dạng có thể sai tên riêng. Độ khó ước tính theo tốc độ nói và tỷ lệ từ dài.</p>
        ${local?"":`<div class="vs-youtube">${sourceCover(link.value,"Ảnh bìa YouTube",true)}<div><h3>${esc(el("title").value)}</h3>
          <p>${clip.rawCount?clip.rawCount+" dòng gốc · ":""}${info.segments.length} câu để luyện</p></div></div>`}
        <div id="vs-insights"></div>
        <div class="vs-bilingual">
          <div><strong>Phụ đề Anh – Việt</strong><p class="small muted">Bạn có thể sửa bản dịch dưới từng câu tiếng Anh trước khi lưu. Các câu còn trống được dịch tự động trên máy chủ.</p></div>
          <button type="button" class="btn sm" id="vs-fill-vi">Dịch câu còn thiếu</button>
          ${vietnameseStatus}
        </div>
        <details class="vs-translate"><summary>Ghép bản dịch tiếng Việt từ SRT / VTT</summary>
          <p>Chọn tệp tiếng Việt có cùng mốc thời gian. Xem lại bản ghép trước khi lưu bài.</p>
          <label>Phụ đề tiếng Việt<input type="file" id="vs-vi" accept=".srt,.vtt,.txt"></label>
          <button type="button" class="btn" id="vs-align">Ghép theo thời gian</button>
          <button type="button" class="btn" id="vs-undo-vi" hidden>Hoàn tác ghép</button>
          <p id="vs-aligned" role="status"></p></details>
        ${local?`<video id="vs-preview" src="/api/studio/media/${clip.media}" controls preload="metadata" playsinline></video>`:""}
        <details class="vs-ai" ${providerName?"":"hidden"}><summary>✦ Dịch và tạo câu hỏi đọc hiểu với AI</summary>
          <p>Chỉ gửi văn bản tiếng Anh của tối đa 10 câu được chọn qua ${esc(providerName)} đến mô hình AI bên ngoài. Video và âm thanh ở lại máy chủ. Không dùng cho nội dung riêng tư.</p>
          <label>Chọn nhóm câu<select id="vs-batch"></select></label>
          <label class="vs-consent"><input type="checkbox" id="vs-consent"> Tôi đồng ý gửi văn bản đã chọn để nhận gợi ý.</label>
          <button class="btn" id="vs-suggest">Tạo gợi ý</button><p id="vs-ai-state" role="status"></p><div id="vs-suggestions"></div>
        </details>
        <div class="vs-cues">${info.segments.map((s,i)=>`<div class="vs-cue">
          <button type="button" class="btn sm" data-hear aria-label="Nghe câu ${i+1}">▶ ${i+1}</button>
          <input type="number" min="0" step=".001" value="${s.start}" aria-label="Bắt đầu câu ${i+1}">
          <input type="number" min="0" step=".001" value="${s.end}" aria-label="Kết thúc câu ${i+1}">
          <div><input maxlength="600" value="${esc(s.text)}" aria-label="Câu ${i+1}" lang="en">
          <input maxlength="600" value="${esc(s.translation)}" placeholder="Bản dịch tiếng Việt" lang="vi" aria-label="Bản dịch câu ${i+1}"></div>
          <button class="btn sm" data-del aria-label="Bỏ câu ${i+1}">×</button></div>`).join("")}</div>
        <div class="row"><button class="btn" id="vs-export">↓ Tải SRT</button><button class="btn" id="vs-refresh">Phân tích lại</button><button class="btn primary" id="vs-save">Lưu và vào học →</button></div>`;
      const cues=()=>$$(".vs-cue",area).map(row=>{
        const [a,b,t,v]=$$("input",row);
        return {start:a.valueAsNumber,end:b.valueAsNumber,text:t.value,translation:v.value};
      });
      const translationRows=()=>$$(".vs-cue",area).map(row=>{
        const [, ,en,vi]=$$("input",row);
        return {
          get text(){return en.value},
          get translation(){return vi.value},
          apply(value){
            if(!row.isConnected)return;
            vi.value=value;
            vi.dataset.machine=value;
            vi.title="Bản dịch tự động · Có thể chỉnh sửa";
          }
        };
      });
      translations=mountVietnamese($(".vi-caption-status",area),translationRows);
      el("fill-vi").onclick=()=>translations.refresh();
      function summary(result) {
        const {analysis:a,questions,segments,level}=result;
        el("insights").innerHTML=`<div class="vs-metrics">${[[segments.length,"câu"],[a.count,"từ"],[a.wpm,"từ/phút"],[level,"ước tính"],[questions.length,"bài tập"]].map(([n,label])=>`<div><strong>${n}</strong>${label}</div>`).join("")}</div>
        <p>${a.keywords.map(k=>`<span class="badge">${esc(k.word)} · ${k.count}</span>`).join(" ")}</p><details><summary>Xem thử bài tập</summary><ol>${questions.map(q=>`<li>${esc(q.question)} <b>${esc(q.type==="gap"?q.answer:q.options[q.answer])}</b></li>`).join("")}</ol></details>`;
      }
      let question;
      el("align").onclick=async()=>{
        if(busy)return;
        const input=el("vi").files[0],msg=el("aligned");
        if(!input||input.size>600000){msg.textContent="Chọn tệp SRT/VTT nhỏ hơn 600 KB.";return}
        if($$(".vs-cue [lang=vi]",area).some(f=>f.value&&f.value!==f.dataset.machine)&&!confirm("Thay bản dịch của những câu trùng mốc thời gian?"))return;
        try{
          lock(true);area.inert=true;msg.textContent="Đang ghép bản dịch…";
          const fields=$$(".vs-cue",area).map(row=>$$("input",row)[3]);
          const old=fields.map(f=>f.value);
          const data=await service("/analyze",{duration:clip.duration,segments:cues(),vietnamese:await input.text()});
          fields.forEach((f,i)=>f.value=data.segments[i].translation);
          msg.textContent="Đã ghép "+data.alignment.matched+"/"+data.alignment.total+" dòng tiếng Việt. Hãy kiểm tra lại.";
          el("undo-vi").hidden=false;
          el("undo-vi").onclick=()=>{
            fields.forEach((f,i)=>{if(f.value===data.segments[i].translation)f.value=old[i]});
            msg.textContent="Đã hoàn tác. Giữ nguyên các câu bạn vừa sửa.";el("undo-vi").hidden=true;
          };
        }catch(e){msg.textContent=e.message}finally{lock(false);area.inert=false}
      };
      function batches() {
        el("batch").innerHTML=Array.from({length:Math.ceil(cues().length/10)},(_,i)=>
          `<option value="${i*10}">Câu ${i*10+1} – ${Math.min(cues().length,(i+1)*10)}</option>`).join("");
        el("suggestions").innerHTML="";
        question=null;
      }
      batches();
      el("suggest").onclick=async()=>{
        const msg=el("ai-state"),box=el("suggestions");
        if(!el("consent").checked){msg.textContent="Cần xác nhận trước khi gửi văn bản.";return;}
        const offset=Number(el("batch").value);
        const lines=cues().slice(offset,offset+10).map(s=>s.text);
        if(!lines.length)return;
        lock(true);
        area.inert=true;
        msg.textContent="Đang chờ mô hình. Có thể mất khoảng một phút…";
        box.innerHTML="";
        try {
          const data=await service("/suggest",{lines,accepted:true});
          msg.textContent="Đọc lại trước khi áp dụng. Mỗi bài chỉ giữ một câu hỏi AI.";
          box.innerHTML=`${lines.map((line,i)=>`<label>${offset+i+1}. ${esc(line)}
              ${data.warnings.includes(i)?"<b>⚠ Kiểm tra lại thứ trong tuần</b>":""}
              <input data-vi maxlength="600" value="${esc(data.translations[i])}"></label>`).join("")}
            <label>Câu hỏi<input id="vs-question" maxlength="600" value="${esc(data.question)}"></label>
            <p>Chọn đáp án đúng và kiểm tra căn cứ ở câu ${offset+data.line+1}.</p>
            ${data.options.map((v,i)=>`<label class="vs-consent"><input type="radio" name="best" value="${i}" ${i===data.answer?"checked":""}><input data-option maxlength="600" value="${esc(v)}"></label>`).join("")}
            <label class="vs-consent"><input type="checkbox" id="vs-include"> Thêm câu hỏi này vào bài</label>
            <div class="row"><button class="btn primary" id="vs-accept">Áp dụng bản dịch</button><button class="btn" id="vs-reject">Bỏ gợi ý</button></div>`;
          el("reject").onclick=()=>{box.innerHTML="";msg.textContent="Đã bỏ gợi ý.";};
          el("accept").onclick=()=>{
            if(lines.some((t,i)=>cues()[i+offset]?.text!==t)){msg.textContent="Câu gốc đã thay đổi. Hãy tạo lại gợi ý.";return;}
            const rows=$$(".vs-cue",area);
            $$("[data-vi]",box).forEach((field,i)=>{$$("input",rows[offset+i])[3].value=field.value;});
            if(el("include").checked)question={line:offset+data.line,question:el("question").value,options:$$("[data-option]",box).map(b=>b.value),answer:Number($("[name=best]:checked",box).value)};
            box.innerHTML="";msg.textContent="Đã thêm vào bản xem trước. Bấm Lưu và vào học để xác nhận.";refresh();
          };
        } catch(e){msg.textContent=e.message;}
        finally{lock(false);area.inert=false;el("consent").checked=false;}
      };
      summary(info);
      function refresh(){try{
        const data=buildLesson(cues(),clip.duration);
        if(question)data.questions.push({...question,type:"mcq"});
        summary(data);
        if(question) {
          el("insights").insertAdjacentHTML("beforeend",'<button class="btn sm" id="vs-no-ai">Bỏ câu hỏi AI</button>');
          el("no-ai").onclick=()=>{question=null;refresh();};
        }
        status("");
      }catch(e){status(e.message);}}
      el("refresh").onclick=refresh;
      el("export").onclick=()=>{
        try {downloadSrt(cues(),clip.duration,el("title").value);}
        catch(e){status(e.message);}
      };
      edited=false;
      // Đánh số lại để lời báo lỗi "Câu 5…" chỉ đúng dòng đang thấy.
      const renumber=()=>$$(".vs-cue",area).forEach((row,i)=>{
        const n=i+1,[start,end,text,vietnamese]=$$("input",row),hear=$("[data-hear]",row);
        hear.textContent="▶ "+n;
        for(const [el,label] of [[hear,"Nghe câu "],[start,"Bắt đầu câu "],[end,"Kết thúc câu "],[text,"Câu "],[vietnamese,"Bản dịch câu "],[$("[data-del]",row),"Bỏ câu "]])
          el.setAttribute("aria-label",label+n);
      });
      area.oninput=event=>{if(event.target.closest(".vs-cue"))edited=true};
      el("change").onclick=()=>{if(!leaveEdits())return;edited=false;translations.stop();form.hidden=false;area.innerHTML="";status("");};
      $$(".vs-cue",area).forEach(row=>{
        const en=$("[lang=en]",row),vi=$("[lang=vi]",row);
        en.oninput=()=>{
          if(vi.value===vi.dataset.machine)vi.value="";
          delete vi.dataset.machine;
        };
        vi.oninput=()=>{delete vi.dataset.machine;vi.removeAttribute("title");};
        $("[data-del]",row).onclick=()=>{edited=true;row.remove();renumber();batches();refresh();};
        $("[data-hear]",row).onclick=()=>{
          const [start,end]=$$("input",row).map(x=>x.valueAsNumber);
          if(!Number.isFinite(start+end))return status("Kiểm tra lại mốc giây.");
          if(!local)return window.open("https://www.youtube.com/watch?v="+youtubeVideoId(link.value)+"&t="+Math.floor(start),"_blank","noopener,noreferrer");
          const v=el("preview");
          v.currentTime=start;
          v.ontimeupdate=()=>{if(v.currentTime>=end){v.pause();v.ontimeupdate=null;}};
          v.play().catch(()=>status("Trình duyệt không phát được định dạng video này."));
        };
      });
      area.onchange=event=>{
        if(event.target.closest(".vs-cue"))refresh();
      };
      el("save").onclick=async()=>{
        if(busy)return;
        try {
          const {segments}=buildLesson(cues(),clip.duration);
          lock(true);area.inert=true;status("Đang lưu bài riêng tư…");
          const {lesson}=await service("",{saveId,segments,question,media:clip.media,duration:clip.duration,title:el("title").value,url:local?null:link.value});
          translations.stop();await ready;lessons.unshift(lesson);clip=null;render();
          editor.hidden=true;
          await open(lesson.id);
        } catch(e){status(e.message);}
        finally{lock(false);area.inert=false;if(editor.hidden)editor.innerHTML="";}
      };
      area.scrollIntoView({block:"start"});
    }
    editor.scrollIntoView({block:"start"});
    (local?file:link).focus({preventScroll:true});
    if(quick&&url&&title)form.requestSubmit();
    return true;
  }
  $("#vs-start",host).onclick=()=>show();
  if(featured)$("#vs-bbc",host).onclick=()=>show({...sample,quick:true});
  $("#vs-sample",host).onclick=async()=>{
    if(!show({title:"Campus study routine"}))return;
    const form=$("#vs-form",editor);
    try {
      const response=await fetch(new URL("../../assets/video/lesson-1.mp4",import.meta.url));
      if(!response.ok)throw Error("Chưa tải được video mẫu.");
      if(!form.isConnected)return;
      const transfer=new DataTransfer();
      transfer.items.add(new File([await response.blob()],"Campus study routine.mp4",{type:"video/mp4"}));
      $("#vs-file",form).files=transfer.files;
      form.requestSubmit();
    } catch {toast("Chưa mở được mẫu. Chọn tệp MP4 từ máy của bạn.");}
  };
  return {show,render,ready,find:id=>lessons.find(l=>l.id===id)};
}
