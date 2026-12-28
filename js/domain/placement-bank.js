// Original pilot material. Each row lists the key, two distractors and their rationale.
// Only the server and the explicitly local preview read this module.
export const placementBank=[];
export const placementLines={test:"The next train leaves at ten. Can you hear this announcement?"};

const text=(id,pool,level,skill,goal,passage,prompt,key,wrong,why,other,because,evidence)=>{
  const audio=skill==="listening";
  if(audio)placementLines[id]=passage;
  placementBank.push({
    id,pool,version:1,level,skill,goal,
    source:"LinguaFlow · Ngân hàng đầu vào thử nghiệm 01 · Nội dung gốc",
    passage:audio?"":passage,track:audio?id:null,prompt,
    options:[key,wrong,other],answer:0,evidence,rationale:[evidence,why,because]
  });
};
const language=(id,pool,level,goal,prompt,...args)=>text(id,pool,level,"language",goal,"",prompt,...args);
const reading=(id,pool,level,...args)=>text(id,pool,level,"reading",...args);
const listening=(id,pool,level,...args)=>text(id,pool,level,"listening",...args);

// Orientation. The score here selects a route, never a certificate level.
language("o1","entry","A1","Nói về giờ mở cửa","The library ___ at nine every day.",
  "opens","open","Chủ ngữ số ít cần đuôi -s.","opening","Thiếu động từ chia thì.","Every day cho biết đây là lịch thường lệ, library là số ít.");
language("o2","entry","B1","Diễn tả kế hoạch giả định","If I lived closer to campus, I ___ there instead of taking the bus.",
  "would walk","walked","Đây là hệ quả giả định, không phải sự việc đã xảy ra.","will walk","Will không đi với giả định trái hiện tại này.","Lived nêu giả định ở hiện tại nên dùng would walk cho kết quả.");
reading("o3","entry","A2","Xác định nơi gặp sau khi đổi lịch","Studio B is closed for painting. The art group will meet in the garden today. Next week we return to B.",
  "Where is today's art meeting?","In the garden","In studio B","Studio B đóng cửa hôm nay.","In the paint shop","Painting chỉ lý do đóng cửa.","Today đi cùng meet in the garden.");
reading("o4","entry","B2","Phân biệt con số và nhận định","The reading club doubled its membership after switching to evenings. Yet attendance per meeting hardly changed. The organisers are asking new members why.",
  "What puzzles the organisers?","More members have not meant fuller meetings.","The club lost most of its members.","Số người đăng ký đã tăng gấp đôi.","Evening meetings had to be cancelled.","Không có thông tin buổi họp bị hủy.","Membership tăng nhưng attendance gần như giữ nguyên.");
listening("o5","entry","A2","Nghe thời điểm đã sửa","Let's meet at six. Actually, my bus gets in at six, so make that six thirty. See you outside the cafe.",
  "When will they meet?","At 6:30","At 6:00","Đây là giờ xe đến.","At 7:30","Người nói không nhắc bảy giờ.","Make that six thirty điều chỉnh giờ hẹn.");
listening("o6","entry","B2","Suy ra ý định qua lời nhắn","I was going to print the slides, but the room has a screen after all. Could you bring a cable instead? I've got the laptop.",
  "What does the speaker want the listener to bring?","A cable","The laptop","Người nói đã có máy tính.","Printed slides","Kế hoạch in đã thay đổi.","Instead báo hiệu yêu cầu mới là mang dây nối.");

// Two items per skill and level.
language("a11","branch","A1","Giới thiệu người thân","This is Anna. ___ is my sister.",
  "She","He","Sister chỉ chị hoặc em gái.","They are","Câu đã có is.","She thay cho Anna và kết hợp với is.");
language("a12","branch","A1","Hỏi số lượng đồ vật","How ___ chairs are in the room?",
  "many","much","Chairs là danh từ đếm được.","old","Old hỏi tuổi, không hỏi số lượng.","How many đi với danh từ đếm được số nhiều.");
reading("a13","branch","A1","Đọc giờ đóng cửa","North Pool • Monday to Friday • 8 a.m. to 5 p.m.",
  "When does the pool close on Friday?","At 5 p.m.","At 8 a.m.","Đây là giờ mở cửa.","At 8 p.m.","Bảng ghi a.m. ở số 8.","Khung giờ kết thúc ở 5 p.m.");
