// Public preview only. No server accounts, payments or grade data.
import { rewardEngine } from "../domain/reward-engine.js";
import { api } from "../api.js";

export async function trialWallet(path, data) {
  const student = Number(window.LF_MEMBER_USER_ID || document.documentElement.dataset.student);
  const run = () => {
    const db = api.reload();
    if (!db.users.some(u => u.id === student && u.role === "student" && u.status === "active"))
      throw Error("Hãy chọn lại hồ sơ học thử.");
    const key = "lf.preview.wallet.1." + student;
    const view = JSON.parse(localStorage.getItem(key) || "null") ||
      { entries: [], items: {}, requests: [] };
    // All writes are to an in-memory snapshot until the single atomic setItem.
    const engine = rewardEngine({
      begin() {}, rollback() {},
      commit() { localStorage.setItem(key, JSON.stringify(view)); },
      history: () => structuredClone(view.entries).reverse(),
      state: () => view.state,
      wearing: () => Object.entries(view.items).map(([slot,item]) => ({slot,item})),
      activity: () => db.progressLogs.filter(l => l.studentId === student)
        .map(l => ({payload: JSON.stringify(l), created:l.createdAt || l.date})),
      prior: (_,request) => view.requests.find(r => r.request === request),
      add(_,ref,label,amount,stamp) {
        if(view.entries.some(e => e.ref === ref)) throw Error("Giao dịch này đã ghi nhận.");
        view.entries.push({ id:view.entries.length+1,ref,label,amount,stamp });
      },
      set(_,slot,item) { view.items[slot]=item; },
      save(_,revision,data) { view.state={revision,data}; },
      remember(_,request,fingerprint,result) {
        view.requests.push({request,fingerprint,result});
        view.requests=view.requests.slice(-60);
      }
    });
    return data ? engine.act(student,data) :
      engine.snapshot(student,new URL(path,location.href).searchParams.get("before"));
  };
  return navigator.locks ? navigator.locks.request("lf-trial-wallet-"+student,run) : run();
}
