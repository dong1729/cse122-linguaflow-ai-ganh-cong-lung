// Prefer an explicit host secret. Never forward a developer's local key to a custom URL.
import {readFileSync} from "node:fs";
import {homedir} from "node:os";
import {join} from "node:path";

const local = "http://127.0.0.1:31415/v1";
const localModel = "nemotron-3.5-lightning";
export function provider(env=process.env) {
  const hosted=env.LF_HOSTED==="1";
  const custom=!!env.LF_AI_BASE_URL;
  let url;
  try { url=new URL(env.LF_AI_BASE_URL || local); }
  catch { throw Error("Kiểm tra LF_AI_BASE_URL."); }
  const loopback=["localhost","127.0.0.1","[::1]"].includes(url.hostname);
  if(url.username||url.password||url.search||url.hash||
     !(url.protocol==="https:" || (loopback&&url.protocol==="http:"&&!hosted)) && custom)
    throw Error("Địa chỉ dịch vụ AI cần HTTPS và không chứa thông tin đăng nhập.");
  const model=env.LF_AI_MODEL||localModel;
  if(!/^[\w:./-]{1,160}$/.test(model))throw Error("Mã mô hình AI không hợp lệ.");
  const remote=custom&&!loopback;
  if(remote&&!env.LF_AI_MODEL)throw Error("Cần đặt LF_AI_MODEL cho dịch vụ bên ngoài.");
  const endpoint=url.href.replace(/\/+$/,"")+"/chat/completions";
  const label=remote?url.hostname:"FreeLLMAPI";
  const credential=()=>{
    if(hosted&&!custom)return "";
    // Separate trust boundaries for the hosted provider and local FreeLLMAPI.
    if(remote || hosted)return env.LF_AI_KEY?.trim()||"";
    if(env.FREELLMAPI_API_KEY?.trim())return env.FREELLMAPI_API_KEY.trim();
    if(custom||env.LF_USE_CODEX_KEY!=="1")return "";
    try{
      const row=readFileSync(join(homedir(),".codex",".env"),"utf8").split(/\r?\n/).find(s=>s.startsWith("FREELLMAPI_API_KEY="));
      return row?.slice(row.indexOf("=")+1).trim().replace(/^["']|["']$/g,"")||"";
    }catch{return "";}
  };
  return {credential,model,endpoint,label,remote};
}
export const ai=provider();

// A retry is opt-in and stays on the same local gateway. Never forward keys
// or learner material to another endpoint. Do not retry a denied request.
export function routes(env=process.env,provider=ai){
  if(provider.remote || env.LF_HOSTED==="1" || env.LF_AI_BASE_URL)return [provider.model];
  const ids=(env.LF_AI_FALLBACKS||"").split(",").map(s=>s.trim()).filter(Boolean);
  if(ids.some(s=>!/^[\w:./-]{1,160}$/.test(s)))throw Error("Mã mô hình dự phòng không hợp lệ.");
  return [...new Set([provider.model,...ids])].slice(0,3);
}
export async function complete(options,validate,models=routes(),send=fetch){
  let last;
  for(const [i,model] of models.entries()){
    options.signal.throwIfAborted();
    const signal=i===models.length-1?options.signal:
      AbortSignal.any([options.signal,AbortSignal.timeout(20000)]);
    let res;
    try{
      res=await send(ai.endpoint,{...options,signal,body:JSON.stringify({...options.body,model})});
      if(res.ok){
        const choice=(await res.json()).choices?.[0];
        if(choice?.finish_reason==="length")throw Error("Thiếu nội dung.");
        const raw=choice.message.content.trim().replace(/^```(?:json)?\s*/i,"").replace(/\s*```$/,"");
        const value=validate(JSON.parse(raw));
        options.signal.throwIfAborted();
        return {value,model};
      }
      await res.body?.cancel();
    }catch(err){
      options.signal.throwIfAborted();
      last=err;
      continue;
    }
    last=Error("Dịch vụ AI chưa sẵn sàng.");
    if(![408,429,500,502,503,504].includes(res.status))break;
  }
  throw last;
}
