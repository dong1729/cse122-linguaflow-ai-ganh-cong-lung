import {lessons as scenes} from "./grammar-scenes.js";

// Each pair contains two original, segmented model sentences. The model order is
// one valid reading. Practice and spaced review use the same store as the scenes.
const units=[
  {
    id:"basics",level:"A1",title:"Một góc lớp học",pose:6,goal:"Giới thiệu đồ vật và người trong lớp.",
    models:[
      ["Một người","She|has|a red notebook.","Bạn ấy có một quyển vở đỏ.","She đi cùng has. Tính từ red đứng trước danh từ notebook."],
      ["Cả nhóm","They|have|two red notebooks.","Họ có hai quyển vở đỏ.","They đi cùng have. Sau two, notebook chuyển thành số nhiều."]
    ],
    prompts:["Tả một đồ vật bạn có.","Viết về hai đồ vật bạn và bạn học cùng có."],
    items:[
      ["I ___ a new student.","am","is","Chủ ngữ I đi với am."],
      ["___ your classmates have a dictionary?","Do","Does","Classmates là số nhiều nên câu hỏi dùng do."],
      ["Mai has ___ orange pen.","an","a","Orange bắt đầu bằng nguyên âm khi đọc lên."],
      ["Minh and Mai share a desk. ___ are friends.","They","He","Đại từ They thay cho cả hai người."],
      ["How ___ water is in the bottle?","much","many","Water là danh từ không đếm được trong câu hỏi về lượng nước."],
      ["She reads the instructions ___.","carefully","careful","Carefully là trạng từ chỉ cách đọc."]
    ],
    reviews:[
      ["My sister ___ two blue folders.","has","have","She và my sister đều đi với has."],
      ["We need three ___.","chairs","chair","Đếm nhiều hơn một chiếc cần danh từ số nhiều."],
      ["It is a ___ room.","quiet","quietly","Cần tính từ để mô tả room."],
      ["___ he sit next to you?","Does","Do","Hỏi với he và động từ sit dùng does."],
      ["They ___ ready.","are","is","They đi với are."]
    ]
  },
  {
    id:"past-crossing",level:"B1",title:"Cơn mưa ở sân ga",pose:7,goal:"Kể hai việc giao nhau và điều đã xảy ra từ trước.",
    models:[
      ["Khi tàu tới","I|was reading|when the train arrived.","Tôi đang đọc sách khi tàu đến.","Việc đọc đang diễn ra. Tàu tới là sự kiện chen vào."],
      ["Trước khi tàu tới","I|had been waiting|for an hour|when the train arrived.","Tôi đã chờ suốt một giờ trước khi tàu tới.","Dùng had been waiting để nhấn vào khoảng chờ cho tới mốc quá khứ."]
    ],
    prompts:["Kể việc bạn đang làm khi có người gọi.","Nói một việc bạn đã làm xong trước cuộc gọi."],
    items:[
      ["Our train ___ ten minutes late yesterday.","arrived","has arrived","Yesterday giới hạn sự việc ở một ngày đã qua."],
      ["Mai ___ her ticket when the wind blew it away.","was checking","is checking","Đang kiểm tra vé là bối cảnh của sự việc đã qua."],
      ["By the time I reached the platform, the train ___ already left.","had","has","Chuyến tàu rời đi trước lúc tôi lên sân ga."],
      ["At noon yesterday we ___ for two hours and were still waiting.","had been waiting","have been waiting","Mốc nhìn là giữa trưa hôm qua. Nhấn khoảng thời gian đã chờ."],
      ["Did you ___ the last train?","catch","caught","Sau did dùng động từ nguyên mẫu."],
      ["They ___ sleeping when I called last night.","were","was","They cần were trong quá khứ tiếp diễn."]
    ],
    reviews:[
      ["It ___ dark when I got home yesterday.","was","has been","Mốc về nhà nằm trong ngày hôm qua."],
      ["The bus had already ___ when we arrived.","gone","went","Had đi với phân từ gone."],
      ["We were ___ when it began to snow.","walking","walked","Were walking là hành động đang diễn ra."],
      ["Before the break yesterday, I ___ been working for three hours.","had","have","Khoảng làm việc tính đến mốc nghỉ hôm qua."],
      ["Where did she ___ her bag?","leave","left","Did mang dấu hiệu quá khứ."]
    ]
  },
  {
    id:"future-plans",level:"B2",title:"Chuyến đi cuối tuần",pose:12,goal:"Phân biệt lịch cố định, cuộc hẹn, dự định và lời hứa.",
    models:[
      ["Lịch chạy tàu","The train|leaves|at eight|on Saturday.","Tàu khởi hành lúc tám giờ thứ Bảy.","Dùng hiện tại đơn để đọc giờ tàu trong lịch cố định."],
      ["Cuộc hẹn đã chốt","We|are meeting|at the station|at seven.","Chúng tôi hẹn gặp ở ga lúc bảy giờ.","Hiện tại tiếp diễn phù hợp với cuộc hẹn đã thu xếp."]
    ],
    prompts:["Viết giờ xuất phát của một chuyến xe theo lịch.","Hứa với một người bạn rằng bạn sẽ gọi khi tới nơi."],
    items:[
      ["I promise I ___ call you as soon as I arrive.","will","am","Will diễn đạt lời hứa, theo sau là động từ nguyên mẫu."],
      ["Look at those clouds! It ___ rain.","is going to","is going","Dự đoán dựa trên dấu hiệu trước mắt. Cần to trước rain."],
      ["According to the timetable, the bus ___ at six tomorrow.","leaves","leave","Lịch cố định dùng hiện tại đơn, the bus đi với leaves."],
      ["At this time tomorrow we will ___ over the sea.","be flying","flying","Will be flying diễn tả việc đang diễn ra tại một thời điểm tương lai."],
      ["By Friday we will have ___ all the tickets.","booked","book","Will have đi cùng phân từ để nhìn lại một kết quả trước hạn."],
      ["By noon we will have been ___ for five hours.","travelling","travel","Nhấn quá trình kéo tới một mốc tương lai bằng will have been + V-ing."]
    ],
    reviews:[
      ["We ___ meeting our guide tomorrow. The time is confirmed.","are","do","Cuộc gặp đã hẹn trước."],
      ["I will ___ your bag for you.","carry","carried","Lời đề nghị với will cần dạng nguyên mẫu."],
      ["By then the plane will have ___.","landed","landing","Nhấn kết quả hạ cánh trước một mốc."],
      ["I am going ___ take the train.","to","for","Be going to đi với động từ nguyên mẫu."],
      ["At nine tomorrow I will be ___ in Rome.","working","work","Tương lai tiếp diễn cần be working."]
    ]
  },
  {
    id:"connections",level:"B1",title:"Tìm quán học nhóm",pose:10,goal:"Nối địa điểm, lý do và lựa chọn trong một lời rủ.",
    models:[
      ["Mô tả địa điểm","The café|that faces the park|is quiet.","Quán cà phê đối diện công viên khá yên tĩnh.","That faces the park xác định quán đang nói tới."],
      ["Giải thích lựa chọn","We|chose the café|because it was quiet.","Chúng mình chọn quán đó vì quán yên tĩnh.","Sau because là một mệnh đề có chủ ngữ và động từ."]
    ],
    prompts:["Mô tả một địa điểm bằng mệnh đề quan hệ.","Giải thích vì sao bạn chọn địa điểm đó."],
    items:[
      ["The library is ___ the bank and the café.","between","among","Between A and B chỉ vị trí nằm giữa hai nơi xác định."],
      ["This room is quieter ___ the hall.","than","as","So sánh hơn dùng than."],
      ["I stayed inside ___ it was raining.","because","because of","Sau because là một mệnh đề. Because of cần cụm danh từ."],
      ["The friend ___ lives nearby is joining us.","who","which","Who làm chủ ngữ thay cho người bạn."],
      ["I enjoy ___ with friends.","studying","to study","Sau enjoy dùng dạng V-ing."],
      ["Could we ___ a window seat?","book","to book","Sau động từ khuyết thiếu could dùng động từ nguyên mẫu không to."]
    ],
    reviews:[
      ["We decided ___ outside.","to sit","sitting","Decide đi với to và động từ nguyên mẫu."],
      ["Meet me ___ the entrance.","at","onto","At chỉ điểm hẹn."],
      ["This chair is more comfortable ___ mine.","than","that","So sánh hơn có than."],
      ["We left early because of ___ .","the noise","it was noisy","Because of đi với cụm danh từ."],
      ["You must ___ quietly here.","speak","speaking","Must đi với động từ nguyên mẫu."]
    ]
  },
  {
    id:"if-branches",level:"B2",title:"Nếu mình đã đi sớm hơn",pose:5,goal:"Đổi giữa thực tế và giả định ở hiện tại hoặc quá khứ.",
    models:[
      ["Vẫn còn cơ hội","If we leave now,|we|will catch|the bus.","Nếu đi ngay thì chúng mình sẽ kịp xe.","Câu điều kiện loại một diễn tả một khả năng vẫn còn mở."],
      ["Đã lỡ chuyến","If we had left earlier,|we|would have caught|the bus.","Nếu đã đi sớm hơn thì chúng mình đã kịp xe.","Câu điều kiện loại ba hình dung một kết quả khác trong quá khứ."]
    ],
    prompts:["Nói về một khả năng vẫn còn mở vào ngày mai.","Viết lại một quyết định hôm qua và kết quả giả định."],
    items:[
      ["If you heat ice enough, it ___.","melts","melt","Sự thật chung dùng hiện tại đơn ở hai vế. It đi với melts."],
      ["If he ___ early tomorrow, we will walk to class.","arrives","arrive","Mệnh đề điều kiện loại một dùng hiện tại đơn."],
      ["If I had more free time now, I ___ travel more.","would","will","Giả định khác hiện tại dùng would ở vế kết quả."],
      ["If I had seen you yesterday, I would have ___ hello.","said","say","Kết quả giả định trong quá khứ cần would have + phân từ."],
      ["If we had caught that train, we ___ in London now.","would be","would have be","Việc quá khứ dẫn tới một tình trạng giả định ở hiện tại."],
      ["I wish I ___ the answer right now.","knew","will know","Wish và quá khứ đơn diễn tả điều ước trái với hiện tại."]
    ],
    reviews:[
      ["If I see her, I will ___ her.","tell","told","Sau will dùng nguyên mẫu."],
      ["I wish I had ___ earlier yesterday.","left","leave","Điều tiếc nuối về hôm qua dùng had left."],
      ["If she were here, she ___ know what to do.","would","had","Giả định hiện tại có would + động từ."],
      ["If I had studied, I would have ___ the test.","passed","pass","Would have cần phân từ."],
      ["If only I ___ more time now!","had","have had","Dùng had để ước khác đi ở hiện tại."]
    ]
  },
  {
    id:"perspective",level:"C1",title:"Đổi góc kể bản tin",pose:11,goal:"Chọn trọng tâm khi viết lại thông báo và tường thuật.",
    models:[
      ["Nhấn người làm","Our team|published|the report|on Monday.","Nhóm chúng tôi công bố báo cáo hôm thứ Hai.","Câu chủ động đưa nhóm thực hiện lên đầu."],
      ["Nhấn kết quả","The report|was published|on Monday.","Báo cáo được công bố hôm thứ Hai.","Câu bị động đưa báo cáo lên đầu. Có thể lược tác nhân đã rõ."]
    ],
    prompts:["Viết một câu chủ động về một sự kiện tại trường.","Viết lại bằng câu bị động, nhấn vào kết quả."],
    items:[
      ["The results were ___ yesterday.","announced","announcing","Bị động quá khứ có were + phân từ. Kết quả là đối tượng được thông báo."],
      ["The editor told ___ that the story was ready.","us","to us","Tell cần tân ngữ trực tiếp chỉ người nghe."],
      ["Never before ___ we seen such a response.","have","do","Never before đứng đầu kéo trợ động từ have ra trước chủ ngữ."],
      ["It was Mai ___ checked the figures.","who","what","Câu chẻ It was ... who nhấn mạnh người kiểm tra."],
      ["The report ___ by our team won an award.","written","writing","Written by our team rút gọn mệnh đề bị động which was written."],
      ["The survey was small. ___, its findings were surprisingly useful.","Nevertheless","Similarly","Câu sau nêu kết quả trái với dự đoán. Nevertheless đánh dấu tương phản."]
    ],
    reviews:[
      ["The winners will be ___ on Friday.","named","naming","Will be + phân từ cho biết người thắng được xướng tên."],
      ["She asked me where I ___.","lived","did I live","Câu hỏi gián tiếp dùng trật tự của câu trần thuật."],
      ["Only then ___ we realize the problem.","did","had","Only then đứng đầu cần đảo ngữ. Realize là nguyên mẫu nên dùng did."],
      ["Students ___ in the project can join the meeting.","participating","participate","Participating rút gọn who are participating."],
      ["The roads were flooded. ___, the event was cancelled.","Therefore","Similarly","Therefore nối nguyên nhân với hệ quả."]
    ]
  },
  {
    id:"club-rules",level:"A2",title:"Ngày đầu ở câu lạc bộ",pose:8,goal:"Phân biệt điều bắt buộc, điều bị cấm và lời khuyên.",
    models:[
      ["Bắt buộc","You|must wear|a helmet|on the track.","Bạn phải đội mũ bảo hiểm trên đường đua.","Must đi với động từ nguyên mẫu, diễn đạt quy định bắt buộc."],
      ["Không bắt buộc","You|do not have to bring|your own helmet.","Bạn không cần mang mũ riêng.","Không cần làm khác với bị cấm làm. Muốn nói bị cấm, dùng must not."]
    ],
    prompts:["Viết một nội quy bắt buộc ở câu lạc bộ.","Nói một điều người mới không cần làm."],
    items:[
      ["You must ___ in before class.","sign","to sign","Sau must dùng động từ nguyên mẫu."],
      ["Food is banned. You ___ eat here.","must not","do not have to","Banned cho biết đây là điều bị cấm."],
      ["We provide towels. You ___ bring one, but you can.","do not have to","must not","Bạn vẫn có quyền mang khăn nếu muốn."],
      ["___ I borrow your helmet, please?","May","Am","May I dùng để xin phép."],
      ["You look tired. You should ___ a break.","take","taking","Sau should dùng dạng nguyên mẫu."],
      ["Does she ___ pay to join?","have to","has to","Does đã mang dấu hiệu ngôi thứ ba."]
    ],
    reviews:[
      ["We can ___ a bike here.","rent","renting","Can đi với nguyên mẫu."],
      ["The pool is closed. You ___ enter.","must not","do not have to","Cấm vào vì bể bơi đóng cửa."],
      ["Students ___ bring lunch. It is optional.","do not have to","must","Optional cho biết không bắt buộc."],
      ["Should I ___ my ID?","bring","to bring","Đảo should lên đầu, giữ nguyên động từ."],
      ["He ___ to wear a uniform.","has","have","Chủ ngữ he đi với has."]
    ]
  },
  {
    id:"intentions",level:"B1",title:"Quên khóa hay quên đã khóa?",pose:10,goal:"Phân biệt việc cần nhớ làm với ký ức về việc đã làm.",
    models:[
      ["Lời nhắc","Remember|to lock|the door|before you leave.","Nhớ khóa cửa trước khi đi nhé.","Remember to do nói đến hành động cần thực hiện."],
      ["Ký ức","I|remember|locking the door|last night.","Tôi nhớ đã khóa cửa tối qua.","Remember doing là nhớ lại một trải nghiệm."]
    ],
    prompts:["Nhắc bạn cùng phòng làm một việc.","Kể một điều bạn nhớ đã làm hôm qua."],
    items:[
      ["Please remember ___ me when you arrive tomorrow.","to call","calling","Cuộc gọi là việc cần làm trong tương lai."],
      ["I clearly remember ___ my first bike when I was six.","riding","to ride","Đó là một ký ức thời thơ ấu."],
      ["Lan enjoys ___ to podcasts.","listening","to listen","Enjoy cần danh động từ."],
      ["We decided ___ the trip.","to postpone","postponing","Decide đi với to và động từ."],
      ["He avoided ___ the question.","answering","to answer","Sau avoid dùng dạng -ing."],
      ["I look forward to ___ you.","meeting","meet","To ở đây là giới từ."]
    ],
    reviews:[
      ["I promised ___ earlier.","to arrive","arriving","Promise đi với to và động từ."],
      ["Would you mind ___ the window?","opening","to open","Mind đi với danh động từ."],
      ["Do not forget ___ your ticket tomorrow.","to bring","bringing","Đây là lời nhắc cho ngày mai."],
      ["She finished ___ the forms.","checking","to check","Sau finish dùng -ing."],
      ["They hope ___ soon.","to return","returning","Hope đi với động từ có to."]
    ]
  },
  {
    id:"night-train",level:"B2",title:"Chuyến tàu lúc nửa đêm",pose:9,goal:"Tách thời lượng trước một mốc quá khứ khỏi kết quả đã đạt.",
    models:[
      ["Quá trình","We|had been waiting|for an hour|when the train arrived.","Khi tàu tới, chúng tôi đã đợi được một giờ.","Had been waiting nhấn mạnh quá trình trước lúc tàu tới."],
      ["Kết quả","By midnight,|we|had checked|all the tickets.","Đến nửa đêm chúng tôi đã kiểm tra xong tất cả vé.","Had checked tập trung vào kết quả hoàn tất trước một mốc."]
    ],
    prompts:["Kể một việc đang diễn ra trước khi tàu đến, kèm thời lượng.","Kể một việc đã hoàn tất trước nửa đêm."],
    items:[
      ["She had been ___ for hours when we met.","travelling","travelled","Cấu trúc tiếp diễn cần động từ -ing."],
      ["Before I boarded, I had ___ my seat.","found","find","Sau had cần phân từ quá khứ."],
      ["They had been waiting ___ 9 p.m.","since","for","Since chỉ mốc bắt đầu."],
      ["He had been working ___ six hours.","for","since","For chỉ khoảng thời gian."],
      ["I ___ my ticket when the inspector called my name.","was checking","have been checking","Hành động đang diễn ra tại mốc quá khứ."],
      ["When we arrived, the train had already ___.","left","leave","Left là phân từ quá khứ của leave."]
    ],
    reviews:[
      ["By noon yesterday, I had ___ two reports.","written","wrote","Write có phân từ written."],
      ["We had been walking ___ dawn.","since","for","Dawn là mốc thời gian."],
      ["How long had you been ___ before the call?","sleeping","slept","Had been đi với -ing để tả quá trình."],
      ["The train ___ at six yesterday.","departed","has departed","Yesterday là thời gian đã kết thúc."],
      ["I had never ___ snow before that trip.","seen","saw","Sau had dùng seen."]
    ]
  },
  {
    id:"next-milestone",level:"B2",title:"Dự án tháng tới",pose:3,goal:"Chọn góc nhìn tương lai theo hoạt động, kết quả hoặc thời lượng.",
    models:[
      ["Đang thực hiện","At noon tomorrow,|we|will be testing|the app.","Trưa mai chúng tôi sẽ đang kiểm thử ứng dụng.","Will be testing cho thấy hoạt động đang diễn ra ở mốc tương lai."],
      ["Đến hạn","By Friday,|we|will have finished|the tests.","Đến thứ Sáu chúng tôi sẽ hoàn thành các bài kiểm thử.","Will have finished nhấn mạnh việc hoàn tất trước hạn."]
    ],
    prompts:["Kể một việc sẽ đang diễn ra trưa mai.","Nói bạn sẽ làm việc đó được bao lâu tính tới cuối tuần."],
    items:[
      ["At this time tomorrow, I will be ___ home.","flying","fly","Will be đi với -ing khi diễn tả hoạt động."],
      ["By then we will have ___ the report.","sent","send","Sau will have cần phân từ."],
      ["By June I will have been ___ here for a year.","working","work","Will have been working nhìn lại thời lượng từ mốc tương lai."],
      ["When she ___ tomorrow, we will begin.","arrives","will arrive","Mệnh đề thời gian chỉ tương lai dùng hiện tại đơn."],
      ["By noon, the team will ___ completed six tasks.","have","be","Hoàn thành trước mốc dùng will have completed."],
      ["Will you be ___ the meeting at ten?","attending","attend","Giữ be và động từ -ing trong câu hỏi."]
    ],
    reviews:[
      ["We will have ___ by the time you get home.","eaten","ate","Phân từ quá khứ là eaten."],
      ["This time next week, I will be ___ in Tokyo.","studying","study","Đang diễn ra tại mốc tương lai."],
      ["By May I will have been teaching ___ ten years.","for","since","Ten years là thời lượng."],
      ["As soon as he ___, I will call.","lands","will land","Sau as soon as dùng hiện tại đơn ở đây."],
      ["By July she will have ___ three books.","read","reading","Will have đi với phân từ read."]
    ]
  },
  {
    id:"regrets",level:"B2",title:"Giá như đã đặt vé",pose:5,goal:"Nối một quyết định trong quá khứ với kết quả ở hiện tại.",
    models:[
      ["Tiếc quá khứ","I wish|I had booked|a seat|yesterday.","Giá mà hôm qua tôi đã đặt chỗ.","Wish cộng quá khứ hoàn thành diễn đạt điều tiếc nuối đã qua."],
      ["Kết quả hiện tại","If I had booked|a seat,|I would be sitting|now.","Nếu đã đặt chỗ, giờ tôi đang ngồi rồi.","Điều kiện hỗn hợp nối nguyên nhân quá khứ với hệ quả hiện tại."]
    ],
    prompts:["Viết một điều bạn tiếc về hôm qua.","Nói điều gì bây giờ sẽ khác nếu bạn đã làm việc đó."],
    items:[
      ["I wish I ___ more time right now.","had","have","Giả định trái hiện tại dùng dạng quá khứ."],
      ["I wish I ___ checked the timetable yesterday.","had","have","Tiếc việc đã qua dùng had và phân từ."],
      ["If we had left earlier, we ___ be there now.","would","will","Kết quả giả định ở hiện tại dùng would."],
      ["If water reaches 100°C at sea level, it ___.","boils","would boil","Sự thật chung dùng hiện tại đơn."],
      ["If the train arrives on time tomorrow, I ___ call you.","will","would have","Điều kiện khả thi ở tương lai."],
      ["If I had known, I would ___ stayed.","have","had","Kết quả giả định trong quá khứ dùng would have."]
    ],
    reviews:[
      ["I wish the bus ___ here now.","were","is","Dùng were cho giả định hiện tại."],
      ["If I were you, I ___ ask for help.","would","will","If I were you thường dùng để khuyên."],
      ["If she had saved the map, she ___ know the way now.","would","will","Now là kết quả hiện tại."],
      ["I wish I had ___ the earlier train.","taken","took","Sau had cần phân từ taken."],
      ["If it ___ tomorrow, we will stay in.","rains","would rain","Điều kiện loại một dùng hiện tại đơn trong mệnh đề if."]
    ]
  },
  {
    id:"editor",level:"C1",title:"Dòng mở đầu bản tin",pose:11,goal:"Nhấn mạnh, rút gọn mệnh đề và nối ý trong bản tin.",
    models:[
      ["Đảo ngữ","Only then|did the editors|notice|the mistake.","Chỉ đến lúc đó các biên tập viên mới phát hiện lỗi.","Only then đứng đầu kéo trợ động từ did lên trước chủ ngữ."],
      ["Câu chẻ","It was|the editor|who spotted|the mistake.","Chính biên tập viên là người phát hiện lỗi.","It was … who làm nổi bật người thực hiện hành động."]
    ],
    prompts:["Viết lại một câu với Only then để nhấn mạnh thời điểm.","Dùng câu chẻ để nhấn mạnh người phát hiện vấn đề."],
    items:[
      ["Rarely ___ we seen such a response.","have","has","Rarely đứng đầu gây đảo ngữ. We đi với have."],
      ["Only then did she ___ the error.","notice","noticed","Sau did dùng động từ nguyên mẫu."],
      ["It ___ Linh who wrote the headline yesterday.","was","were","It là chủ ngữ số ít."],
      ["The article ___ by Linh won a prize.","written","writing","Bài được viết nên dùng phân từ mang nghĩa bị động."],
      ["The reporter ___ notes is my sister.","taking","taken","Người phóng viên chủ động ghi chép."],
      ["The data were incomplete. ___, the team delayed publication.","Therefore","Despite","Therefore nối nguyên nhân với kết quả. Despite cần bổ ngữ."]
    ],
    reviews:[
      ["Never before ___ I felt so proud.","have","has","Đảo trợ động từ have lên trước I."],
      ["It was the deadline ___ worried us.","that","what","Câu chẻ nhấn mạnh sự vật dùng that."],
      ["Readers ___ updates can subscribe.","wanting","wanted","Readers chủ động muốn cập nhật."],
      ["The note ___ yesterday was incorrect.","published","publishing","Thông báo được công bố nên dùng published."],
      ["The text was long. ___, it was easy to follow.","However","Although","However nối hai câu độc lập có ý tương phản."]
    ]
  }
];

export const course=[...scenes,...units.map(unit=>({
  ...unit,version:1,pairs:[unit.models.map(m=>m[1].replaceAll("|"," "))]
}))];
export const trialLessons=["routine","library"];
