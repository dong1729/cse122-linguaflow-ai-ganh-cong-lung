module.exports=async({p,visit,role,size,snap,q,sleep})=>{
 await visit();await visit("student-personal-learning#/profile"); console.log("new", (await q('body').innerText()).slice(0,99));await visit();await role(7);
 for(const [id,page,uid] of [['W01',''],['W05','student-dashboard'],['W06','student-video'],['W09','student-listening?lesson=plans'],['L17','student-personal-learning#/rewards'],['L18','student-personal-learning#/profile'],['W17','teacher-dashboard',5],['W21','teacher-grading?submission=802',5],['W23','admin-dashboard',6]]){
 if(uid)await role(uid);
 for(const w of [390,1105]){
 await size(w);await visit(page);await sleep(340);await snap(id+'-'+w);
 console.log(id,w,(await q('body').innerText()).replace(/\s+/g," ").slice(-54),await p.evaluate(()=>document.documentElement.scrollWidth));}
 }
}
