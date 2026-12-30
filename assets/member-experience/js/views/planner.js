/* Kế hoạch cá nhân dùng giờ VN. Chỉ lịch luyện trên thiết bị được phép dời. */
LF.views = LF.views || {};
LF.views.planner = (function () {
  const {esc, todayKey} = LF.util;
  const meta={flash:["layers","violet"],listen:["headphones","mint"],lesson:["book","primary"],pron:["volume","warm"],write:["pen","sun"],read:["book","violet"],chat:["message","warm"]};
  let offset=0,selected,root,undo,notice="";
  const days=()=>LF.data.studySchedule(LF.store.getProfile(),LF.store.getProgress(),offset);
  const date=iso=>iso.slice(8,10)+"/"+iso.slice(5,7);
  // Tuần cuối tháng 12 vắt sang năm mới: ghi năm ở cả hai đầu để khỏi hiểu nhầm.
  const weekRange = (a,b) => a.slice(0,4)===b.slice(0,4) ? `${date(a)} – ${date(b)} · ${b.slice(0,4)}` : `${date(a)}/${a.slice(0,4)} – ${date(b)}/${b.slice(0,4)}`;
  const moves=()=>LF.drafts.read("weekMoves")||{};
  const reminder=()=>LF.drafts.read("weekReminder")||{enabled:false,time:"20:00",from:"22:00",to:"07:00"};
  function slotCard(slot,day,list){
    const [icon,tone]=meta[slot.kind]||meta.lesson;
    const options=list.filter(x=>x.iso>=todayKey()&&x.iso!==day.iso);
    const movable=!slot.locked&&!slot.done&&options.length&&day.iso>=todayKey();
    return `<article class="lf-block ${slot.done?"done":""}">
    <span class="icon-tile ${tone}">${LF.icon(icon)}</span>
    <div><b>${esc(slot.title)}</b><small>${slot.time} · ${slot.minutes} phút${slot.moved?" · từ "+date(slot.origin):""}</small></div>
    ${slot.done?'<span class="pill pill-success pill-sm">Đã học</span>':`<a class="btn btn-soft btn-sm" href="${esc(slot.href||"#/"+slot.route)}">${day.iso<todayKey()?"Ôn lại":"Mở"}</a>`}
    ${movable?`<details><summary>Dời sang ngày khác</summary><div class="flex gap-8 wrap">${options.map(d=>`<button class="btn btn-ghost btn-sm" data-move="${slot.id}" data-date="${d.iso}">${d.label} · ${date(d.iso)}</button>`).join("")}</div></details>`:""}</article>`;
  }
  function render(){
    const list=days(),day=list.find(d=>d.iso===selected)||list.find(d=>d.today)||list[0];
    selected=day.iso;
    const r=reminder(),remaining=day.budget-day.minutes,shifted=LF.store.getProgress()?.planShifted===day.iso;
    return `<div class="planner-root dash">
    <section class="card card-pad">
      <div class="section-head">
        <div><p class="section-sub">KẾ HOẠCH CÁ NHÂN · GIỜ VIỆT NAM</p><h3 class="section-title">${weekRange(list[0].iso,list[6].iso)}</h3></div>
        <a class="btn btn-soft btn-sm" href="#/profile">${day.budget} phút/ngày · Sửa</a>
      </div>
      <div class="flex gap-8 wrap"><button class="btn btn-ghost btn-sm" data-week="-1">‹ Tuần trước</button><button class="btn btn-soft btn-sm" data-week="0">Hôm nay</button><button class="btn btn-ghost btn-sm" data-week="1">Tuần sau ›</button></div>
      <div class="lf-plan-grid">${list.map(d=>`<button data-day="${d.iso}" aria-pressed="${d.iso===selected}" ${d.today?'aria-current="date"':""}>
      <span>${d.today?"Hôm nay":d.label}</span><b>${d.date}</b><small>${d.minutes} phút</small>
      ${d.deadlines.length?`<small>${d.deadlines.length} hạn</small>`:""}${d.completed.length?`<small>✓ ${d.completed.length} lượt</small>`:""}</button>`).join("")}</div>
      <div role="status" id="week-status">${esc(notice)} ${undo?'<button class="btn btn-ghost btn-sm" data-undo>Hoàn tác</button>':""}</div>
    </section>
    <section class="card card-pad lf-plan-day">
      <div class="section-head"><div><h3 class="section-title">${day.today?"Hôm nay":day.label} · ${date(day.iso)}</h3>
      <p class="section-sub">${day.minutes} / ${day.budget} phút${remaining>0?" · Còn trống "+remaining+" phút":""} · ${day.reviews} thẻ đến hạn</p></div>
      ${day.today?`<button class="btn btn-soft btn-sm" ${shifted?"data-unshift":"data-shift"}>${shifted?"Về 20:00":"Dời sang 21:00"}</button>`:""}</div>
      ${remaining<0?`<p class="shift-banner" role="alert">Vượt ${-remaining} phút. Hãy dời bớt hoạt động sang ngày khác.</p>`:""}
      ${day.deadlines.map(a=>`<div class="lf-deadline"><b>${esc(a.title)}</b><span>Hạn lớp · ${a.time} · ${a.submitted?"Đã nộp":a.closed?"Đã hết hạn":a.open?"Cần nộp":"Chưa mở"}</span>
        ${a.open?`<a href="student-submission.html?assignment=${a.id}">Xem bài</a>`:""}</div>`).join("")}
      ${day.slots.map(s=>slotCard(s,day,list)).join("")||"<p>Ngày trống. Bạn có thể nghỉ hoặc chọn bài từ lộ trình.</p>"}
      <p class="section-sub">${day.completed.length} lượt học đã ghi nhận ngày ${date(day.iso)}. Dời lịch chỉ đổi gợi ý trên thiết bị này, hạn bài lớp và ngày ghi điểm giữ nguyên.</p>
    </section>
    <details class="card card-pad lf-plan-reminder">
      <summary>${LF.icon("clock")} Nhắc học · ${r.enabled?esc(r.time):"Đang tắt"}</summary>
      <form id="remind-week"><label><input type="checkbox" name="enabled" ${r.enabled?"checked":""}> Bật lời nhắc trong khu tự học</label>
      <p class="section-sub">Chỉ hiện khi đang mở khu tự học trên máy này. Giờ yên lặng trùng nhau sẽ tắt khoảng lặng.</p>
      <div class="flex gap-8 wrap">${[["time","Giờ học"],["from","Yên lặng từ"],["to","Đến"]].map(([key,title])=>`<label>${title}<input type="time" name="${key}" value="${esc(r[key])}" required></label>`).join("")}</div>
      <span role="alert"></span><button class="btn btn-primary btn-sm">Lưu nhắc học</button></form>
    </details></div>`;
  }
  function paint(){if(root&&root.isConnected)root.innerHTML=render()}
  function mount(element){
    root=element;
    const controller=new AbortController(),opts={signal:controller.signal};
    element.addEventListener("click",e=>{
      const btn=e.target.closest("button");
      if(!btn||btn.form)return;
      const a=btn.dataset;
      notice="";
      try {
        if("week" in a){offset=Number(a.week)?offset+Number(a.week):0;selected=null;}
        else if(a.day)selected=a.day;
        else if("shift" in a || "unshift" in a){LF.store.shiftPlan("shift" in a ? todayKey() : null);notice="Đã đổi giờ bắt đầu hôm nay.";}
        else if(a.move) {
          const previous=moves(),next=LF.week.move(days(),a.move,a.date,todayKey(),previous);
          if(!LF.drafts.save("weekMoves",next))throw Error("Trình duyệt không lưu được lịch.");
          undo={previous,version:JSON.stringify(next),day:selected};selected=a.date;
          notice="Đã dời sang "+date(a.date)+".";
        } else if("undo" in a&&undo) {
          if(JSON.stringify(moves())!==undo.version){undo=null;throw Error("Lịch đã thay đổi ở tab khác.");}
          if(!LF.drafts.save("weekMoves",undo.previous))throw Error("Chưa lưu được, hãy thử lại.");
          selected=undo.day;undo=null;notice="Đã trả hoạt động về ngày cũ.";
        } else return;
      } catch(err){notice=err.message}
      paint();
      element.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
    },opts);
    element.addEventListener("submit",event=>{
      if(event.target.id!=="remind-week")return;
      event.preventDefault();
      const form=event.target, data=Object.fromEntries(new FormData(form)), alert=form.querySelector('[role="alert"]');
      data.enabled=!!data.enabled;
      if(data.enabled && LF.week.quiet(data.time,data.from,data.to)){alert.textContent="Giờ học đang nằm trong giờ yên lặng. Hãy chọn giờ khác.";return;}
      if(!LF.drafts.save("weekReminder",{...data,last:reminder().last})){alert.textContent="Chưa lưu được tùy chọn.";return}
      LF.startReminders();
      notice=data.enabled?"Đã bật nhắc học lúc "+data.time+".":"Đã tắt nhắc học.";
      paint();LF.ui.toast(notice);
    },opts);
    window.addEventListener("lf:agenda",paint,opts);
    window.addEventListener("storage",e=>{if(e.key?.endsWith(".weekMoves"))paint()},opts);
    return {unmount(){controller.abort();root=null;undo=null;notice=""}};
  }
  return {render,mount};
})();
