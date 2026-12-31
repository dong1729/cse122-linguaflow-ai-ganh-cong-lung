import {aiStatus} from "./ai-provider.js";
import {features} from "./ai-usage.js";
const fail=(status,message)=>{throw Object.assign(Error(message),{status})};

// Features by role. The browser hides what is off, and every call checks again.
const roles={student:["tutor","draft","practice","hints","voice"],teacher:["grading","authoring"],admin:[]};
export async function aiRoute(req,url,{shared,user,body}){
  if(url.pathname==="/api/ai/admin"){
    if(user.role!=="admin")fail(403,"Tài khoản không có quyền thao tác.");
    if(req.method==="POST")shared.aiUsage.save(user,await body(req),shared.audit);
    else if(req.method!=="GET")fail(405,"Phương thức không hỗ trợ.");
    return {...shared.aiUsage.report(Number(url.searchParams.get("days")||7)),status:aiStatus()};
  }
  if(url.pathname==="/api/ai"&&req.method==="GET"){
    return {providers:aiStatus().providers.map(p=>p.label),ready:aiStatus().enabled,
      features:Object.fromEntries((roles[user.role]||[]).map(f=>[f,{label:features[f][0],...shared.aiUsage.allowance(user,f)}]))};
  }
  fail(404,"Không tìm thấy chức năng AI.");
}
