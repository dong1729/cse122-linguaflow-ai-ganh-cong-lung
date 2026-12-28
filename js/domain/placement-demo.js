// Pure scoring logic shared by SQLite and the isolated browser demonstration.
// The server never serialises a working paper or its key to an applicant.
export const levels=["A1","A2","B1","B2","C1","C2"];
const invalid=message=>{throw Object.assign(Error(message),{status:409})};
const shuffle=items=>{
  const result=[...items];
  for(let i=result.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [result[i],result[j]]=[result[j],result[i]];
  }
  return result;
};
function append(a,items){
  for(const item of items){
    const order=shuffle([0,1,2]);
    a.paper.push({...item,options:order.map(i=>item.options[i]),answer:order.indexOf(item.answer),
      rationale:order.map(i=>item.rationale[i])});
  }
}
export function begin(bank,short=false){
  const a={id:crypto.randomUUID(),version:"pilot-1",paper:[],answers:[],branch:[],short,created:Date.now()};
  append(a,bank.filter(q=>q.pool==="entry"));
  if(!a.paper.length)invalid("Chưa đủ học liệu để đánh giá.");
  a.short ||= a.paper.length<6;
  return a;
}
export function display(a){
  const q=a.paper[a.answers.length];
  if(a.result)return {id:a.id,result:a.result};
  const step=a.answers.length;
  const question=q && {id:q.id,skill:q.skill,prompt:q.prompt,passage:q.passage,options:q.options,track:q.track};
  return {id:a.id,step,total:a.short?a.paper.length:Math.max(18,a.paper.length),question,short:a.short,probe:step>=18};
}
function measure(a,match){
  let correct=0,total=0,missing=0;
  a.paper.forEach((q,i)=>{
    if(!match(q))return;
    if(a.answers[i]==null)missing++;
    else {total++;if(a.answers[i]===q.answer)correct++;}
  });
  return {correct,total,missing};
}
const route=a=>measure(a,q=>q.pool==="entry");
const rank=(a,l)=>measure(a,q=>q.pool==="branch"&&q.level===l);
function inconsistent(a){
  const [low,high]=a.branch.map(l=>rank(a,l));
  return low.correct<4 || high.correct-low.correct>=2;
}
export function choose(a,data,bank){
  const i=a.answers.length,q=a.paper[i];
  if(!q || a.result || data.question!==q.id)invalid("Câu đã thay đổi. Tải lại để tiếp tục đúng vị trí.");
  if(!(data.choice===null && q.track) && (!Number.isInteger(data.choice)||data.choice<0||data.choice>=q.options.length))
    invalid("Chọn một phương án trước khi tiếp tục.");
  a.answers.push(data.choice);
  if(a.short)return;
  if(i===5){
    const score=route(a).correct;
    const k=score<3?0:score<5?2:4;
    a.branch=levels.slice(k,k+2);
    const rows=bank.filter(q=>q.pool==="branch"&&a.branch.includes(q.level));
    if(a.branch.some(l=>rows.filter(q=>q.level===l).length!==6)){a.short=true;return}
    append(a,rows);
  }
  if(i===17 && a.branch[0]!=="A1" && inconsistent(a)){
    const prev=levels[levels.indexOf(a.branch[0])-1];
    const items=bank.filter(q=>q.pool==="branch"&&q.level===prev);
    if(items.length>=6){
      a.probe=prev;
      append(a,[items[0],items[2],items[3],items[4]].map(q=>({...q,pool:"probe"})));
    }else a.missingProbe=true;
  }
}
export function finish(a){
  if(a.result)return a.result;
  if(a.answers.length!==a.paper.length)invalid("Còn câu chưa làm. Tiếp tục bài trước khi nộp.");
  const skills=Object.fromEntries(["language","reading","listening"].map(s=>[s,measure(a,q=>q.skill===s)]));
  const reasons=[],evidence=[],needs=[];
  let level=a.branch[0]||"A1";
  if(a.short){
    reasons.push("Bài mẫu ngắn chỉ để định hướng, chưa đủ câu phân loại.");
    level=route(a).correct>=5?"B2":route(a).correct>=3?"B1":"A1";
  }else{
    const [low,high]=a.branch.map(l=>rank(a,l));
    if(inconsistent(a)){
      reasons.push("Điểm nền tảng thấp hoặc hai bậc chênh lệch bất thường.");
      if(a.probe){
        const p=measure(a,q=>q.pool==="probe");
        reasons.push("Thăm dò "+a.probe+" · "+p.correct+"/"+p.total+" câu đã đo.");
        level=p.correct>=3?a.probe:levels[Math.max(0,levels.indexOf(a.probe)-1)];
      }else if(a.missingProbe)reasons.push("Thiếu câu thăm dò.");
    }else if(high.correct>=5)level=a.branch[1];
    if(low.correct===4||[4,5].includes(high.correct)||level==="C2")reasons.push("Điểm sát ngưỡng hoặc ở bậc cao nhất.");
  }
  if(skills.listening.missing)reasons.push("Phần nghe chưa đo đủ, không tính câu bị lỗi thiết bị vào số sai.");
  a.paper.forEach((q,i)=>{
    if(a.answers[i]==null)return;
    const ok=a.answers[i]===q.answer;
    (ok?evidence:needs).push({goal:q.goal,id:q.id,reason:q.rationale[a.answers[i]]});
  });
  const focus=needs.at(-1)?.goal||"Vận dụng vào một cuộc hội thoại mới";
  return a.result={version:a.version,level,skills,branch:a.branch,verify:!!reasons.length,reasons,
    evidence:evidence.slice(-2),focus,plan:["Ôn cách dùng từ trong một câu ngắn","Đọc lịch học, tìm hai chi tiết","Nghe một thông báo và chép giờ hẹn",focus,"Kể lại kế hoạch bằng lời của bạn","Viết tin nhắn xác nhận lịch","Làm lại với một ngữ cảnh mới"]};
}
