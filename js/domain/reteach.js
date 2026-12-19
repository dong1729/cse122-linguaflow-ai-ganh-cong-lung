// Count each learner's last matching attempt once. Never export their answers.
export function classMistakes(state,teacherId,records=state.quizResults){
  const roster=new Set(state.assignments.filter(a=>a.teacherId===teacherId&&a.status==="active").flatMap(a=>a.studentIds));
  const eligible=new Set(state.users.filter(u=>u.role==="student"&&u.status==="active"&&roster.has(u.id)).map(u=>u.id));
  const output=[];
  for(const quiz of state.quizzes.filter(q=>q.ownerId===teacherId&&q.status==="active")){
    const latest=new Map();
    for(const row of records){
      if(!eligible.has(row.studentId)||row.quizId!==quiz.id||!Array.isArray(row.answers))continue;
      if(row.questionSnapshot&&JSON.stringify(row.questionSnapshot)!==JSON.stringify(quiz.questions))continue;
      if(!latest.has(row.studentId)||String(row.completedAt)>=String(latest.get(row.studentId).completedAt))latest.set(row.studentId,row);
    }
    quiz.questions.forEach((q,index)=>{
      const count=[...latest.values()].filter(r=>Number.isInteger(r.answers[index])&&r.answers[index]!==q.answer).length;
      if(count>=2)output.push({quizId:quiz.id,index,count});
    });
  }
  return output.sort((a,b)=>b.count-a.count).slice(0,8);
}
