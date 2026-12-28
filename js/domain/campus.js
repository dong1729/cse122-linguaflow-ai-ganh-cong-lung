// Original practice material. The university labels identify format references only.
/** @typedef {[string,string,string,string,string,string]} QuizRow */
/** @type {Array<[string,string,string,...QuizRow[]]>} */
const grammar = [
  ["A2", "Danh từ đếm được và không đếm được", "Dùng many với danh từ đếm được số nhiều, much với danh từ không đếm được.",
    ["How ___ luggage can I bring?", "much", "many", "few", "several", "Luggage là danh từ không đếm được."],
    ["How ___ chairs do we need?", "many", "much", "little", "any", "Chairs là danh từ đếm được số nhiều."]],
  ["A2", "So sánh hơn và nhất", "Tính từ ngắn thường thêm -er khi so sánh hai đối tượng và -est khi chọn một trong cả nhóm.",
    ["This route is ___ than the old one.", "shorter", "shortest", "short", "the shortest", "Than báo hiệu so sánh hơn."],
    ["Of all five rooms, this is the ___.", "largest", "larger", "large", "most large", "So sánh cả năm phòng nên dùng the largest."]],
  ["B1", "Điều kiện loại hai", "Dùng if + quá khứ đơn, would + động từ nguyên mẫu cho giả định trái với hiện tại.",
    ["If I ___ a bike, I would ride to campus.", "had", "have", "will have", "would have", "Had diễn tả giả định trong mệnh đề if."],
    ["If the lab were open now, we ___ the samples.", "would test", "will test", "tested", "testing", "Kết quả giả định dùng would test."]],
  ["B1", "Hiện tại hoàn thành với since và for", "Since chỉ mốc bắt đầu. For chỉ khoảng thời gian.",
    ["We have lived here ___ September.", "since", "for", "during", "until", "September là mốc bắt đầu."],
    ["She has worked here ___ six months.", "for", "since", "at", "from", "Six months là khoảng thời gian."]],
  ["B2", "Mệnh đề quan hệ rút gọn", "Dùng V-ing cho nghĩa chủ động, phân từ quá khứ cho nghĩa bị động.",
    ["Students ___ for a grant must attach a budget.", "applying", "applied", "apply", "are applying", "Students who are applying được rút gọn thành students applying."],
    ["The samples ___ yesterday are still frozen.", "collected", "collecting", "collect", "were collected", "Samples were collected mang nghĩa bị động. Mệnh đề chính đã có are."]],
  ["B2", "Động từ theo sau bởi V-ing", "Sau avoid và giới từ to trong look forward to, dùng danh động từ.",
    ["We avoided ___ the results too early.", "publishing", "to publish", "publish", "published", "Avoid đi với V-ing."],
    ["I look forward to ___ your proposal.", "reading", "read", "have read", "be reading", "To ở đây là giới từ nên theo sau là reading."]],
  ["C1", "Đảo ngữ với trạng từ phủ định", "Khi rarely hoặc never đứng đầu câu để nhấn mạnh, đặt trợ động từ trước chủ ngữ.",
    ["Rarely ___ such clear evidence.", "have we seen", "we have seen", "we saw", "have seen we", "Rarely đứng đầu nên have đứng trước we."],
    ["Never before ___ so quickly.", "had the team responded", "the team had responded", "the team responded", "responded the team had", "Never before kéo had lên trước chủ ngữ."]],
  ["C1", "Điều kiện quá khứ và hỗn hợp", "If + had + phân từ quá khứ có thể dẫn tới kết quả trong quá khứ hoặc ở hiện tại.",
    ["If we had backed up the file, we ___ it yesterday.", "would have recovered", "would recover", "will recover", "recover", "Yesterday đặt kết quả giả định trong quá khứ."],
    ["Had I accepted that post, I ___ abroad now.", "would be living", "will live", "had lived", "am living", "Had I accepted tương đương If I had accepted. Now chỉ hệ quả hiện tại."]],
];

