// Coins are virtual. Prices, balances, reward dates and eligibility are computed here.
export const goods=/** @type {Array<[string,string,string,number,string,string]>} */([
  ["coast","Biển ban mai","Nền xanh biển với sóng sáng chuyển động",20,"palette","sky"],
  ["frame","Viền nắng","Viền vàng nổi cho ảnh đại diện",35,"award","sun"],
  ["aurora","Cực quang","Dải sáng tím xanh di chuyển trên nền",55,"sparkles","violet"],
  ["garden","Khu vườn","Nền xanh lá với những tán cây",65,"sparkles","mint"],
  ["orbit","Quỹ đạo","Viền ảnh đại diện tím xanh",80,"star","violet"],
  ["peach","Hoàng hôn","Nền hồng cam dịu mắt",100,"sun","warm"]
]).map(([id,title,desc,price,icon,tone])=>({id,title,desc,price,icon,tone,slot:["frame","orbit"].includes(id)?"frame":"scene"}));
export const dayOf=date=>new Date(date.getTime()+7*3600000).toISOString().slice(0,10);
const invalid=message=>{throw Object.assign(Error(message),{status:409});};

for (const [id,title,price,slot,desc] of /** @type {Array<[string,string,number,string,string]>} */([
  ["scarf_sunrise","Khăn Bình Minh",30,"neck","Lụa màu mật ong, viền cam và một đuôi bay ngắn."],
  ["pin_book","Huy hiệu Sách Mở",45,"pin","Một quyển sách men ngọc, viền vàng."],
  ["jacket_pilot","Áo khoác Phi Công",120,"body","Áo cobalt với đường chỉ vàng và cổ lông."],
  ["coat_library","Áo len Thủ Thư",160,"body","Len kem, nẹp xanh rêu."],
  ["theme_library","Thư Viện Nửa Đêm",180,"scene","Kệ gỗ, đèn đọc sách và ánh nắng theo chế độ sáng."],
  ["theme_sakura","Sân Trường Hoa Nở",240,"scene","Hoa hồng phấn trên nền mận."],
  ["suit_orbit","Bộ đồ Phi Hành Gia",280,"body","Cổ bảo hộ thay thế khăn."],
  ["theme_rain","Góc Học Ngày Mưa",320,"scene","Giọt mưa trên cửa kính xanh xám."],
  ["theme_skyport","Trạm Mây",480,"scene","Đường bay giữa những tầng mây."]
])) goods.push({id,title,price,slot,desc,icon:"star",tone:"sky"});

