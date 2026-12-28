import {createHash,randomBytes} from "node:crypto";
import {placementLines} from "../js/domain/placement-bank.js";
import {secure} from "./operations.js";

export const approval=process.env.LF_APPROVAL_REQUIRED==="1" ||
  (process.env.LF_APPROVAL_REQUIRED!=="0"&&!process.env.LF_SIGNUP_CODE?.trim());

export function guestKey(req,res){
  let key=(req.headers.cookie||"").match(/(?:^|; *)lf_visit=([a-f0-9]{64})(?:;|$)/)?.[1];
  if(!key){
    key=randomBytes(32).toString("hex");
    res.setHeader("Set-Cookie","lf_visit="+key+"; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000"+(secure?"; Secure":""));
  }
  return createHash("sha256").update(key).digest("hex");
}
const fail=(status,message)=>{throw Object.assign(Error(message),{status})};
export async function entry(req,res,url,shared,user,body){
  const guest=guestKey(req,res), {exam,admit}=shared;
  const path=url.pathname.slice(5);
  const get=req.method==="GET",post=req.method==="POST";
  const data=get?{}:await body(req);
  if(!data||typeof data!=="object"||Array.isArray(data))fail(400,"Cần dữ liệu biểu mẫu.");
  const attempt=path.match(/^placement\/attempts\/([\da-f-]+)(\/submit)?$/);
  if(path==="placement/attempts"&&(get||post))return {attempt:exam.handle(guest,get?"load":"start")};
  if(attempt&&(attempt[2]?post:req.method==="PATCH"))return {attempt:exam.handle(guest,attempt[2]?"submit":"choose",{...data,id:attempt[1]})};
  if(get&&path==="placement/listen"){
    const track=exam.handle(guest,"load")?.question?.track;
    if(!track)fail(404,"Chưa có bài nghe.");
    return {line:placementLines[track]};
  }
  if(get&&path==="applications/me")return admit.current(guest,url.searchParams.get("id"));
  if(post&&path==="applications")return admit.apply(guest,data);
  if(post&&["applications/verify","auth/activate"].includes(path))return await admit.consume(guest,data,path==="auth/activate");
  if(post&&path==="auth/resend-activation")return admit.resend(guest,data);
  if(get&&path==="reviews")return admit.reviews(user,url.searchParams.get("id"));
  if(post&&path==="reviews/grant")return admit.assignClass(user,data);
  const decision=path.match(/^reviews\/(LF-[0-9A-F]+)\/decision$/);
  if(post&&decision)return admit.decide(user,decision[1],data);
  fail(404,"Đường dẫn không hợp lệ.");
}
