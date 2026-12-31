import {request,sharedBackend} from "./shared-backend.js";
import {esc} from "../ui.js";

// The AI panels share one reading of what is on, one consent line and one way to ask.
export async function aiState(feature){
  if(!sharedBackend)return null;
  try{
    const {ready,providers,features}=await request("ai");
    const rule=features[feature];
    return ready&&rule?.enabled?{providers,...rule}:null;
  }catch{return null}
}
const named=([first,...rest])=>first+(rest.length?" (dự phòng: "+rest.join(", ")+")":"");
export const consentBox=(state,what)=>`<label class="ai-consent"><input type="checkbox" data-consent> <span>Đồng ý gửi ${esc(what)} tới ${esc(named(state.providers))}. Không gửi tên hay email. Dịch vụ miễn phí có thể dùng nội dung để cải thiện sản phẩm, vì vậy đừng viết thông tin riêng tư.</span></label>`;
export const quota=state=>`Còn ${state.left}/${state.daily} lượt hôm nay`;
export async function askAI(path,data,state,signal){
  let response,result;
  try{
    response=await fetch("/api/ai/"+path,{method:"POST",headers:{"Content-Type":"application/json"},signal,
      body:JSON.stringify({...data,accepted:true,providers:state.providers})});
    result=await response.json();
  }catch(e){
    if(signal?.aborted)throw e;
    throw Error("Chưa nhận được phản hồi. Kiểm tra kết nối rồi thử lại.");
  }
  if(!response.ok)throw Error(result.error||"AI chưa trả lời được. Hãy thử lại.");
  state.left=Math.max(0,state.left-1);
  return result;
}
// Run one request at a time in a panel: busy label, cancel, error text, and no result after the screen has gone.
export function runner(host,{status,cancel}){
  let control;
  const stop=()=>{control?.abort();control=null};
  return {stop,get busy(){return !!control},async run(label,work,done){
    if(control)return;
    const mine=control=new AbortController();
    host.setAttribute("aria-busy","true");
    status.classList.remove("form-error");
    status.textContent=label;
    if(cancel)cancel.hidden=false;
    const buttons=[...host.querySelectorAll("button")].filter(b=>b!==cancel&&!b.disabled);
    buttons.forEach(b=>b.disabled=true);
    let message="",failed=false,value;
    try{value=await work(mine.signal)}
    catch(e){failed=true;message=mine.signal.aborted?"Đã hủy.":e.message}
    finally{
      buttons.forEach(b=>b.disabled=false);
      if(cancel)cancel.hidden=true;
      host.removeAttribute("aria-busy");
      if(control===mine)control=null;
    }
    if(!host.isConnected)return;
    status.textContent=message;
    status.classList.toggle("form-error",failed&&!mine.signal.aborted);
    if(!failed&&!mine.signal.aborted)done(value);
  }};
}
