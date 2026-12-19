const assert=require("node:assert/strict");
module.exports=async({b,ctx,admin,invite,base,errors})=>{
 const learner=await b.newContext();
 const get=async path=>(await learner.request.get(base+path)).json();
 const write=async operations=>(await learner.request.post(base+"/api/coursework",{data:{operations}})).status();
 try{
  const data={email:"gate@example.test",name:"Hà An",password:require("crypto").randomUUID(),level:"A2",invite};
  assert.ok((await learner.request.post(base+"/api/auth/register",{data})).ok());
  assert.ok((await ctx.request.post(base+"/api/auth/login",{data:admin})).ok());
  const studentId=(await get("/api/auth/session")).user.id;
  const apply=async(module,mode)=>{
   const r=await ctx.request.post(base+"/api/admin/features",{data:{scope:"*",module,mode,limit:1,message:""}});
   assert.equal(r.status(),200);
  };
  const draft={entity:"writingPractices",values:{studentId,promptId:"daily",draftText:"Before"}};
  const word={entity:"personalWords",values:{studentId,word:"instead"}};
  assert.equal(await write([draft]),200);
  await apply("writing","view");
  draft.values.draftText="After";
  assert.equal(await write([word,draft]),403);
  const view=await get("/api/coursework");
  assert.equal(view.writingPractices[0].draftText,"Before");assert.equal(view.personalWords.length,0);
  assert.equal(await write([word]),200);
  assert.equal(await write([{entity:"progressLogs",values:{studentId,kind:"writing-practice",date:"2026-12-16"}}]),403);
  await apply("writing","maintenance");
  assert.deepEqual((await get("/api/coursework")).writingPractices,[]);
  await apply("cards","off");
  for(const path of ["/api/catalog","/api/coursework","/assets/data/db.json"])assert.deepEqual((await get(path)).vocabSets,[],path);
  const root=await learner.request.get(base+"/db.json");
  if(root.status()!==404)assert.deepEqual((await root.json()).vocabSets,[]);
  await apply("cards","inherit");await apply("writing","inherit");
  const after=await get("/api/coursework");
  assert.equal(after.writingPractices[0].draftText,"Before");assert.ok(after.vocabSets.length);
  assert.deepEqual(errors,[]);console.log("Coursework restrictions, atomic changes and restore OK");
 }finally{await learner.close()}
};