const skills=new Map(Object.entries({
  listening:"listening",video:"listening",flashcard:"vocab",quiz:"quiz",exam:"quiz",
  speaking:"speaking",pronunciation:"speaking",conversation:"speaking",reading:"reading",
  writing:"writing","writing-practice":"writing",grammar:"grammar"
}));
// Both stores expose the same synchronous transaction boundary. Only the Node store is authoritative.
export function rewardEngine(store,clock=()=>new Date()) {
  function snapshot(id,before=null,now=clock()) {
    const history=store.history(id);
    let balance=0,earned=0;
    for(let i=history.length-1;i>=0;i--){
      const e=history[i];
      e.balanceAfter=balance+=e.amount;
      earned+=Math.max(e.amount,0);
    }
    const page=history.filter(h=>!before||h.id<Number(before));
    const owned=history.filter(e=>e.ref.startsWith("buy:")).map(e=>e.ref.slice(4));
    const extras=store.catalogue?.(owned)||[];
    const catalog=[...goods,...extras.filter(e=>e.slot)];
    const equipped=Object.fromEntries(store.wearing(id).map(e=>[e.slot,e.item]));
    const state=store.state(id);
    const studio=JSON.parse(state?.data||'{"outfits":[],"favorite":""}');
    const today=dayOf(now);
    const monday=new Date(today+"T00:00:00Z");
    monday.setUTCDate(monday.getUTCDate()-(monday.getUTCDay()+6)%7);
    const week=Array.from({length:7},(_,i)=>dayOf(new Date(+monday+i*86400000)));
    const rows=store.activity(id)
      .map(r=>({...JSON.parse(r.payload),day:dayOf(new Date(r.created))}))
      .filter(r=>skills.has(r.kind) && (r.kind==="video"?r.minutes>0:r.status==="completed") && r.eligible!==false);
    const daily=rows.filter(r=>r.day===today);
    const days=new Set(rows.map(r=>r.day));
    const activity=week.map(day=>days.has(day));
    const cards=new Set(daily.filter(r=>r.kind==="flashcard"&&r.resourceId!=null).map(r=>r.senseKey || (r.cardType||"set")+":"+r.resourceId));
    const missions=[
      ["start","Khởi động ngày mới","bolt",20,daily.length,1,"student-listening.html?lesson=plans"],
      ["listen","Luyện nghe một lượt","headphones",20,daily.filter(l=>l.kind==="listening").length,1,"student-listening.html?lesson=plans"],
      ["cards","Ôn 5 thẻ khác nhau","layers",25,cards.size,5,"student-flashcard.html"],
      ["quiz","Hoàn thành một quiz","check",25,daily.filter(l=>l.kind==="quiz").length,1,"student-quiz.html"],
      ["video","Xem 10 giây video","play",20,Math.floor(daily.filter(l=>l.kind==="video").reduce((s,r)=>s+Number(r.minutes||0)*60,0)+.01),10,"student-video.html"],
      ["skills","Luyện ba kỹ năng","target",35,new Set(daily.map(l=>skills.get(l.kind))).size,3,"#/path"],
      ["week","Học 5 ngày trong tuần","trophy",100,activity.filter(Boolean).length,5,"#/planner"]
    ].map(([key,title,icon,coins,value,goal,url])=>{
      const ref=key+":"+(key==="week"?week[0]:today);
      return {key,title,icon,coins,value:Math.min(value,goal),goal,url,ref,claimed:history.some(e=>e.ref===ref)};
    });
    const first=rows.find(r=>r.kind==="listening");
    const dates=[...days].sort();
    const badges=[
      {title:"Đôi tai tinh anh",hint:"Hoàn thành bài nghe đầu tiên",percent:first?100:0,date:first?.day},
      {title:"Nhịp học đều",hint:"Học vào năm ngày khác nhau",percent:Math.min(days.size*20,100),date:dates[4]}
    ];
    for(const extra of extras.filter(e=>e.rule)){
      const events=extra.type==="mission"?daily:rows;
      // Ngày đầu tiên đọc từng bài: bài thứ "goal" là ngày đạt huy hiệu.
      const first=new Map();
      for(const l of events)if(l.kind==="reading"&&l.resourceId!=null&&!(first.get(l.resourceId)<=l.day))first.set(l.resourceId,l.day);
      const count=first.size,reached=[...first.values()].sort()[extra.rule.threshold-1];
      const goal=extra.rule.threshold,title=extra.title,key="custom_"+extra.id,ref=key+":"+today;
      if(extra.type==="badge")badges.push({title,hint:"Đọc "+goal+" bài khác nhau",percent:Math.min(100,Math.floor(count*100/goal)),date:reached});
      if(extra.type==="mission")missions.push({title,key,ref,goal,coins:extra.coins,icon:"book",value:Math.min(goal,count),claimed:history.some(e=>e.ref===ref),url:"student-reading.html"});
    }
    return {student:id,badges,revision:state?.revision||0,today,ruleVersion:2,balance,earned,owned,equipped,goods:catalog,missions,
      history:page.slice(0,20),next:page.length>20?page[19].id:null,activity,days:days.size,...studio};
  }
  function act(id,input) {
    const {action,key,requestId,expectedRevision,expectedPrice}=input||{};
    if(requestId!==undefined&&!(typeof requestId==="string"&&/^[\w:-]{1,128}$/.test(requestId)))invalid("Mã yêu cầu không hợp lệ.");
    const fingerprint=JSON.stringify([action,key,expectedRevision,expectedPrice,input?.name,input?.day]);
    store.begin();
    try {
      const now=clock();
      const previous=requestId&&store.prior(id,requestId);
      if(previous){
        if(previous.fingerprint!==fingerprint)invalid("Mã yêu cầu đã dùng cho thao tác khác.");
        store.commit();
        return {...snapshot(id),receipt:JSON.parse(previous.result),replayed:true};
      }
      const state=snapshot(id,null,now),goods=state.goods;
      if(expectedRevision!==undefined&&expectedRevision!==state.revision)invalid("Ví đã thay đổi. Hãy kiểm tra lại.");
      if(input?.day&&input.day!==state.today)invalid("Đã sang ngày mới. Xem lại nhiệm vụ.");
      const receipt={action,requestId,revision:state.revision+1,delta:0,refs:[]};
      const add=(ref,label,amount)=>{
        store.add(id,ref,label,amount,now.toISOString());
        receipt.refs.push(ref);
        receipt.delta+=amount;
      };
      const set=(slot,item)=>store.set(id,slot,item);
      if(action==="claim" || action==="all") {
        const ready=state.missions.filter(m=>!m.claimed && m.value>=m.goal && (action==="all" || m.key===key));
        if(!ready.length)invalid("Chưa đủ điều kiện hoặc phần thưởng đã nhận.");
        for(const m of ready)add(m.ref,m.title,m.coins);
      } else if(action==="favorite"){
        if(key!==""&&(!goods.some(g=>g.id===key)||state.owned.includes(key)))invalid("Mục tiêu không hợp lệ.");
        state.favorite=key;
      } else if(["saveOutfit","applyOutfit","renameOutfit","deleteOutfit","clear"].includes(action)){
        const stored=state.outfits.find(o=>o.id===key);
        if(!stored&&!["saveOutfit","clear"].includes(action))invalid("Không còn bộ phối này.");
        const name=typeof input.name==="string"?input.name.trim():"";
        if(["saveOutfit","renameOutfit"].includes(action)&&(!name||name.length>32))invalid("Tên bộ phối cần 1–32 ký tự.");
        const validate=items=>{
          const pairs=Object.entries(items).filter(([,v])=>v);
          if(!pairs.length||pairs.some(([slot,v])=>!state.owned.includes(v)||!goods.some(g=>g.slot===slot&&g.id===v))
              ||(items.body==="suit_orbit"&&items.neck))invalid("Hãy kiểm tra lại các món đang mặc.");
          return Object.fromEntries(pairs);
        };
        if(action==="saveOutfit"){
          if(state.outfits.length>=3)invalid("Có thể lưu tối đa ba bộ.");
          state.outfits.push({name,id:"set-"+receipt.revision,items:validate(state.equipped)});
        }else if(action==="deleteOutfit")state.outfits=state.outfits.filter(o=>o!==stored);
        else if(action==="renameOutfit")stored.name=name;
        else {
          const target=action==="clear"?{}:validate(stored.items);
          for(const slot of new Set(goods.map(g=>g.slot)))set(slot,target[slot]||"");
        }
      } else {
        const item=goods.find(i=>i.id===key);
        if(!item)invalid("Vật phẩm không hợp lệ.");
        if(action==="buy") {
          if(item.retired)invalid("Vật phẩm đã ngừng bán.");
          if((requestId||expectedPrice!==undefined)&&expectedPrice!==item.price)invalid("Giá đã thay đổi. Vui lòng kiểm tra lại.");
          if(state.balance<item.price || state.owned.includes(key))invalid("Không đủ xu hoặc đã sở hữu.");
          add("buy:"+key,item.title,-item.price);
          if(key===state.favorite)state.favorite="";
        } else if(!["equip","unequip","toggle"].includes(action)||!state.owned.includes(key))invalid("Vật phẩm chưa mở khóa.");
        const current=state.equipped[item.slot];
        if(action==="unequip"||action==="toggle"&&current===key){
          if(current===key)set(item.slot,"");
        }else{
          if(key==="suit_orbit")set("neck","");
          if(key==="scarf_sunrise"&&state.equipped.body==="suit_orbit")set("body","");
          set(item.slot,key);
        }
      }
      store.save(id,receipt.revision,JSON.stringify({outfits:state.outfits,favorite:state.favorite}));
      if(requestId)store.remember(id,requestId,fingerprint,JSON.stringify(receipt));
      store.commit();
      return {...snapshot(id,null,now),receipt};
    } catch(e){store.rollback();throw e;}
  }
  return {snapshot,act};
}