reading("a14","branch","A1","Đọc hướng dẫn đơn giản","Please leave your shoes by the door. Bring your bag inside.",
  "What stays by the door?","Your shoes","Your bag","Túi mang theo vào trong.","Your coat","Bảng không nhắc áo khoác.","Leave your shoes chỉ rõ đồ cần để lại.");
listening("a15","branch","A1","Nghe tên màu","Can I have that red pen, please? Not the blue one. The red one.",
  "What colour pen does the speaker want?","Red","Blue","Người nói phủ định blue.","Green","Green không được nhắc tới.","The red one nhắc lại yêu cầu.");
listening("a16","branch","A1","Nghe số lượng khi mua đồ","Two apples and one orange, please. That's all.",
  "How many apples does the customer want?","Two","One","One là số quả cam.","Three","Đây là tổng số quả.","Two đứng trước apples.");
language("a21","branch","A2","So sánh hai tuyến đường","The river path is ___ than the main road.",
  "quieter","quietest","Quietest dùng cho so sánh nhất.","quietly","Cần tính từ sau is.","Than báo hiệu so sánh hơn.");
language("a22","branch","A2","Kể việc hoàn tất hôm qua","We ___ a new cafe yesterday.",
  "found","find","Yesterday chỉ quá khứ.","finding","Thiếu động từ chia thì.","Found là dạng quá khứ của find.");
reading("a23","branch","A2","Đọc điều kiện mượn sách","Bring your student card to borrow a book. You can read in the library without a card.",
  "When do students need a card?","To take a book home","To sit and read","Đọc tại chỗ không cần thẻ.","To enter the building","Thẻ chỉ gắn với việc mượn.","Borrow a book là mượn mang về.");
reading("a24","branch","A2","Xác định lý do thay đổi","We usually play on the grass. It rained all night, so today's game will be in the gym.",
  "Why are they playing indoors?","The grass is wet.","The gym is closed.","Họ sẽ dùng nhà thể thao.","They always play inside.","Usually play on the grass cho biết điều ngược lại.","Mưa suốt đêm là lý do đổi sân.");
listening("a25","branch","A2","Nghe chỉ đường","Walk past the bank and turn left at the bakery. The bookshop is on your right.",
  "Where should you turn left?","At the bakery","At the bank","Đi qua ngân hàng trước.","At the bookshop","Hiệu sách là đích đến.","Turn left at the bakery chỉ điểm rẽ.");
listening("a26","branch","A2","Nghe việc cần làm trước","Please wash the cups before you set the table. I'll make the tea.",
  "What should the listener do first?","Wash the cups","Make the tea","Người nói sẽ pha trà.","Set the table","Việc này sau rửa cốc.","Before cho biết thứ tự công việc.");
language("b11","branch","B1","Diễn tả trải nghiệm còn tiếp diễn","Mai still works here. She ___ on this team since May.",
  "has been","was","Was gợi giai đoạn đã kết thúc.","is being","Không diễn đạt khoảng thời gian từ tháng 5 đến nay.","Since May và still works nối quá khứ với hiện tại.");
language("b12","branch","B1","Xin phép một cách lịch sự","Would you mind ___ the window for a moment?",
  "opening","to open","Mind không nhận to-infinitive trong lời đề nghị này.","opened","Không dùng quá khứ sau mind.","Would you mind đi với động từ dạng -ing.");
reading("b13","branch","B1","Theo dõi trình tự sự kiện","I booked a ticket before asking Sam to join me. By the time he replied, the show had sold out. I decided to go alone.",
  "What happened before Sam replied?","All tickets were sold.","They went to the show.","Người kể quyết định đi một mình sau đó.","Sam bought a ticket.","Sam không kịp mua vé.","Had sold out cho biết việc hết vé đã xảy ra trước.");
reading("b14","branch","B1","Đọc mục đích của thông báo","Some classmates cannot stay late. Please record the last ten minutes of tomorrow's workshop and share the file with them.",
  "Why is a recording needed?","To help people who leave early","To cancel the workshop","Buổi học vẫn diễn ra.","To advertise a new class","Chỉ gửi cho bạn cùng lớp.","Cannot stay late giải thích vì sao cần ghi phần cuối.");
