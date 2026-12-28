import {assetsFor,decorate} from "../components/wardrobe.js";
import {hasWallet,request} from "./shared-backend.js";
export let wallet=null;
export const readyCoins=w=>w?.missions.filter(m=>!m.claimed&&m.value===m.goal).reduce((n,m)=>n+m.coins,0)||0;
export function applyWallet(w){
  const id=Number(window.LF_MEMBER_USER_ID||document.documentElement.dataset.student);
  if(w&&id&&id!==w.student)throw Error("Phiên đã đổi. Vui lòng tải lại trang.");
  if(w&&wallet&&w.student===wallet.student&&w.revision<wallet.revision)return wallet;
  wallet=w;
  assetsFor(w?.goods||[]);
  document.documentElement.dataset.backdrop=decorate(w?.equipped||{}).scene||"";
  for(const slot of ["scene","frame"])document.documentElement.dataset[slot]=w?.equipped[slot]||"";
  document.querySelectorAll("[data-live-coins]").forEach(el=>el.textContent=w?w.balance+" xu":"Mở ví");
  if(window.LF){
    window.LF.wallet=w;
    if(w)window.LF.store?.syncWallet(w);
  }
  window.dispatchEvent(new CustomEvent("lf-wallet",{detail:w}));
  return w;
}
export async function readWallet(){
  if(hasWallet)return applyWallet(await request("rewards"));
}
let busy=false;
export async function transact(action,key,extra={}){
  if(!wallet||busy)throw Error("Đang đồng bộ ví. Hãy thử lại.");
  busy=true;
  const data={action,key,requestId:crypto.randomUUID(),expectedRevision:wallet.revision,day:wallet.today,...extra};
  try{
    let w;
    try{w=await request("rewards",data);}
    catch(e){
      if(!(e instanceof TypeError))throw e;
      w=await request("rewards",data);
    }
    applyWallet(w);
    try{localStorage.setItem("lf-wallet:update",data.requestId);}catch{}
    return w.receipt;
  }catch(e){
    await readWallet().catch(()=>{});
    throw Error(e instanceof TypeError?"Chưa xác nhận giao dịch. Kết nối lại để kiểm tra lịch sử.":e.message);
  }finally{busy=false;}
}
if(hasWallet)window.addEventListener("storage",e=>{
  if(e.key==="lf-wallet:update"&&wallet)readWallet().then(()=>window.dispatchEvent(new Event("lf-external-wallet"))).catch(()=>{});
});
