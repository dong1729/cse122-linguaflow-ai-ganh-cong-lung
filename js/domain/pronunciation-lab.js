import { alignDictation } from "./video-exercises.js";

// British English in a slow, clear reading. Each sound has an articulatory cue
// and one focus word in each sentence. The audio quiz uses a separate pair.
export const lessons = [
  {
    id:1, title:"Hai cách đọc TH", sounds:["θ","ð"], pair:["teeth","teethe"],
    tips:["Đưa đầu lưỡi nhẹ ra giữa hai hàm răng. Thổi hơi liên tục, giữ cổ họng yên. Tránh bật thành /t/.","Giữ đầu lưỡi giữa hai hàm răng như khi đọc /θ/. Đặt tay lên cổ để cảm nhận độ rung khi đẩy hơi ra."],
    lines:[
      ["I think this is right.","aɪ θɪŋk ðɪs ɪz raɪt","Tôi nghĩ điều này đúng.",1,2],
      ["Those three books are mine.","ðəʊz θriː bʊks ɑː maɪn","Ba cuốn sách kia là của tôi.",1,0]
    ]
  },
  {
    id:2, title:"Nguyên âm ngắn và dài", sounds:["ɪ","iː"], pair:["ship","sheep"],
    tips:["Thả lỏng môi và hạ phần trước lưỡi một chút. Đọc ngắn, gọn.","Nâng phần trước lưỡi gần vòm miệng. Môi hơi kéo sang hai bên, giữ âm đều và dài hơn /ɪ/."],
    lines:[
      ["Please sit near me.","pliːz sɪt nɪə miː","Mời bạn ngồi gần tôi.",1,0],
      ["These ships look small.","ðiːz ʃɪps lʊk smɔːl","Những con tàu này trông nhỏ.",1,0]
    ]
  },
  {
    id:3, title:"Luồng hơi qua răng", sounds:["s","ʃ"], pair:["sip","ship"],
    tips:["Đặt đầu lưỡi sát lợi trên, để lại khe nhỏ cho hơi thoát. Môi hơi kéo ngang.","Lùi lưỡi về sau lợi trên và chu môi nhẹ. Duy trì luồng hơi, tránh bật âm /tʃ/."],
    lines:[
      ["She sells fresh fish.","ʃiː selz freʃ fɪʃ","Cô ấy bán cá tươi.",1,0],
      ["Sam needs new shoes.","sæm niːdz njuː ʃuːz","Sam cần giày mới.",0,3]
    ]
  },
  {
    id:4, title:"Môi dưới và răng trên", sounds:["f","v"], pair:["fan","van"],
    tips:["Chạm nhẹ răng trên vào môi dưới và thổi hơi. Tránh khép cả hai môi.","Giữ vị trí như âm /f/ và thêm độ rung ở cổ. Thử kéo dài /v/ trước nguyên âm."],
    lines:[
      ["Five vans arrived early.","faɪv vænz əˈraɪvd ˈɜːli","Năm chiếc xe tải nhỏ đến sớm.",0,1],
      ["Very few people came.","ˈveri fjuː ˈpiːpəl keɪm","Rất ít người đến.",1,0]
    ]
  },
  {
    id:5, title:"Độ mở của hàm", sounds:["e","æ"], pair:["bed","bad"],
    tips:["Mở hàm vừa phải, đưa thân lưỡi về trước và thả lỏng môi.","Hạ hàm thấp hơn khi đọc /e/, lưỡi thấp ở phía trước. Để âm thoát ra tự nhiên."],
    lines:[
      ["Ben has ten bags.","ben hæz ten bæɡz","Ben có mười chiếc túi.",0,3],
      ["That pen looks red.","ðæt pen lʊks red","Chiếc bút kia trông có vẻ màu đỏ.",1,0]
    ]
  },
  {
    id:6, title:"Vị trí đầu lưỡi", sounds:["l","r"], pair:["light","right"],
    tips:["Đặt đầu lưỡi lên lợi ngay sau răng cửa trên. Để hơi đi qua hai cạnh lưỡi.","Kéo nhẹ đầu lưỡi về sau, không chạm vòm miệng. Hơi tròn môi rồi chuyển sang nguyên âm."],
    lines:[
      ["Look right before crossing.","lʊk raɪt bɪˈfɔː ˈkrɒsɪŋ","Nhìn bên phải trước khi sang đường.",0,1],
      ["Red lights mean stop.","red laɪts miːn stɒp","Đèn đỏ có nghĩa là dừng lại.",1,0]
    ]
  },
  {
    id:7, title:"Âm cuối qua mũi", sounds:["n","ŋ"], pair:["thin","thing"],
    tips:["Chạm đầu lưỡi vào lợi trên để hơi đi qua mũi. Dừng ngay ở âm mũi.","Nâng phần sau lưỡi lên chạm vòm mềm. Giữ đầu lưỡi ở dưới, tránh thêm âm /ɡ/ ở cuối."],
    lines:[
      ["We can sing together.","wiː kæn sɪŋ təˈɡeðə","Chúng ta có thể hát cùng nhau.",1,2],
      ["Bring ten green pens.","brɪŋ ten ɡriːn penz","Hãy mang mười chiếc bút màu xanh lá.",1,0]
    ]
  },
  {
    id:8, title:"Âm bật và xát", sounds:["tʃ","dʒ"], pair:["cheap","jeep"],
    tips:["Chặn hơi sau lợi trên rồi thả thành âm xát ngắn. Cổ không rung.","Bắt đầu như /tʃ/ và cho dây thanh rung. Giữ hai phần của âm liền nhau."],
    lines:[
      ["Jane chose orange juice.","dʒeɪn tʃəʊz ˈɒrɪndʒ dʒuːs","Jane chọn nước cam.",1,0],
      ["Jack likes cheap chairs.","dʒæk laɪks tʃiːp tʃeəz","Jack thích những chiếc ghế giá rẻ.",2,0]
    ]
  }
];

export function itemsFor(lesson) {
  return lesson.lines.map(([text,ipa,vi,a,b],index)=>({
    id:-(81000+lesson.id*10+index),text,vi,focus:[a,b],
    words:text.replace(/\.$/,"").split(" ").map((word,i)=>({word,ipa:ipa.split(" ")[i]}))
  }));
}

export function compareWords(text,heard) {
  const {operations,expectedWordCount}=alignDictation(text,heard);
  return {total:expectedWordCount, hits:operations.filter(o=>o.type==="match").length,
    words:operations.filter(o=>o.expectedIndex!==null), extra:operations.filter(o=>o.type==="insert").map(o=>o.actual)};
}

// Only dated self-reviews count, once per day. Old word cards use positive IDs.
export function reviewState(logs,id,today) {
  const history=logs.filter(l=>l.resourceId===id && l.kind==="pronunciation" && l.date<=today)
    .sort((a,b)=>a.date.localeCompare(b.date));
  const last=history.at(-1);
  if(!last)return {done:false,due:false,today:false};
  const days=new Set(history.map(r=>r.date)).size;
  const interval=last.practiceAgain?1:[1,3,7,14][Math.min(days-1,3)];
  const next=new Date(Date.parse(last.date)+interval*86400000).toISOString().slice(0,10);
  return {done:true,today:last.date===today,due:next<=today,next};
}