/** @type {Array<[string,string,string,string,...QuizRow[]]>} */
const papers = [
  ["ULIS – ĐHQGHN", "B1", "A quieter library",
    "Last term, students asked for longer library hours. Instead of keeping the entire building open, the library tested a smaller evening service. From Monday to Thursday, students could use the ground floor until ten. The upper floors closed at seven as usual. Attendance doubled during exams, but most visitors came to work alone. The library will therefore replace two group tables with individual desks. It will keep the same opening hours next term.",
    ["What was the purpose of the trial?", "To offer later access", "To hire tutors", "To shorten exams", "To close the library", "Dịch vụ buổi tối đáp ứng yêu cầu mở cửa lâu hơn."],
    ["Where could students study at nine on Tuesday?", "On the ground floor", "On every floor", "On the top floor", "Nowhere", "Tầng trệt mở đến 10 giờ tối từ thứ Hai đến thứ Năm."],
    ["What doubled during exams?", "Visitor numbers", "Opening hours", "Staff numbers", "Fees", "Attendance chỉ số người tới thư viện."],
    ["Why add individual desks?", "Most visitors studied alone", "The building was smaller", "Exams were cancelled", "Groups requested more space", "Phần lớn khách đến học một mình."],
    ["What will stay the same?", "The opening hours", "All the tables", "The exam timetable", "Visitor numbers", "Câu cuối xác nhận giữ giờ mở cửa."]],
  ["ULIS – ĐHQGHN", "B2", "The missing respondents",
    "A survey suggested that nearly all students preferred recorded lectures. However, the invitation appeared only on the recording platform. A second survey, distributed in compulsory seminars, found that just over half preferred recordings. The researchers did not conclude that opinions had changed. Instead, they argued that the first method had disproportionately reached students who already used recordings. They recommended combining several recruitment channels in future studies.",
    ["What did the first survey suggest?", "Strong support for recordings", "A dislike of seminars", "Low attendance", "A shortage of lecturers", "Nearly all cho thấy sự ủng hộ rất cao."],
    ["How was the second survey distributed?", "In compulsory seminars", "On the platform", "By phone", "At a festival", "Đợt hai được phát trong các buổi học bắt buộc."],
    ["What does they refer to?", "The researchers", "The seminars", "The students", "The recordings", "They tiếp nối chủ ngữ the researchers."],
    ["What best explains the gap?", "Different groups were reached", "Opinions certainly changed", "A computer failed", "Lectures became longer", "Kênh tuyển người trả lời ảnh hưởng đến mẫu."],
    ["Which change would the authors support?", "Using several channels", "Surveying only heavy users", "Removing seminars", "Ignoring the second survey", "Câu cuối khuyến nghị kết hợp nhiều kênh."]],
  ["USSH – ĐHQGHN", "B1", "A neighbourhood archive",
    "History students interviewed retired shopkeepers for a digital archive. Each guest received a copy of the recording and could remove any part before publication. Several guests asked to keep family names private. The students replaced those names with initials. Although the interviews are now online, the original photographs can only be viewed at the local museum because their owners have not agreed to online publication.",
    ["Who gave interviews?", "Retired shopkeepers", "Museum guards", "Schoolchildren", "Tourists", "Shopkeepers là những người được phỏng vấn."],
    ["What could guests do before publication?", "Remove sections", "Sell the museum", "Grade the students", "Charge admission", "Khách có quyền bỏ một phần bản thu."],
    ["Why were initials used?", "To protect privacy", "To save paper", "To show dates", "To mark locations", "Một số khách muốn giữ kín tên gia đình."],
    ["Where are the original photos available?", "At the museum", "On the website", "At a shop", "In a textbook", "Ảnh gốc chỉ xem được tại bảo tàng."],
    ["What prevents online display of the photos?", "Missing permission", "A broken camera", "A lack of space", "Poor resolution", "Chủ ảnh chưa đồng ý đăng trực tuyến."]],
  ["USSH – ĐHQGHN", "B2", "Who uses the park?",
    "When a city installed benches in a park, weekday visits rose by a third. Officials credited the new seating. A student team pointed out that a nearby bus stop had opened in the same week. To separate the two effects, the team compared the park with another that had gained a bus stop but no benches. Visits rose at both sites, though the increase was larger at the first. The team described its findings as suggestive rather than conclusive.",
    ["What did officials credit?", "The benches", "The weather", "A festival", "A survey", "Officials quy mức tăng cho chỗ ngồi mới."],
    ["What else changed that week?", "A bus stop opened", "The park closed", "Fares doubled", "Trees were removed", "Điểm dừng xe buýt mở cùng tuần."],
    ["Why compare two parks?", "To distinguish two effects", "To measure ticket prices", "To choose a bus route", "To count benches", "Separate the two effects nêu mục đích so sánh."],
    ["Where was the increase larger?", "At the first park", "At the second park", "It was equal", "Neither park saw an increase", "The first chỉ công viên có thêm ghế."],
    ["How certain was the team?", "Cautious about causation", "Completely certain", "Sure benches had no effect", "Certain the data were false", "Suggestive cho thấy có dấu hiệu nhưng chưa đủ kết luận."]],
];

// One comprehension check for each short recording, with the supporting sentence.
const comprehension = [
  ["What should the borrower show?", "A code on a phone", "A paper receipt", "A passport", 2],
  ["Where can the visitor sit?", "By the window", "In the friend's seat", "Near the door", 2],
  ["How much bread does the speaker want?", "A small piece", "A whole loaf", "None", 2],
  ["Why contact the tutor?", "They may miss class", "They need a bus ticket", "They want to change courses", 1],
  ["Where should visitors turn after going upstairs?", "Left", "Right", "Back downstairs", 2],
  ["What is the listener asked to check?", "The figures", "The introduction", "The deadline", 1],
  ["How could the writer strengthen the argument?", "Include a recent example", "Remove the second paragraph", "Rewrite the title", 2],
  ["What happens if a participant leaves the study?", "Their grade stays unaffected", "They lose marks", "They must repeat the course", 2],
  ["What is due by midday?", "An updated draft", "A request for more time", "A copy of the guidelines", 2],
  ["Why should readers be cautious?", "The sample was very small", "The results were lost", "The study has not begun", 1],
  ["Why has the committee delayed its decision?", "Some costs need explaining", "The proposal arrived late", "The budget has been rejected", 1],
  ["What remains unclear?", "The environmental effects", "The need for consultation", "The topic of the debate", 1],
];