listening("b15","branch","B1","Nghe điều kiện khi nhận hàng","Your order is ready. If you collect it yourself, show us the message on your phone. A friend will need the order number and their own photo ID.",
  "What does a friend need to bring?","The order number and identification","Only a phone","Thông báo trên điện thoại dành cho chủ đơn.","A copy of your ID","Họ cần giấy tờ của chính mình.","Their own photo ID là giấy tờ của người nhận thay.");
listening("b16","branch","B1","Nhận ra đề nghị thay thế","The bus is cheap, but the last one leaves before the film ends. Why don't we share a taxi home?",
  "What does the speaker suggest?","Splitting a taxi fare","Leaving the film early","Đây không phải đề nghị cuối.","Taking a later bus","Chuyến cuối rời đi trước khi phim hết.","Why don't we share a taxi là lời đề nghị cùng đi.");
language("b21","branch","B2","Phân biệt khả năng và sự chắc chắn","I haven't checked the figures, so the total ___ be wrong. Let's verify it.",
  "might","must definitely","Chưa kiểm tra nên thiếu bằng chứng khẳng định.","cannot possibly","Đây là phủ định tuyệt đối trong khi người nói còn ngờ vực.","Might giữ sắc thái chưa chắc chắn.");
language("b22","branch","B2","Nối hai ý tương phản","___ a limited budget, the team produced a convincing prototype.",
  "Despite","Although","Although thường mở một mệnh đề.","Nevertheless","Trạng từ này không trực tiếp nhận cụm danh từ.","Despite đứng trước cụm danh từ a limited budget.");
reading("b23","branch","B2","Nhận biết giới hạn của khảo sát","Nine in ten respondents welcomed the new cycle lane. The survey was handed out at a bicycle repair workshop. City officials want a second sample before expanding the scheme.",
  "Why might the results be misleading?","Cyclists may be overrepresented.","Nobody responded.","Có tỷ lệ chín trên mười người trả lời.","The new lane is unfinished.","Không có thông tin tiến độ thi công.","Địa điểm lấy mẫu thiên về nhóm sử dụng xe đạp.");
reading("b24","branch","B2","Suy luận quan điểm từ lời đánh giá","The exhibition is ambitious, and its opening room alone is worth the ticket. By the third room, though, I found myself rereading labels rather than looking at objects.",
  "What is the reviewer's main reservation?","Too much text distracts from the exhibits.","The ticket is overpriced.","Phòng đầu đã đáng tiền vé.","The exhibition is too small.","Không phê bình kích thước.","Though chuyển trọng tâm sang nhãn chữ lấn át hiện vật.");
listening("b25","branch","B2","Hiểu một lời đồng ý có điều kiện","It's a promising outline. I could sign off on it tomorrow, provided the cost estimates include maintenance, which the current draft overlooks.",
  "What must happen before approval?","The estimates must cover upkeep.","The deadline must move.","Ngày mai vẫn là khả năng được nêu.","Maintenance must be removed.","Đây là phần đang thiếu.","Provided đặt điều kiện bổ sung chi phí bảo trì.");
listening("b26","branch","B2","Suy ra lý do thay đổi cách làm","We thought a longer induction would help. In fact, recruits recalled less by Friday. This time we'll split the material across the first month.",
  "Why change the induction?","Staff were not retaining the material.","There were too few recruits.","Không nhắc số lượng nhân sự.","The course already lasted a month.","Một tháng là kế hoạch mới.","Recalled less mô tả vấn đề ghi nhớ.");

