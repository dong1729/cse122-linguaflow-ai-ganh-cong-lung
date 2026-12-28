const assert=require('node:assert/strict');
module.exports=async({p,visit,role,sleep,snap,errors})=>{
 await p.emulateMedia({colorScheme:"dark",reducedMotion:"reduce"});
 await p.setViewportSize({width:360,height:540});
 const failures=[];
 for(const [page,person] of [[''],['register'],['student-dashboard',7],['student-video'],['student-dictionary'],['student-flashcard'],['student-listening?lesson=plans'],['student-personal-learning#/profile'],['teacher-dashboard',5],['teacher-grading?submission=802'],['admin-dashboard',6]]){
  if(person)await role(person);
  await visit(page);
  await p.addStyleTag({content:"html{font-size:150%!important}"});
  await sleep(140);
  for(let i=0;i<4;i++)await p.keyboard.press("Tab");
  const metrics=await p.evaluate(()=>({
   overflow:document.documentElement.scrollWidth-innerWidth,
   focus:document.activeElement.tagName,
   dark:document.documentElement.dataset.surface==="dark"||document.body.classList.contains("dark")
  }));
  console.log(page,metrics);
  if(!metrics.dark||metrics.overflow>1||metrics.focus==="BODY"){
   failures.push(page);
   await snap((page||"home").replace(/\W/g,"-"));
  }
 }
 assert.deepEqual(failures,[]);assert.deepEqual(errors,[]);
}
