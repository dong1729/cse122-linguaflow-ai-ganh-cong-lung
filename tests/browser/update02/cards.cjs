const assert=require("node:assert/strict");
module.exports=async({p,ctx,base,visit,snap,q,click,sleep,role,errors,args})=>{
 if(args.includes("node")){const r=await ctx.request.post(base+'/api/auth/register',{data:{name:"Test Learner",email:"s@example.test",password:require("node:crypto").randomBytes(18).toString("hex"),level:"B1",terms:"on"}});assert.ok(r.ok(),String(r.status()))}else{await visit();await role(7)}
 p.setDefaultTimeout(4000);
 try{
 await visit("student-flashcard");await click("#flip");await click("[data-memory-link]");
 await q('[data-deck^=shared-]').waitFor();await snap("shared");await click('[data-deck^=shared-]');
 await q('#fcMode').selectOption("flip");await p.getByRole("button",{name:"Bắt đầu",exact:true}).last().click();
 await click("[data-flip]");await snap('flip');
 const first=await q('a[href*="term="]').getAttribute("href");const word=new URL(first,base).searchParams.get("term");
 await click('[data-rate="4"]');
 await p.waitForFunction(old=>document.querySelector('a[href*="term="]')?.getAttribute("href")!==old,first);
 await sleep(250);await p.reload();await click('[data-resume-cards]');
 const second=await q('a[href*="term="]').getAttribute('href');assert.notEqual(first,second);
 await click('a[href*="term="]');assert.equal(await q("#dictSearch").inputValue(),new URL(second,base).searchParams.get("term"));
 console.log("PASS shared, hard, reload, term",word);
 await q("#dictSearch").fill(word);const save=q('[data-save-word]');await save.waitFor();if(await save.isEnabled())await save.click();
 await q('[data-save-word]:disabled').waitFor();
 await p.waitForFunction(w=>LF.reviews?.decks.find(d=>d.set==="personal")?.cards.some(c=>c.word===w.toLowerCase()),word);
 const refs=await p.evaluate(w=>LF.reviews.decks.flatMap(d=>d.cards.filter(c=>c.word.toLowerCase()===w.toLowerCase()).map(c=>[d.id,c.vi,c.next,c.box])),word);
 assert.equal(refs.length>=2,true);
 const same=refs.filter(t=>t[1]===refs[0][1]);assert.ok(same.length>=2);
 assert.ok(same.every(t=>t[2]===same[0][2] && t[3]===2));
 await snap("personal");await click('[data-open-word]');await q('#dict-input').waitFor();await p.getByText('Về Hộp ghi nhớ').click();
 await click('[data-deck=shared-personal]');await q('#fcMode').waitFor();
 await visit("student-flashcard?set=personal");assert.match((await q('#flip').innerText()).toLowerCase(),new RegExp(word.toLowerCase(),"i"));await click("#flip");await snap("saved");assert.deepEqual(errors,[]);console.log("PASS L14 W07 W08");
 }catch(e){await snap("problem");console.log(p.url(),(await q("body").innerText()).slice(-320));throw e}
}
