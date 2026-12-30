import {sharedBackend,providerName} from "./shared-backend.js";

export function correction(text){
  const rules=[
    [/\bI am agree\b/i,"I agree","Agree là động từ. Hãy thử viết I agree with you."],
    [/\bI have went\b/i,"I have gone","Sau have ở thì hiện tại hoàn thành, dùng phân từ gone."],
    [/\bI am go\b/i,"I am going","Dùng động từ đuôi -ing sau am để mô tả hành động đang diễn ra."],
    [/\bHe don't\b/i,"He doesn't","Ở hiện tại đơn, chủ ngữ he đi cùng doesn’t."]
  ];
  for(const [re,replacement,reason] of rules){
    const hit=text.match(re);
    if(hit)return {original:hit[0],replacement,reason,start:hit.index,end:hit.index+hit[0].length,source:"Quy tắc trên máy"};
  }
  return null;
}

// All outputs stay in the preview. Only the caller can apply an edit.
export function coachPanel(host,{task,read,label,local,accept,ids,format,action="Áp dụng vào nháp"}){
  const button=(title,fn)=>{
    const b=document.createElement("button");
    b.type="button";b.className="btn btn-soft btn-sm sm";b.textContent=title;b.onclick=fn;
    return b;
  };
  const status=document.createElement("p"),actions=document.createElement("div");
  status.setAttribute("role","status");
  actions.className="row";
  let active;
  const cancel=()=>{active?.abort();active=null};
  const reset=()=>{cancel();actions.replaceChildren();status.textContent=""};
  const preview=(r,text)=>{
    actions.replaceChildren();
    if(!r){status.textContent="Chưa có gợi ý phù hợp. Bạn có thể tiếp tục tự luyện.";return}
    status.textContent=r.source+" · "+format(r);
    if(accept)actions.append(button(action,()=>{
      if(read()!==text){actions.replaceChildren();status.textContent="Nội dung đã đổi. Hãy kiểm tra lại.";return}
      reset();
      const undo=accept(r,text);
      status.textContent="Đã cập nhật bản nháp.";
      if(undo)actions.append(button("Hoàn tác",()=>{const ok=undo();reset();status.textContent=ok?"Đã hoàn tác.":"Nháp đã đổi. Giữ nguyên nội dung mới."}));
    }));
    actions.append(button("Bỏ qua",reset));
  };
  if(local)host.append(button(label,()=>{reset();const text=read();preview(local(text),text)}));
  const uid=window.LFSession?.userId();
  let enabled=true;
  try{enabled=localStorage.getItem("lf.lab.2.server."+uid+".off-model")!=="true"}catch{}
  if(sharedBackend&&enabled&&providerName)host.append(button("Gợi ý với "+providerName,async()=>{
    const text=read();
    if(!text.trim()||text.length>2400){status.textContent="Cần từ 1 đến 2.400 ký tự.";return}
    if(!confirm("Chỉ gửi đoạn sau qua "+providerName+" đến nhà cung cấp mô hình để nhận gợi ý. Không gửi thông tin riêng tư. Tiếp tục?\n\n"+text))return;
    reset();
    const control=active=new AbortController();
    status.textContent="Đang tạo gợi ý…";
    actions.append(button("Hủy",reset));
    const leave=()=>control.abort();
    window.addEventListener("hashchange",leave,{once:true});
    try {
      const res=await fetch("/api/coach",{method:"POST",headers:{"Content-Type":"application/json"},signal:control.signal,body:JSON.stringify({task,text,ids,accepted:true,provider:providerName})});
      const data=await res.json();
      if(!res.ok)throw Error(data.error);
      if(control!==active||!host.isConnected)return;
      if(text!==read())throw Error("Nội dung đã đổi. Hãy thử lại.");
      preview(data,text);
    }catch(e){
      if(!control.signal.aborted){
        actions.replaceChildren();status.textContent=e.message+" Bạn vẫn có thể tự luyện.";
        if(local&&text===read()){
          const r=local(text);
          if(r){preview(r,text);status.prepend("Không kết nối được AI. ")}
        }
      }
    }finally{window.removeEventListener("hashchange",leave)}
  }));
  host.append(status,actions);
  return reset;
}

export function writingPanel(host,area){
  function replace(text){
    area.value=text;
    area.dispatchEvent(new Event("input",{bubbles:true}));
    area.focus();
  }
  coachPanel(host,{task:"writing",read:()=>area.value,local:correction,label:"Kiểm tra nhanh trên máy",
    format:r=>`“${r.original}” → “${r.replacement}”. ${r.reason}`,
    accept:(r,text)=>{
      const updated=text.slice(0,r.start)+r.replacement+text.slice(r.end);
      replace(updated);
      return ()=>{if(area.value!==updated)return false;replace(text);return true};
    }});
}
