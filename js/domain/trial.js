export const groups={
  planner:["Lịch và tự học",1,"Xếp lịch cả tuần","clock"],
  video:["Học qua video",2,"Thêm video riêng","video"],
  listening:["Luyện nghe",1,"Kho bài theo cấp độ","headphones"],
  reading:["Đọc hiểu",1,"Đọc chuyên sâu","book"],
  speaking:["Luyện nói",1,"Lưu bài nói","mic"],
  writing:["Viết tin nhắn",1,"Lịch sử bài viết","clipboard"],
  grammar:["Ngữ pháp trực quan",2,"Ôn ngắt quãng","layers"],
  dictionary:["Từ điển",10,"Lưu nghĩa theo ngữ cảnh","search"],
  words:["Sổ từ",5,"Đồng bộ từ đã lưu","book"],
  cards:["Bộ thẻ",1,"Tạo bộ và hẹn ôn","cards"],
  chat:["Hội thoại mẫu",5,"Trợ lý AI cá nhân","sparkles"],
  pronunciation:["Phát âm",3,"Luyện theo chủ đề","mic"],
  quiz:["Trắc nghiệm",1,"Phân tích lỗi sai","checks"],
  exams:["Thi thử",1,"Lịch sử đề thi","target"],
  rewards:["Tủ đồ Lumi",1,"Ví xu cá nhân","star"],
  classroom:["Bài tập lớp",1,"Lớp và nhận xét riêng","users"]
};
export const words=[["instead","thay vào đó"],["available","có thể tham gia, rảnh"],["reschedule","đổi lịch"],["upstairs","ở tầng trên"],["library","thư viện"],["assignment","bài tập được giao"],["deadline","hạn chót"],["clarify","làm rõ"],["submit","nộp bài"],["feedback","nhận xét"]];
export const modules=Object.keys(groups);
export const pageGroup={dashboard:"planner",planner:"planner",path:"planner",focus:"planner",video:"video",listening:"listening",listen:"listening",read:"reading",reading:"reading",talk:"speaking",speak:"speaking",write:"writing",grammar:"grammar",dictionary:"dictionary",flashcard:"cards",flashcards:"cards",chat:"chat",pron:"pronunciation",pronunciation:"pronunciation",quiz:"quiz",exams:"exams",rewards:"rewards",submission:"classroom"};
export function capabilities(usage={},policy={},member=false){
  return Object.fromEntries(modules.map(k=>{
    const config=policy[k]||{}, limit=config.limit??groups[k][1];
    const used=(usage[k]||[]).length;
    const mode=config.mode||"open";
    const disabled=["off","maintenance","view"].includes(mode);
    return [k,{limit,used,mode,remaining:disabled?0:Math.max(0,limit-used),allowed:!disabled&&(member||used<limit),message:config.message||""}];
  }));
}
export function record(usage,group,unit,policy={}){
  const error=(message)=>{throw Object.assign(Error(message),{status:403})};
  if(!modules.includes(group)||!Number.isInteger(unit)||unit<0||unit>=groups[group][1] && !(group==="words"&&unit<words.length))error("Bài mẫu không khả dụng.");
  const rule=capabilities(usage,policy)[group];
  if(["off","view","maintenance"].includes(rule.mode))error(rule.message||"Tính năng đang tạm khóa.");
  const items=usage[group]??=[];
  if(!items.includes(unit)){
    if(!rule.remaining)error("Đã hết lượt thử ở mục này.");
    items.push(unit);
  }
  return usage;
}

// Only these edits may cross from a guest session to a member record.
export function updateNotebook(data,edit,policy={}){
  const fail=(status,message)=>{throw Object.assign(Error(message),{status})};
  const book=data.notebook||{rev:0};
  if(!edit||!["draft","preferences"].includes(edit.kind)||!Number.isSafeInteger(edit.rev))
    fail(400,"Thiếu thông tin bản nháp.");
  if(book.rev!==edit.rev)fail(409,"Một thẻ khác đã sửa bản nháp. Hãy sao chép câu đang viết trước khi tải lại.");
  const key=edit.kind==="draft"?"writing":"planner";
  if(!capabilities(data,policy)[key].allowed)fail(403,"Buổi học này đã đóng.");
  if(key==="writing"){
    if(typeof edit.text!=="string"||edit.text.length>600||/[\0-\x08\x0b\x0c\x0e-\x1f]/.test(edit.text))fail(400,"Hãy viết tối đa 600 ký tự.");
    book.draft=edit.text.trim();
  }else{
    if(![10,20,30,45,60].includes(edit.minutes)||!["US","GB"].includes(edit.accent))
      fail(400,"Kiểm tra lại thời lượng và giọng đọc.");
    book.preferences={minutes:edit.minutes,accent:edit.accent};
  }
  book.rev++;
  data.notebook=book;
  data.last=key;
}