// Advanced routes. The pilot needs classroom calibration before placement use.
language("c11","branch","C1","Nhấn mạnh sự đảo ngược","Little ___ that the footnote would overturn the entire argument.","did we suspect","we suspected","Đưa little phủ định lên đầu cần đảo trợ động từ.","had we suspect","Sau had cần phân từ.","Little did we suspect diễn tả một điều không ngờ tới.");
language("c12","branch","C1","Giả định trái sự thật","Were it not for the grant, the team ___ to close the lab next month.","would have","would have had","Câu này hướng tới tháng sau, không kể lại một quyết định cũ.","had","Không diễn đạt hệ quả giả định ở tương lai.","Were it not for mở điều kiện giả định hiện tại.");
reading("c13","branch","C1","Tách nhận xét khỏi bằng chứng","The council hailed shorter queues as evidence of faster processing. Its report omitted one change: applicants now have to book online, and the next available slot is in June.","What has the council overlooked?","Waiting may have shifted to another stage.","Online booking has been cancelled.","Hệ thống mới vẫn đang nhận lịch.","Officers have been working longer hours.","Không có số liệu về số giờ làm.","Hàng ngắn hơn nhưng lịch hẹn rất xa.");
reading("c14","branch","C1","Nhận ra thái độ dè dặt","The translation reads with enviable ease. Whether a narrator forever stumbling over his own thoughts ought to sound quite so assured is another matter.","What troubles the reviewer?","The fluency may distort the narrator's voice.","The plot is hard to follow.","Dễ đọc được công nhận ngay đầu.","The author sounds hesitant in translation.","Bản dịch lại quá tự tin.","Sự trôi chảy làm mất nét ngập ngừng của nhân vật.");
listening("c15","branch","C1","Nghe mức độ cam kết","Pencil me in for Thursday, by all means. Until I know whether the client is flying in, though, I would hold off on printing my name on the programme.","What does the speaker offer?","A provisional commitment","An unconditional guarantee","Người nói còn chờ khách xác nhận.","A replacement speaker","Không đề nghị người khác.","Pencil me in và hold off cho thấy lịch chưa chốt.");
listening("c16","branch","C1","Phân biệt cân nhắc và kết luận","I used to think the grant was spread too thinly. Having seen what one village did with a single pump, I am rather less inclined to argue for fewer recipients.","How has her view shifted?","She sees more merit in small grants.","She now opposes village projects.","Ví dụ về máy bơm là tích cực.","She insists on a larger budget.","Không đề nghị tăng tổng tiền.","Less inclined làm yếu đi quan điểm cũ.");
language("c21","branch","C2","Phân biệt sắc thái nhượng bộ","His proposal, persuasive ___ it may appear at first blush, rests on an untested premise.","though","despite","Despite không mở mệnh đề hữu hạn theo cấu trúc này.","albeit","Albeit không dùng sau tính từ đảo như vậy.","Persuasive though it may appear thừa nhận sức thuyết phục bề ngoài.");
language("c22","branch","C2","Hiểu thành ngữ trong tranh luận","The minister's carefully worded denial did little to ___ the notion that a deal had already been struck.","dispel","repeal","Repeal dùng khi bãi bỏ luật.","revoke","Revoke thường rút lại giấy phép hoặc quyền.","Dispel a notion là xua đi một nhận định.");
reading("c23","branch","C2","Hiểu lời khen có ý mỉa mai","The inquiry deserves credit for its economy. By defining every disputed payment as outside its remit, it has spared us the expense of finding anything out.","What is the writer implying?","The inquiry avoided its very purpose.","The payments were justified.","Chưa có kết luận về khoản chi.","The budget was its sole constraint.","Phạm vi do chính cuộc điều tra đặt ra.","Lời khen tiết kiệm đối lập với việc không làm rõ điều gì.");
reading("c24","branch","C2","Hiểu nghịch lý trong phê bình","It is precisely the diarist's determination to leave no trace of himself that lends these pages their intimacy. What he crosses out is often more legible than what he lets stand.","Where does the sense of intimacy arise?","In his attempts at concealment","In his candid confessions","Ông cố giấu mình.","In an editor's annotations","Không nhắc người biên tập.","Vết xóa tiết lộ người viết dù ông cố che giấu.");
listening("c25","branch","C2","Hiểu phản bác ngầm","Far be it from me to question the panel's independence. I merely wonder how often a sponsor gets to choose all five judges before the word independent begins to lose its force.","What does the speaker call into question?","The credibility of the panel's impartiality","The number of entries","Không nói số bài dự thi.","The judges' technical competence","Chỉ bàn về ai lựa chọn giám khảo.","Câu hỏi tu từ làm rõ hàm ý chất vấn.");
listening("c26","branch","C2","Nhận ra giới hạn của suy luận","That the forecasts converged would have reassured me rather more had the three teams not, as we later learnt, been quietly drawing on the very same faulty sensor.","Why is the agreement unconvincing?","The apparent corroboration was not independent.","The forecasts contradicted each other.","Converged cho biết chúng giống nhau.","The teams refused to share their results.","Không có chi tiết từ chối chia sẻ.","Ba dự báo đều có cùng nguồn sai số.");
