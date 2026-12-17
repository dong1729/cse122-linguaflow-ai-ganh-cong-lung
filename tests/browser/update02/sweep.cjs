module.exports=async({p,visit,role,size,snap,q,sleep,errors,fs,outfile})=>{
 const W=['','register','guest-lessons','visitor-preview','student-dashboard','student-video','student-dictionary','student-flashcard','student-listening?lesson=plans','student-reading','student-pronunciation','student-talk','student-grammar','student-quiz','student-submission','student-personal-learning','teacher-dashboard','teacher-vocab-manage','teacher-content-build','teacher-assignment','teacher-grading?submission=802','content-sources','admin-dashboard','admin-user-management','admin-config','!missing/404-test','state-gallery','lumi-gallery'];
 const L='onboard placement dashboard path listen speak pron read write chat flashcards exams grammar dictionary focus planner rewards profile'.split(' ');
 const data=[];let count=0;p.on("request",()=>count++);
 for(const [i,slug] of [...W,...L.map(x=>'student-personal-learning#/'+x)].entries()){
 const id=(i<28?'W':'L')+String(i<28?i+1:i-27).padStart(2,'0');
 if(i===4||i===27||i===28)await role(7);if(i===16)await role(5);if(i===22)await role(6);
 await size(390);count=0;await visit(slug);
 const w={},screens=['W01','W05','W06','W09','L17','L18','W17','W21','W23'].includes(id);
 for(const width of [390,320,360,430,768,1024,1105,1280,1440]){
 await size(width);await sleep(80);
 const m=await p.evaluate(()=>({overflow:document.documentElement.scrollWidth-window.innerWidth,heading:document.querySelector("main h1, h1, h2, .section-title")?.textContent.trim().slice(0,64),len:document.body.innerText.length,off:[...document.querySelectorAll("main *,#app *,body>header *")].filter(el=>el.getBoundingClientRect().right>innerWidth+3&&el.clientWidth>0).slice(0,4).map(x=>x.tagName+'.'+x.className).join('/').slice(0,140),ms:Math.round(performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd)}));
 w[width]=m;
 if((screens||m.overflow>0)&&[390,1105,320].includes(width))await snap(id+'-'+width);
 }
 const overflow=Object.keys(w).filter(x=>w[x].overflow>0);
 data.push({id,slug,url:p.url().split('/').slice(3).join('/'),w,count});
 console.log(id,w[390].heading||w[390].len,p.url().split('/').at(-1),overflow.join(','),overflow.length?w[overflow[0]].off:'');
 fs.writeFileSync(outfile+'/report.json',JSON.stringify({data,errors},null,1));
 }
 const assert=require('node:assert/strict');assert.equal(data.length,46);assert.deepEqual(errors,[]);assert.deepEqual(data.filter(d=>Object.values(d.w).some(w=>w.overflow>0)).map(d=>d.id),[]);
}
