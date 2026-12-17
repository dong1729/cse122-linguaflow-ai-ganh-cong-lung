// Dismiss as soon as the app is ready. Never delay login, anchor navigation or keyboard input.
(()=>{
  const app=document.querySelector("#app"),screen=document.querySelector(".lf-welcome-load");
  const started=performance.now();
  const end=()=>{observer.disconnect();screen.remove()};
  const observer=new MutationObserver(()=>{
    if(!app.firstElementChild)return;
    observer.disconnect();
    if(location.hash||location.search||matchMedia("(prefers-reduced-motion: reduce)").matches||!app.querySelector(".lf-panorama"))return end();
    setTimeout(()=>{
      screen.classList.add("lf-load-finished");
      setTimeout(end,320);
    },Math.max(0,540-(performance.now()-started)));
  });
  observer.observe(app,{childList:true});
  for(const event of ["pointerdown","keydown"])window.addEventListener(event,end,{once:true});
  setTimeout(()=>{
    if(app.children.length||!screen.isConnected)return;
    screen.querySelector("span").textContent="Đang chờ học liệu. Bạn có thể tải lại nếu mạng chậm.";
    const retry=document.createElement("a");
    retry.href=location.href;retry.textContent="Tải lại";
    screen.append(retry);
  },8500);
})();
