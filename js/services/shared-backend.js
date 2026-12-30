export const sharedBackend = Boolean(globalThis.document?.querySelector?.('meta[name="linguaflow-backend"]'));
export const providerName=/** @type {HTMLMetaElement|null} */(globalThis.document?.querySelector?.('meta[name="lf-ai"]'))?.content||"";
export const publicTrial = !sharedBackend && Boolean(globalThis.document?.querySelector?.('meta[name="lf-trial"]'));
export const hasWallet = sharedBackend || publicTrial;
export async function request(path, data) {
  if(publicTrial && (path==="rewards" || path.startsWith("rewards?"))) {
    const {trialWallet}=await import("./trial-wallet.js");
    return trialWallet(path,data);
  }
  let response, result;
  try {
    response = await fetch("/api/" + path, data === undefined ? {cache:"no-store"} : {
      method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(path==="coach"?{...data,provider:providerName}:data),
    });
    result = await response.json();
  } catch {
    throw Error("Chưa nhận được phản hồi máy chủ. Kiểm tra kết nối và trạng thái đã lưu trước khi thử lại.");
  }
  if (!response.ok) throw Error(result.error || "Không kết nối được kho dùng chung.");
  return result;
}

// The management screen uses the same snapshot/save interface in both modes.
export async function managementApi() {
  let state = await request("sources");
  async function refresh() { state = await request("sources"); }
  async function edit(entity, values, remove=false) {
    await request("sources/edit", {entity,values,remove});
    await refresh();
  }
  return {snapshot:()=>state, save:edit, remove:(entity,id)=>edit(entity,{id},true),
    async syncChannel(channel,sourceId) {
      const result=await request("sources/import",{channel,sourceId});
      await refresh();
      return result;
    },
  };
}

export async function courseApi(local) {
  let shared = await request("coursework");
  const tables=new Set(Object.keys(shared).filter(k=>k!=="users"));
  const snapshot=()=>({...local.snapshot(),...structuredClone(shared)});
  let pending=Promise.resolve();
  const enqueue=operation=>{
    const next=pending.then(operation);
    pending=next.catch(()=>{});
    return next;
  };
  const methods={
    ...local, snapshot,
    async save(entity,values) {
      // Tài khoản do server quản lý (chỉ admin): ghi qua /api/admin/users rồi tải lại ảnh chụp.
      if(entity==="users") {
        await request("admin/users",values);
        shared=await request("coursework");
        return;
      }
      if(!tables.has(entity)) return local.save(entity,values);
      shared=await request("coursework",{operations:[{entity,values}]});
    },
    async transaction(mutator) {
      const state=snapshot(), operations=[], localOperations=[];
      mutator(state,(entity,values)=>{
        (tables.has(entity)?operations:localOperations).push({entity,values});
        return values;
      });
      if(operations.length) shared=await request("coursework",{operations});
      if(localOperations.length) await local.transaction((_,put)=>{for(const op of localOperations) put(op.entity,op.values);});
    },
    async remove(entity,id) {
      if(tables.has(entity)) throw Error("Hãy lưu trữ học liệu để giữ lịch sử bài giao.");
      return local.remove(entity,id);
    },
  };
  return {...methods,save:(...args)=>enqueue(()=>methods.save(...args)),
    transaction:fn=>enqueue(()=>methods.transaction(fn))};
}
