// The server embeds this non-secret identity in signed-in HTML only. The cookie
// still decides access. This hint can reject a stale tab, never grant access.
(() => {
  const script = document.currentScript;
  const account = script.dataset.account;
  const base = new URL("../", script.src);
  const original = window.fetch.bind(window);
  let locked = false, checking = false;
  function lock() {
    if (locked) return;
    locked = true;
    clearInterval(timer);
    try { sessionStorage.removeItem("linguaflow.session"); } catch {}
    const cover = () => {
      document.querySelectorAll("dialog[open]").forEach(d => d.close());
      document.querySelectorAll("video,audio").forEach(m => m.pause());
      const panel = document.createElement("main");
      panel.id = "session-changed";
      panel.className = "card access-denied";
      panel.innerHTML = '<h1>Phiên đăng nhập đã thay đổi</h1><p>Trang cũ đã khóa để bảo vệ dữ liệu. Mở lại bằng đúng tài khoản để tiếp tục.</p><a class="btn primary">Về trang chủ</a>';
      const link = panel.querySelector("a");
      link.href = new URL("index.html",base);
      // Pending render callbacks may still query the old page. Keep its nodes
      // attached but remove it from display, interaction and accessibility.
      document.body.inert=true;
      document.body.style.setProperty("display","none","important");
      document.documentElement.append(panel);
      link.focus();
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", cover,{once:true});
    else cover();
  }
  // Only mark LinguaFlow API calls, including the alternate deployment prefix.
  window.fetch = async (input, options) => {
    const url = new URL(input instanceof Request ? input.url : input, document.baseURI);
    if(url.origin !== location.origin || !/^\/(?:lingflow\/)?api\//.test(url.pathname))
      return original(input, options);
    const headers = new Headers(options?.headers ?? (input instanceof Request ? input.headers : undefined));
    headers.set("X-LF-Account",account);
    const response = await original(input,{...options,headers});
    if(response.headers.get("X-LF-Session")==="changed") lock();
    return response;
  };
  async function check() {
    if (locked || checking || document.hidden || !navigator.onLine) return;
    checking = true;
    try {
      await window.fetch(new URL("api/auth/session",base),{cache:"no-store",signal:AbortSignal.timeout(6000)});
    } catch { /* An unavailable network does not invalidate the session. */ }
    finally {checking = false;}
  }
  const timer = setInterval(check, 30000);
  window.addEventListener("focus",check);
  window.addEventListener("online",check);
  window.addEventListener("pageshow",event=>{if(event.persisted)check();});
  document.addEventListener("visibilitychange",check);
  window.addEventListener("storage",event=>{if(event.key==="lf.session.change")check();});
})();
