import {
  $,
  $$,
  esc,
  href,
  icon,
  link,
  heading,
  field,
  select,
  options,
  toast,
  showModal,
  busy,
  showFormError,
} from "../ui.js";
import { courseApi, sharedBackend, publicTrial, request } from "../services/shared-backend.js";
function revealPassword(form) {
  const input=form.elements.password;
  const show=document.createElement("button");
  show.type="button";show.className="btn sm lf-show-password";
  show.textContent="Hiện mật khẩu";
  show.setAttribute("aria-pressed","false");
  show.onclick=()=>{
    input.type=input.type==="password"?"text":"password";
    show.textContent=input.type==="text"?"Ẩn mật khẩu":"Hiện mật khẩu";
    show.setAttribute("aria-pressed",String(input.type==="text"));
  };
  input.closest("label").after(show);
}

export async function renderGuest(page, api, login, brand, bindTheme) {
  const temporary=sharedBackend && !!document.querySelector('meta[name="lf-temporary"]');
  if (temporary && page==="register") {
    location.replace(href("index")+"?login=1");
    return;
  }
  const approval=!!document.querySelector('meta[name="lf-approval"]');
  if(page==="register"&&approval){
    location.replace(href("placement"));return;
  }
  const db = api.snapshot();
  if(sharedBackend && ["guest-lessons","visitor-preview"].includes(page)) {
    const catalog=await request("catalog");
    for(const [name,items] of Object.entries(catalog)) {
      const seed=new Map((db[name]||[]).map(item=>[item.id,item]));
      db[name]=items.filter(r=>seed.has(r.id)).map(r=>({...seed.get(r.id),...r}));
    }
  }
  const home=page==="index"?await import("./public-home.js"):null;
  $("#app").innerHTML = page==="index" ? home.landingFrame(brand) :
    `<header class="guest-header">${brand}<nav class="row" aria-label="Điều hướng công khai"><a href="${href("index")}">Khám phá</a><a href="${href("guest-lessons")}">Bài học</a><a href="${href("visitor-preview")}">Học thử</a><a href="${href("index")}#home-video">Học qua video</a></nav><div class="row"><button id="theme" class="icon-btn" aria-label="Đổi sáng tối">◐</button><button id="login" class="btn">Đăng nhập demo</button>${link("register", "Bắt đầu học", true)}</div></header><main id="main" class="guest-main"></main><footer class="guest-footer">LinguaFlow · Learn a little. Grow a lot.<br>BTL-07 / CSE122 · Nguyên mẫu học tập, không phải dịch vụ thật.</footer>`;
  bindTheme();
  const trialUser = publicTrial && db.users.find(u => u.isTrial && u.role === "student" && u.status === "active");
  if(publicTrial) {
    $("#login").textContent = "Chọn vai trò";
    if(trialUser && page==="register" && (new URLSearchParams(location.search).has("try")||new URLSearchParams(location.search).has("next"))) {
      login(trialUser);
      return;
    }
  }
  if (sharedBackend){
    $("#login").textContent = "Đăng nhập";
    if($(".guest-footer"))$(".guest-footer").textContent="LinguaFlow · Mỗi ngày một chút, tiến bộ từng ngày.";
  }
  $("#login").onclick = () => {
    if (sharedBackend) {
      const local=!!document.querySelector('meta[name="lf-local-demo"]');
      showModal("Đăng nhập", field("email",local?"Email hoặc tài khoản":"Email","",local?"text":"email",'required autocomplete="username"')+
      field("password","Mật khẩu","","password",'required autocomplete="current-password"'),
      async data=>login((await request("auth/login",data)).user),"Đăng nhập");
      revealPassword($("#editor"));
      $("#editor").insertAdjacentHTML("beforeend",`<a href="${href("placement")}?resend=1">Gửi lại liên kết kích hoạt</a><details><summary>Quên mật khẩu?</summary><p>Liên hệ quản trị viên lớp để xác minh tài khoản. Không gửi mật khẩu cũ. Liên kết kích hoạt chỉ dùng cho tài khoản chưa kích hoạt.</p></details>`);
      if(page==="index"){
        const dialog=$("#modal"), form=$("#editor");
        dialog.classList.add("lf-signin");
        dialog.setAttribute("aria-label","Đăng nhập LinguaFlow");
        dialog.addEventListener("close",()=>{dialog.classList.remove("lf-signin");dialog.setAttribute("aria-label","Biểu mẫu")},{once:true});
        $("#modal-body").insertAdjacentHTML("afterbegin",`<aside class="signin-art" aria-hidden="true">
          <strong><img src="assets/images/brand/logo-mark.svg" width="34" height="34" alt="">LinguaFlow</strong>
          <span>Học mỗi ngày,<br><em>tự tin từng câu.</em></span>
          <img class="signin-fly" src="assets/images/home/lumi-flight.webp" alt="">
        </aside>`);
        form.insertAdjacentHTML("afterbegin",'<p class="signin-intro">Tiếp tục hành trình học tiếng Anh của bạn.</p>');
        form.elements.email.placeholder=local?"Email hoặc admin":"ban@example.com";
        form.elements.password.placeholder="Nhập mật khẩu";
        const toggle=form.querySelector(".lf-show-password");
        form.elements.password.closest("label").before(toggle);
        form.querySelector(".modal-actions").after(form.querySelector("a"));
        form.insertAdjacentHTML("beforeend",`<p class="signin-new">Chưa có tài khoản? <a href="${href(approval?"placement":"register")}">${approval?"Kiểm tra đầu vào":"Đăng ký ngay"} ↗</a></p>`);
      }
      if(temporary){
        $("#editor .signin-new")?.remove();
        $("#editor a")?.remove();
        const intro=$("#editor .signin-intro");
        if(intro)intro.textContent="Dùng tài khoản demo của nhóm. Dữ liệu không lưu lâu dài.";
      }
      $("#editor [name=email]").focus();
      return;
    }
    showModal(
      "Chào mừng trở lại",
      `<p>Chọn một tài khoản mẫu. Các vai trò chia sẻ cùng dữ liệu trên trình duyệt này.</p>${select(
        "userId",
        "Tài khoản demo",
        db.users
          .filter((u) => u.status === "active")
          .map((u) => ({ id: u.id, name: `${u.name} · ${u.role}` })),
      )}<p class="note">Không sử dụng mật khẩu thật. Đăng nhập này chỉ phục vụ trình diễn.</p>`,
      async (data) => login(db.users.find((u) => u.id === Number(data.userId))),
    );
    $("#editor [type=submit]").textContent = "Vào không gian học tập";
  };
  if(trialUser && page==="register" && new URLSearchParams(location.search).get("campus")!=="1"){
    $("#main").innerHTML=`<section class="card trial-entry"><h1>Học thử cùng Lumi</h1><p>Tiến độ chỉ lưu trong trình duyệt này. Bạn không cần nhập thông tin cá nhân.</p><button class="btn primary" id="trial-start">Dùng thử với Lumi</button> <button class="btn" id="trial-role">Chọn tài khoản mẫu</button></section>`;
    $("#trial-start").onclick=()=>login(trialUser);
    $("#trial-role").onclick=()=>$("#login").click();
    return;
  }
  if(temporary && page==="index"){
    const start=$("#home-account a");
    if(start){ start.textContent="Demo 4 vai trò"; start.href="https://dong1729.github.io/cse122-linguaflow-ai-ganh-cong-lung/campus.html?v=f3e5cad"; }
    const note=document.createElement("p");
    note.className="note";
    note.textContent="Lớp demo tạm thời · Dữ liệu có thể mất khi máy chủ khởi động lại. Chỉ dùng tài khoản mẫu, không nhập thông tin thật.";
    $("#app").prepend(note);
  }
  if (sharedBackend && location.search.includes("login=1")) $("#login").click();
  if (page === "index") {
    home.mountPublicHome($("#main"), { db });
    if(approval||trialUser){
      $$("[data-start-label]").forEach(a=>{a.href=href("trial")+(a.dataset.trial?"?skill="+a.dataset.trial:"");if(!a.dataset.trial&&localStorage.getItem("lf.trial.last"))a.textContent="Tiếp tục học thử";});
      if(approval)$("#home-account a").href=href("placement");
    }
    if(trialUser) {
      const start=$("#home-account a");
      start.textContent="Vào học ngay";
      $$("[data-start-label]").forEach(a => {
        a.title="Không cần tài khoản. Tiến độ được lưu trên trình duyệt này.";
      });
      start.title="Dùng thử miễn phí, lưu tiến độ trên trình duyệt này";
      $$('[data-start="student-personal-learning"][data-fragment="#/rewards"]').forEach(a=>{
        a.href=href("register")+"?from=home&try=rewards";
      });
      $$('[data-start="student-video"]').forEach(a=>{
        a.href=href("register")+"?from=home&try=video";
      });
      $(".lf-bottom small").textContent="LinguaFlow · Bản trải nghiệm lưu tiến độ trên trình duyệt này.";
    }
    const current=sharedBackend?request("auth/session"):Promise.resolve({user:db.users.find(u=>u.id===LFSession.userId()&&u.status==="active")});
    // A learner may press the link before their coursework has arrived.
    // Keep that first click, including keyboard activation, until the target is known.
    const links=$$("[data-start-label]");
    let pending=false;
    const follow=async e=>{
      if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.defaultPrevented)return;
      e.preventDefault();
      if(pending)return;
      const link=e.currentTarget;
      pending=true;
      link.setAttribute("aria-busy","true");
      let timer;
      await Promise.race([ready,new Promise(resolve=>{timer=setTimeout(resolve,4500)})]);
      clearTimeout(timer);
      link.removeAttribute("aria-busy");
      pending=false;
      if(link.isConnected)location.assign(link.href);
    };
    links.forEach(link=>link.addEventListener("click",follow));
    const ready=current.then(async ({user})=>{
      if(!user || !$("#home-account"))return;
      $$(".lf-test").forEach(a=>a.remove());
      $("#home-account").innerHTML=`<a class="lf-button lf-primary" href="${href(user.role+"-dashboard")}">${user.role==='student'?'Vào học':'Quản lý'} ${icon("arrow-right")}</a>`;
      $$("[data-start]").forEach(a=>{
        a.href=user.role==="student"?href(a.dataset.start)+(a.dataset.fragment||""):href(user.role+"-dashboard");
        if(a.hasAttribute("data-start-label")) a.innerHTML=(user.role==="student"?"Học tiếp ":"Quản lý ")+icon("arrow-right");
      });
      if(user.role==="student"){
        const active=sharedBackend?(await courseApi(api)).snapshot():db;
        const {nextRoute,title,meta}=(await import("../learning/resume.js")).resumeActivity(active,user);
        $$("[data-start-label]").forEach(a=>{
          a.href=nextRoute;
          a.setAttribute("aria-label","Học tiếp · "+title);
          const desc=a.closest(".lf-copy")?.querySelector("p");
          if(desc)desc.innerHTML=`<strong class="lf-resume-title">${esc(title)}</strong>${meta?" · "+esc(meta):""}`;
        });
      }
    }).catch(()=>{}).finally(()=>links.forEach(link=>link.removeEventListener("click",follow)));
  } else if (page === "guest-lessons") {
    (await import("./lesson-catalog.js")).mountLessonCatalog($("#main"), { db });
  } else if (page === "register") {
    $("#main").innerHTML =
      `<div class="register-layout"><div class="register-intro"><span class="eyebrow">A FRESH START</span><h1>Hành trình mới,<br>phiên bản tốt hơn.</h1><p>Tạo không gian học tập của riêng bạn và tiến bộ từng ngày cùng LinguaFlow.</p><div class="note">Tài khoản được lưu tại trình duyệt này. Đây là biểu mẫu đăng ký mô phỏng; không nhập mật khẩu hoặc thông tin nhạy cảm thật.</div></div><form id="register-form" class="card"><h2>Tạo tài khoản</h2>${field("name", "Họ và tên", "", "text", 'required minlength="2" maxlength="70" autocomplete="name"')}${field("email", "Email học tập", "", "email", 'required maxlength="120" autocomplete="email"')}${select(
        "role",
        "Tôi tham gia với vai trò",
        [
          { id: "student", name: "Sinh viên" },
          { id: "teacher", name: "Giảng viên" },
        ],
      )}${select("level", "Cấp độ đầu vào", ["A2", "B1", "B2", "C1"], "B1")}<label class="row"><input name="terms" type="checkbox" required>Tôi hiểu dữ liệu chỉ được lưu trên trình duyệt.</label><p class="form-error" role="alert"></p><button class="btn primary register-submit">Tạo tài khoản và bắt đầu</button></form></div>`;
    if (sharedBackend) {
      const form = $("#register-form");
      form.elements.role.closest("label").outerHTML = field("password","Mật khẩu","","password",'required minlength="10" maxlength="200" autocomplete="new-password"');
      $(".register-intro .note").textContent = "Đăng ký tài khoản sinh viên. Tài khoản giảng viên do người vận hành cấp.";
      if(document.querySelector('meta[name="lf-invite"]')){
        form.elements.password.closest("label").insertAdjacentHTML("afterend",field("invite","Mã mời từ người tổ chức","","password",'required maxlength="128" autocomplete="off"'));
      }
      revealPassword(form);
      form.elements.terms.closest("label").lastChild.textContent = " Tôi đồng ý tạo tài khoản sinh viên trên máy chủ.";
    }
    const from=new URLSearchParams(location.search);
    if(from.get("from")==="preview"&&["A2","B1","B2","C1"].includes(from.get("level")))
      $("#register-form").elements.level.value=from.get("level");
    $("#register-form").onsubmit = async (event) => {
      event.preventDefault();
      const form = event.currentTarget,
        d = Object.fromEntries(new FormData(form));
      const submit=form.querySelector("button:not([type=button])");
      if(submit.disabled)return;
      await busy(submit, async () => {
        if (sharedBackend) {
          try { login((await request("auth/register",d)).user); }
          catch(error) {
            const note=showFormError(form,error.message);
            const input=/mã mời/i.test(error.message)&&form.elements.invite?form.elements.invite:/email/i.test(error.message)?form.elements.email:form.elements.password;
            if(note&&input){
              note.id="signup-error";input.closest("label").after(note);
              input.setAttribute("aria-invalid","true");input.setAttribute("aria-describedby",note.id);
              input.oninput=()=>{input.removeAttribute("aria-invalid");input.removeAttribute("aria-describedby");note.textContent=""};
              input.focus();
            }
          }
          return;
        }
        const email = d.email.trim().toLowerCase(),
          name = d.name.trim();
        if (name.length < 2) {
          showFormError(form, "Họ tên cần ít nhất 2 ký tự.");
          return;
        }
        if (api.snapshot().users.some((u) => u.email.toLowerCase() === email)) {
          showFormError(
            form,
            "Email đã tồn tại. Hãy dùng email khác hoặc đăng nhập demo.",
          );
          return;
        }
        const user = await api.save("users", {
          name,
          email,
          role: d.role,
          level: d.level,
          status: "active",
        });
        login(user);
      });
    };
  } else if (page === "not-found") {
    let active=db,account;
    if(sharedBackend){
      try{
        account=(await request("auth/session")).user;
        if(account?.role==="student")active=(await courseApi(api)).snapshot();
      }catch{account=null;}
    }
    (await import("./shared-views.js")).mountNotFound($("#main"),{db:active,account,sharedBackend});
  } else if (page === "state-gallery") {
    (await import("./shared-views.js")).mountStateGallery($("#main"), { db });
  } else {
    (await import("./visitor-preview.js")).mountVisitorPreview($("#main"),db);
  }
}
