// The dashboard joins several modules. Hide just the closed ones, keeping the arrays
// present so the client cannot substitute its seed data for a missing collection.
const entityGroup = new Map(Object.entries({
  assignments:"classroom",submissions:"classroom",drafts:"classroom",
  quizzes:"quiz",quizResults:"quiz",personalWords:"words",
  vocabSets:"cards",flashcards:"cards",cardReviews:"cards",
  listeningLessons:"listening",listeningProgress:"listening",
  videoLessons:"video",videoProgress:"video",videoRecommendations:"video",
  writingPractices:"writing"
}));
const activityGroup = new Map(Object.entries({
  flashcard:"cards","writing-practice":"writing",conversation:"chat",exam:"exams",
  focus:"planner","path-checkpoint":"planner",assignment:"classroom",submission:"classroom"
}));
const groupFor=(entity,row)=>entity==="progressLogs" ? activityGroup.get(row?.kind)||row?.kind : entityGroup.get(entity);

export function visibleCoursework(data,rules){
  const visible=key=>!["maintenance","off"].includes(rules?.[key]?.mode);
  if(rules){
    for(const [key,feature] of entityGroup)if(Array.isArray(data[key])&&!visible(feature))data[key]=[];
    if(Array.isArray(data.progressLogs))data.progressLogs=data.progressLogs.filter(r=>visible(groupFor("progressLogs",r)));
  }
  return data;
}
export function checkCoursework(operations,rules){
  if(!Array.isArray(operations)||operations.some(op=>!op||typeof op.entity!=="string"))
    throw Object.assign(Error("Danh sách thay đổi không hợp lệ."),{status:400});
  for(const {entity,values} of operations){
    const key=groupFor(entity,values);
    const rule=Object.hasOwn(rules,key)?rules[key]:null;
    if(rule&&!rule.allowed)throw Object.assign(Error(rule.message||
      (rule.mode==="view"?"Tính năng chỉ cho phép xem.":"Tính năng tạm đóng.")),{status:403});
  }
}
