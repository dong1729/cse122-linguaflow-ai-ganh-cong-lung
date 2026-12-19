const assert=require("node:assert/strict");
module.exports=async({visit,role,p,ctx,base,click,snap,q,errors,size,sleep,args,admin,invite})=>{
 const native=["student-dashboard","student-video","student-listening","student-talk","student-pronunciation","student-reading","student-flashcard","student-dictionary","student-grammar","student-quiz","student-submission"];
 const member="path planner listen speak pron read write chat flashcards exams grammar dictionary focus rewards profile".split(" ");
 const teacher="teacher-dashboard teacher-vocab-manage teacher-content-build teacher-assignment teacher-grading content-sources".split(" ");
 const staff="admin-dashboard admin-user-management admin-config".split(" ");
 const full=args.includes("all");
 await size(1280);
 if(args.includes("node")){
  const data={email:"testview@example.test",name:"Bảo An",level:"B1",password:require("node:crypto").randomUUID(),invite};
  assert.ok((await ctx.request.post(base+"/api/auth/register",{data})).ok());
 }else{await visit();await role(7)}
 for(const slug of [...(full?native:[]),...member,...(full&&!args.includes("node")?[...teacher,...staff]:[])]){
  if(slug===teacher[0])await role(5);if(slug===staff[0])await role(6);
  await visit(member.includes(slug)?"student-personal-learning#/"+slug:slug);
  if(!member.includes(slug))await q("#content .lumi-banner").waitFor();
  const details=await p.evaluate(()=>{
   const v=document.querySelector("#view,#content");
   return [document.body.dataset.view,!!v?.querySelector(".lumi-banner"),[...new Set([...(v?.querySelectorAll("[class]")||[])].filter(x=>!x.closest('.lumi-stage')).map(x=>x.classList[0]).filter(x=>!!x))].slice(0,28).join(" ")];
  });
  console.log(slug,...details);await snap(slug);
  if(args.includes("help")&&member.includes(slug)){
   await q(".lf-help").waitFor();await click(".lf-help");await q(".lf-guide[open]").waitFor();
   await snap(slug+"-guide");await click(".lf-guide #skip");await q(".lf-guide").waitFor({state:"detached"});
   await size(320);await sleep(150);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),slug);
   await size(1280);
  }
 }
 assert.deepEqual(errors,[]);
};
