// Loaded only by the loopback preview. Refresh styles without discarding user input.
(() => {
  let version, busy=false;
  async function check(){
    if(document.hidden || busy)return;
    busy=true;
    try{
      const response=await fetch("/js/live-preview.json",{cache:"no-store"});
      if(!response.ok)return;
      const next=await response.json();
      if(!version||version===next.version){version=next.version;return}
      version=next.version;
      document.querySelectorAll('link[rel="stylesheet"]').forEach(link=>{
        const url=new URL(link.href);
        if(url.origin!==location.origin)return;
        url.searchParams.set("preview",version);
        const newer=link.cloneNode();
        newer.onload=()=>link.remove();
        newer.onerror=()=>newer.remove();
        newer.href=url.href;
        link.after(newer);
      });
      document.getElementById("preview-reload")?.remove();
      const bar=document.createElement("div");
      bar.id="preview-reload";
      bar.style.cssText="position:fixed;z-index:10000;bottom:16px;left:50%;transform:translateX(-50%);display:flex;gap:12px;align-items:center;padding:10px 16px;background:#0b1a52;color:#fff;border-radius:16px;font:600 14px/1.4 system-ui;width:max-content;max-width:90vw;box-shadow:0 8px 35px #10235f33";
      bar.setAttribute("role","status");
      bar.append(next.label);
      for(const [name,fn] of [["Tải lại",()=>location.reload()],["Đóng",()=>bar.remove()]]){
        const b=document.createElement("button");
        b.type="button";b.textContent=name;b.onclick=fn;
        b.style.cssText="border:0;border-radius:16px;padding:6px 12px;background:#c6ff45;color:#07153d;font:inherit;white-space:nowrap;cursor:pointer";
        bar.append(b);
      }
      (document.querySelector("dialog[open]")||document.body).append(bar);
      setTimeout(()=>bar.remove(),18000);
    }catch{}finally{busy=false}
  }
  check();setInterval(check,6000);document.addEventListener("visibilitychange",check);
})();
