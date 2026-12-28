import {tours} from "../domain/tour-content.js";
export {tours};
export async function setup(key,main,profile,routes){
  const {guide}=await import("./guides.js");
  if(!main.isConnected||!tours[key])return;
  if(key==="profile"){
    const host=main.querySelector("[data-guide-list]");
    if(host)for(const path of Object.keys(tours)){
      const a=document.createElement("a");
      a.className="lf-btn";a.href="#/"+path+"?guide=1";a.textContent=routes[path].title;
      host.append(a);
    }
  }
  await guide("member-"+key,{},profile,{main,steps:tours[key]});
}
