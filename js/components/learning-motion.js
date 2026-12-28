const targets = [
  ".lf-home-section", ".lf-home-cta", ".lesson-card", ".exam-card",
  ".srs-summary", ".srs-deck-pills", ".writing-history-card",
  ".reading-vocab", "#reading-form", ".pronounce-progress", ".pronounce-groups",
  ".pronounce-studio", ".video-tile", ".video-recommendation-channel",
  ".video-exercises-details",
];

if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const selector = targets.join(",");
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.dataset.lfMotion = "entered";
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.06 });

  function watch(element) {
    if (element.dataset.lfMotion) return;
    const bounds = element.getBoundingClientRect();
    // Keep the first screen and anything already above it available immediately.
    if (bounds.top < innerHeight - 12) return;
    element.dataset.lfMotion = "pending";
    observer.observe(element);
  }

  function watchWithin(element) {
    if (!(element instanceof Element)) return;
    if (element.matches(selector)) watch(element);
    element.querySelectorAll(selector).forEach(watch);
  }

  const app = document.getElementById("app");
  if (app) {
    watchWithin(app);
    new MutationObserver((changes) => {
      for (const change of changes) {
        for (const node of change.removedNodes) {
          if (!(node instanceof Element) || node.isConnected) continue;
          if (node.matches(selector)) observer.unobserve(node);
          node.querySelectorAll(selector).forEach((element) => observer.unobserve(element));
        }
        change.addedNodes.forEach(watchWithin);
      }
    }).observe(app, { childList: true, subtree: true });
  }
}

// Keep the virtual light attached to the surface, without moving controls out from under the cursor.
const surfaces=".campus-block,.learning-next>a,.reward-good,.badge-tile,.wallet-mission,.exam-card,.lesson-card,.vs-tiles article,.shop-card,.ds-level,.video-tile,.plan-nudge,.shortcut-card,.mission-tile,.vs-art,.stat,.planner-day";
const motion=matchMedia("(prefers-reduced-motion: no-preference) and (hover:hover)");
let lifted=null,frame;
function rest() {
  cancelAnimationFrame(frame);
  lifted?.classList.remove("lf-tilt");
  lifted=null;
}
document.addEventListener("pointermove",e=>{
  if(!motion.matches||e.pointerType==="touch"||document.documentElement.dataset.motion==="off"||document.documentElement.dataset.lumiMotion==="off")return;
  const card=e.target.closest?.(surfaces);
  if(lifted!==card)rest();
  if(!card)return;
  lifted=card;
  cancelAnimationFrame(frame);
  frame=requestAnimationFrame(()=>{
    const r=card.getBoundingClientRect();
    const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
    card.style.setProperty("--rx",(0.5-y)*8+"deg");
    card.style.setProperty("--ry",(x-0.5)*10+"deg");
    card.classList.add("lf-tilt");
  });
},{passive:true});
document.addEventListener("scroll",rest,{passive:true,capture:true});
document.documentElement.addEventListener("pointerleave",rest);
motion.addEventListener("change",rest);
document.documentElement.dataset.motion=localStorage.getItem("lf-map-depth")==="off"?"off":"on";
window.addEventListener("storage",event=>{
  if(event.key==="lf-map-depth")document.documentElement.dataset.motion=event.newValue==="off"?"off":"on";
});
