const assert=require("node:assert/strict");
module.exports=async({p,q,visit,snap,click,sleep,errors,role})=>{
 await visit();await role(7);
 const go=s=>visit("student-personal-learning#/"+s),read=k=>p.evaluate(k=>LF.drafts.read(k),k);
 await go('onboard');await q('#obName').fill('Phương Anh');await p.reload();await q('#obName').waitFor();assert.equal(await q('#obName').inputValue(),'Phương Anh');console.log("PASS onboard");
 await go("placement");assert.equal(await p.evaluate(()=>Array.from({length:11},(_,i)=>LF.data.placement.levelFor(i)).join(',')),'A1,A1,A1,A2,A2,B1,B1,B2,B2,C1,C2');
 await click('[data-act=start]');await click('[data-act=flag]');await click('[data-act=option]');await click('[data-act=next]');let d=await read("placement");await p.reload();await q('#plTimer').waitFor();assert.deepEqual(await read("placement"),d);await snap("placement");console.log("PASS placement");
 await go("exams");await click('[data-exam]');await click('[data-answer]');await click('[data-mark]');await click('[data-next-q]');d=await read('exam');await p.reload();await q('#examTimer').waitFor();assert.deepEqual(await read("exam"),d);await snap("exam");
 await p.evaluate(()=>LF.drafts.save('exam',{...LF.drafts.read('exam'),deadline:LF.drafts.now()+260}));await p.reload();await q('[data-exam-retry]').waitFor();assert.equal(await read('exam'),null);assert.equal(await read('exam-done'),d.attempt);await snap('exam-result');console.log("PASS exam");
 await go("focus");await click('[data-preset="5"]');await click('[data-timer-start]');d=await read('focus');await sleep(1100);await p.reload();await q('[data-timer-start]').waitFor();assert.equal((await read("focus")).deadline,d.deadline);await sleep(1150);await click('[data-timer-start]');d=await read('focus');assert(!d.running&&d.remaining<300);await p.reload();await q('[data-timer-start]').waitFor();assert.deepEqual(d,await read('focus'));await snap('focus');console.log("PASS focus");assert.deepEqual(errors,[]);
}
