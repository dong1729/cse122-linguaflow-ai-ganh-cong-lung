import {sharedBackend} from "../services/shared-backend.js";

// Rows have live getters for text and translation. Never apply a late translation to edited text.
export function mountVietnamese(host, getRows, onChange=()=>{}) {
  const status=host.querySelector("[data-vi-progress]");
  const retry=host.querySelector("[data-vi-retry]");
  const controller=new AbortController();
  let running=false;
  // Only resume failed network calls. Do not overwrite corrections or retry a rejected request.
  const reconnect=()=>{if(host.isConnected)fill();};
  const clearRetry=()=>window.removeEventListener("online",reconnect);
  function missing(){return getRows().filter(row=>row.text.trim()&&!row.translation?.trim());}
  function update(message,canRetry=false) {
    status.textContent=message;
    retry.hidden=!canRetry;
    host.hidden=!message&&!canRetry;
  }
  async function fill(){
    if(!sharedBackend||running||controller.signal.aborted)return;
    const pending=missing().map(row=>({row,text:row.text}));
    if(!pending.length){update("");return;}
    clearRetry();
    running=true;
    try {
      const total=getRows().length;
      while(pending.length){
        if(controller.signal.aborted||!host.isConnected)return;
        const batch=[];
        let chars=0;
        while(pending.length&&batch.length<40&&chars+pending[0].text.length<=6000){
          const entry=pending.shift();chars+=entry.text.length;batch.push(entry);
        }
        if(!batch.length)throw Error("Câu quá dài để dịch.");
        update(`Đang dịch sang tiếng Việt · ${total-pending.length-batch.length}/${total}`);
        const response=await fetch("/api/studio/vietnamese",{
          method:"POST",signal:AbortSignal.any([controller.signal,AbortSignal.timeout(55000)]),headers:{"Content-Type":"application/json"},
          body:JSON.stringify({lines:batch.map(item=>item.text)})
        });
        const data=await response.json();
        if(!response.ok)throw Error(data.error||"Chưa tải được tiếng Việt.");
        if(controller.signal.aborted||!host.isConnected)return;
        batch.forEach(({row,text},i)=>{
          const vi=data.translations?.[i]?.trim();
          if(vi&&row.text===text&&!row.translation?.trim())row.apply(vi);
        });
        onChange();
      }
      const left=missing().length;
      update(left?`Còn ${left} câu chưa có bản dịch.`:"",left>0);
    }catch(error){
      if(controller.signal.aborted)return;
      if(!navigator.onLine){
        update("Mất kết nối máy chủ. Giữ trang mở để tự dịch các câu còn thiếu khi có mạng.",true);
        window.addEventListener("online",reconnect,{once:true,signal:controller.signal});
      }else if(error.name==="TimeoutError"){
        update("Dịch quá thời gian. Các câu đã dịch được giữ nguyên. Hãy thử lại hoặc tự nhập nghĩa.",true);
      }else update(error.name==="Error"?error.message:"Chưa kết nối được bộ dịch tiếng Việt. Các câu đã dịch được giữ nguyên.",true);
    }finally{running=false;}
  }
  retry.onclick=fill;
  fill();
  return {
    refresh:fill,
    stop(){controller.abort();retry.onclick=null;}
  };
}

export const vietnameseStatus=`<div class="vi-caption-status" hidden>
  <span data-vi-progress role="status"></span>
  <button class="btn sm" data-vi-retry type="button" hidden>Thử dịch lại</button>
</div>`;
