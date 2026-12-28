// One set of controls for the classroom and discovery rows. No auto-scroll.
export function attachShelves(root) {
  for (const track of root.querySelectorAll(".video-shelf-track, .video-recommendation-track")) {
    if (track.childElementCount<2) continue;
    const header=track.previousElementSibling;
    const label=header.querySelector("h3")?.textContent || "video";
    const controls=document.createElement("div");
    controls.className="lf-row-controls";
    controls.innerHTML=`<button type="button" aria-label="Video trước">‹</button>
      <button type="button" aria-expanded="false">Xem tất cả</button>
      <button type="button" aria-label="Video tiếp theo">›</button>`;
    controls.setAttribute("role","group");
    controls.setAttribute("aria-label","Xem video · "+label);
    header.append(controls);
    const [prev, all, next]=controls.children;
    track.tabIndex=0;
    track.setAttribute("role","region");
    track.setAttribute("aria-label",label);
    const move=by=>track.scrollBy({
      left:by*((track.children[1].offsetLeft-track.children[0].offsetLeft)||track.clientWidth),
      behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"
    });
    prev.onclick=()=>move(-1);
    next.onclick=()=>move(1);
    track.onkeydown=e=>{
      if (e.target!==track||track.classList.contains("lf-expanded"))return;
      if (["ArrowLeft","ArrowRight"].includes(e.key)) {
        e.preventDefault();
        move(e.key==="ArrowLeft"?-1:1);
      }
    };
    const sync=()=>{
      const expanded=track.classList.contains("lf-expanded");
      controls.hidden=!expanded&&track.clientWidth>0&&track.scrollWidth<=track.clientWidth+1;
      prev.disabled=expanded||track.scrollLeft<2;
      next.disabled=expanded||track.scrollLeft>=track.scrollWidth-track.clientWidth-2;
      all.textContent=expanded?"Thu gọn":"Xem tất cả";
      all.setAttribute("aria-expanded",String(expanded));
    };
    all.onclick=()=>{track.classList.toggle("lf-expanded");sync()};
    track.onscroll=sync;
    // The observer is local to the row so removing it releases the handler.
    if(window.ResizeObserver)new ResizeObserver(sync).observe(track);
    sync();
  }
}
