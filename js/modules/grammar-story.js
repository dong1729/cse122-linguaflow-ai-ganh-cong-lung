// Each line is edited as a pair so the time cue and intended meaning stay aligned.
import {on,onListen,$,show,icon} from "./entry-ui.js";
import {speakLines,stop} from "../services/speech.js";
import {figure} from "../components/wardrobe.js";
const stories=[
  {title:"Thư viện",pose:4,
    scenes:[
      ["Hôm qua","Yesterday, Lumi borrowed four books.","Hôm qua, Lumi mượn bốn cuốn sách.","Quá khứ đơn","Việc mượn đã kết thúc hôm qua."],
      ["Lúc này","Lumi has finished three of them so far.","Đến giờ, Lumi đã đọc xong ba cuốn.","Hiện tại hoàn thành","So far nối kết quả với hiện tại."],
      ["Ngày mai","Tomorrow, Lumi is meeting Mai to return the books.","Ngày mai, Lumi sẽ gặp Mai để trả sách.","Hiện tại tiếp diễn","Hai bạn đã hẹn trước. Lịch hẹn có thể được diễn tả bằng hiện tại tiếp diễn."]
    ],
    compare:[
      ["Lumi has read three books.","Lumi đã đọc xong ba cuốn.","Đếm kết quả","How many books?"],
      ["Lumi has been reading for two hours.","Lumi đã đọc liên tục được hai giờ.","Đo quá trình","How long?"]
    ],check:["Bạn muốn biết Lumi đã hoàn thành bao nhiêu cuốn. Hỏi thế nào?",0]},
  {title:"Đổi lịch học nhóm",pose:9,
    scenes:[
      ["Thứ hai","We booked the study room on Monday.","Hôm thứ hai, nhóm đã đặt phòng học.","Quá khứ đơn","On Monday chỉ một thời điểm đã qua trong câu chuyện này."],
      ["Hôm nay","The library closes at three today.","Hôm nay thư viện đóng cửa lúc ba giờ.","Hiện tại đơn","Giờ đóng cửa là lịch hoạt động của thư viện."],
      ["Ngày mai","We are meeting at the café at four tomorrow.","Ngày mai cả nhóm hẹn gặp ở quán lúc bốn giờ.","Hiện tại tiếp diễn","Nhóm đã thống nhất địa điểm và giờ gặp."]
    ],compare:[
      ["The café opens at four.","Quán mở cửa lúc bốn giờ.","Lịch cố định","What time does the café open?"],
      ["We are meeting at four.","Chúng mình đã hẹn gặp lúc bốn giờ.","Cuộc hẹn đã sắp xếp","What time are we meeting?"]
    ],check:["Bạn muốn xác nhận giờ hẹn với nhóm. Đâu là câu hỏi phù hợp?",1]},
  {title:"Trong bếp",pose:1,
    scenes:[
      ["Tối qua","Lumi mixed the dough last night.","Tối qua Lumi đã trộn bột.","Quá khứ đơn","Last night đặt hành động ở khoảng đã kết thúc."],
      ["Hiện tại","Lumi is baking bread now.","Lumi đang nướng bánh mì.","Hiện tại tiếp diễn","Bánh vẫn đang ở trong lò."],
      ["Chiều mai","Lumi will bring a loaf to class tomorrow afternoon.","Chiều mai Lumi sẽ mang một ổ bánh đến lớp.","Tương lai với will","Trong lời đáp cho bạn cùng lớp, will có thể thể hiện lời hứa."]
    ],compare:[
      ["Lumi baked a loaf yesterday.","Hôm qua Lumi nướng một ổ bánh.","Khoảng đã khép lại","What did Lumi bake yesterday?"],
      ["Lumi has baked two loaves so far.","Tính đến giờ Lumi đã nướng hai ổ bánh.","Kết quả tới hiện tại","How many loaves has Lumi baked so far?"]
    ],check:["Bạn đang kiểm số bánh đã làm được đến hiện tại. Nên hỏi câu nào?",1]}
];
export function story(back,initial=0){
  let topic=0,step=initial;
  function render(){
    stop();
    const data=stories[topic];
    const [label,en,vi,tense,why]=data.scenes[step];
    show(`<div class="stack"><div class="between">
      <button id="story-back">← Các bài học</button>
      <select id="story-topic" aria-label="Đổi câu chuyện" style="width:auto">${stories.map((s,i)=>`<option value="${i}" ${topic===i?"selected":""}>${s.title}</option>`).join("")}</select></div>
      <section class="panel story-card stage" data-hour="${step}">
        <div><span class="pill">Lumi kể chuyện · ${step+1}/3 · ${label}</span>
          <h1 class="question" lang="en">${en}</h1><p>${vi}</p>
          <div class="slab"><b>${tense}</b>${why}</div>
          <div class="row"><button id="story-audio">${icon("headphones")} Nghe câu</button>
          <button id="story-next" class="primary">${step<2?"Mốc tiếp theo →":"Kể lại từ đầu"}</button></div></div>
        <div class="flight">${figure(data.pose,{},240)}</div>
      </section>
      <nav class="storyline" aria-label="Ba mốc thời gian">${data.scenes.map(([t],i)=>`<button id="point${i}" aria-current="${i===step}">${t}</button>`).join("")}</nav>
      <section class="panel stack"><h2>So sánh hai cách kể</h2>
        <div class="two">${data.compare.map(([line,translation,intent],i)=>`<article class="slab"><span class="pill">${intent}</span>
        <h3 lang="en">${line}</h3><p>${translation}</p><button id="say${i}">Nghe câu ${i+1}</button></article>`).join("")}</div>
        <b>${data.check[0]}</b><div class="two">${data.compare.map((a,i)=>`<button id="answer${i}" lang="en">${a[3]}</button>`).join("")}</div>
        <div id="reason" role="status"></div></section></div>`);
    on("#story-back",()=>{stop();back()});
    $("#story-topic").onchange=e=>{topic=Number(e.target.value);step=0;render()};
    const play=async lines=>{if(await speakLines(lines)===false)throw Error("Chưa có giọng tiếng Anh. Bạn có thể đọc theo câu trên màn hình.")};
    onListen("#story-audio",()=>play([en]));
    on("#story-next",()=>{step=(step+1)%3;render();$("#story-next").focus({preventScroll:true})});
    data.scenes.forEach((_,i)=>on("#point"+i,()=>{step=i;render();$("#point"+i).focus({preventScroll:true})}));
    data.compare.forEach((a,i)=>{
      onListen("#say"+i,()=>play([a[0]]));
      on("#answer"+i,()=>{
        const correct=i===data.check[1];
        $("#reason").textContent=(correct?"Đúng rồi. ":"Hãy thử lại. ")+a[2]+" · "+a[1];
        $("#reason").className=correct?"letter":"slab";
      });
    });
  }
  render();
}