const shorts = [
  ["A2","Library card","I left my card at home.","Can I use my phone instead?","Yes, just show me the code."],
  ["A2","A seat by the window","Is this seat free?","My friend is sitting here.","There is another seat by the window."],
  ["A2","Lunch on campus","The soup is still hot.","Would you like some bread?","Just a small piece, please."],
  ["B1","A delayed bus","The bus is running late.","We might miss the first lecture.","Let's send our tutor a message."],
  ["B1","A room change","The seminar has moved upstairs.","Take the stairs beside the lift.","The room is on your left."],
  ["B1","A group project","I'll write the introduction.","Could you check the figures?","We should finish before Friday."],
  ["B2","Feedback on a draft","Your argument is easy to follow.","The second paragraph needs stronger evidence.","Try adding a recent example."],
  ["B2","Research ethics","Participation is entirely voluntary.","You may withdraw at any time.","Your decision will not affect your grade."],
  ["B2","A missed deadline","I misunderstood the submission guidelines.","Would you consider a short extension?","Please upload the revised draft by noon."],
  ["C1","Interpreting results","The results appear promising at first glance.","However, the sample was unusually small.","We should interpret the findings with caution."],
  ["C1","A funding decision","The committee has postponed its decision.","Several budget estimates require clarification.","A revised proposal is due next week."],
  ["C1","A policy debate","The proposal could reduce commuting costs.","Its environmental impact remains uncertain.","Further consultation is therefore essential."],
];

function question([question, correct, b, c, d, reason], index, skill_tag) {
  const options = [correct,b,c,d];
  const answer = (index * 3 + 1) % 4;
  options.unshift(...options.splice(4-answer));
  return { id:index+1, question, options, answer, skill_tag, explain:reason,
    explain_correct:reason, optionExplanations:options.map((choice,i)=>i===answer?reason:`“${choice}” chưa phù hợp. ${reason}`) };
}

const common = {source:"campus-v1", isDemo:true, status:"active"};
export function addCampus(db) {
  if (db.campusVersion === 1) return db;
  function add(table, row) {
    const id = Math.max(0,...db[table].map(item=>item.id))+1;
    db[table].push({...common,...row,id});
  }
  for (const level of ["A2","B1","B2","C1"]) {
    const units = grammar.filter(unit=>unit[0]===level);
    const items = units.flatMap(([, , , ...questions])=>questions);
    add("quizzes",{title:`Ngữ pháp ${level} · ${units.map(u=>u[1]).join(" / ")}`,level,
      category:"grammar",primarySkill:"grammar",questions:items.map((q,i)=>question(q,i,"grammar"))});
  }
  for (const [school,level,title,reading_text,...items] of papers) {
    add("quizzes",{school,level,title:`${school} · VSTEP mô phỏng · ${title}`,reading_text,
      category:"reading_comprehension",primarySkill:"reading",questions:items.map((q,i)=>question(q,i,"reading"))});
  }
  for (const [index,[level,title,...sentences]] of shorts.entries()) {
    const [prompt,correct,b,c,evidence]=comprehension[index];
    const choices=[b,c];
    const answer=[1,2,0,2,1,0,1,0,2,0,2,1][index];
    choices.splice(answer,0,correct);
    const check={prompt,choices,answer,evidence:sentences[evidence]};
    const transcript=sentences.join(" ");
    add("listeningLessons",{title,level,check,transcript,sentences,script_text:transcript,
      duration_sec:Math.ceil(transcript.split(/\s+/).length*60/130),duration_is_estimate:true,
      audioMode:"speech-synthesis",audioUrl:"",
      transcript_segments:sentences.map((text,i)=>({id:i+1,text})),
      questions:sentences.map((sentence,i)=>{
        const answer=sentence.match(/[a-z]+(?=[.!?]$)/i)[0];
        return {id:i+1,prompt:sentence.replace(/\b[a-z]+(?=[.!?]$)/i,"_____"),answer,explain:sentence};
      })});
  }
  db.campusVersion=1;
  return db;
}

export function campusTopics(db) {
  return grammar.flatMap(([level,title,summary,...items],i)=>{
    const quiz=db.quizzes.find(q=>q.source==="campus-v1"&&q.category==="grammar"&&q.level===level&&q.status==="active");
    if(!quiz)return [];
    const questions=quiz.questions.slice(i%2*2,i%2*2+2);
    return [{id:7601+i,level,title,focus:summary,summary,rules:items.map(item=>item[5]),
      examples:items.map(([sentence,answer])=>sentence.replace("___",answer)),
      refs:questions.map(q=>({quizId:quiz.id,questionId:q.id}))}];
  });
}
