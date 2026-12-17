/* Cầu nối mỏng với phiên sinh viên của ứng dụng chính; dữ liệu học demo vẫn tách riêng. */
(function () {
  const mainUrl = "student-dashboard.html";
  const deny = (message) => {
    document.documentElement.dataset.memberAccess = "denied";
    document.addEventListener("DOMContentLoaded", () => {
      const app = document.getElementById("app");
      if (!app) return;
      app.innerHTML = `<main class="member-gate card" role="alert"><h1>Chưa mở được trải nghiệm</h1><p>${message}</p><a class="btn btn-primary" href="${mainUrl}">Mở hệ thống học tập</a></main>`;
    }, { once: true });
  };
  try {
    const session = JSON.parse(sessionStorage.getItem("linguaflow.session") || "null");
    const db = JSON.parse(localStorage.getItem("linguaflow.db.v1") || "null");
    const profile = document.querySelector('meta[name="lf-member"]')?.content;
    const server=!!document.querySelector('meta[name="linguaflow-backend"]');
    const user = server&&!profile ? null : profile ? JSON.parse(decodeURIComponent(profile)) : db?.users?.find((item) => item.id === session?.id && item.status === "active");
    if (!user || user.role !== "student") {
      if(location.hash==="#/placement"){ location.replace("placement.html");return; }
      const destination=LFSession.safe(LFSession.here(),"student")||mainUrl;
      const trial=!!document.querySelector('meta[name="lf-trial"]');
      if(server||trial){
        location.replace((server?"../index.html?login=1":"register.html?from=link")+"&next="+encodeURIComponent(destination));
      }else deny("Chọn tài khoản sinh viên để tiếp tục học.");
      
      return;
    }
    window.LF_MEMBER_USER_ID = String(user.id);
    LFSession.apply(user.id);
    const key = `linguaflow.member.v1:${user.id}`;
    let memberState = null;
    try { memberState = JSON.parse(localStorage.getItem(key) || "null"); } catch (error) { memberState = null; }
    if (!memberState?.profile) {
      memberState = {
        profile: {
          name: user.name,
          goal: "daily",
          level: user.level || "B1",
          selfLevel: user.level || "B1",
          interests: ["travel", "food"],
          minutes: 20,
          style: "visual",
          placementDone: true
        },
        progress: null
      };
    } else {
      memberState.profile.name = memberState.profile.alias||user.name;
      memberState.profile.level ||= user.level || "B1";
    }
    delete memberState.profile.ageGroup;
    localStorage.setItem(key, JSON.stringify(memberState));
    document.documentElement.dataset.memberAccess = "allowed";
  } catch (error) {
    deny("Không đọc được phiên học tập trên trình duyệt này. Hãy quay về trang chính rồi thử lại.");
  }
})();
