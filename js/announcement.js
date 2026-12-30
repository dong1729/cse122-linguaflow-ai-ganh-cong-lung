import {request} from "./services/shared-backend.js";

function showNotice(notice, preview = false) {
  const dialog = document.createElement("dialog");
  dialog.className = "lf-notice";
  dialog.setAttribute("aria-labelledby", "notice-title");
  dialog.setAttribute("aria-describedby", "notice-copy");
  dialog.innerHTML = `<div class="notice-brand"><span aria-hidden="true">✦</span> LinguaFlow${preview ? " · Xem trước" : ""}</div>
    <h2 id="notice-title"></h2><p id="notice-copy"></p>
    <form method="dialog"><button class="btn primary" autofocus>Đã hiểu</button></form>`;
  dialog.querySelector("h2").textContent = notice.title;
  dialog.querySelector("p").textContent = notice.body;
  dialog.onclose = () => dialog.remove();
  document.body.append(dialog);
  dialog.showModal();
}

function onArrival() {
  const source = document.querySelector("script[data-notice]");
  if (!source || window.top !== window || document.body.dataset.page==="admin-config") return;
  const notice = JSON.parse(decodeURIComponent(source.dataset.notice));
  if (!notice.enabled || new URLSearchParams(location.search).has("login")) return;
  // Một lần khi vào trang. Chuyển bài trong cùng tab không ngắt việc học.
  const key = "lf.arrival";
  const external = document.referrer && new URL(document.referrer).origin !== location.origin;
  const direct = !document.referrer && performance.getEntriesByType("navigation")[0]?.type === "navigate";
  try {
    if (!external && !direct && sessionStorage.getItem(key)) return;
  } catch { if (document.referrer && !external) return; }
  if (document.querySelector("dialog[open]")) return;
  showNotice(notice);
  try { sessionStorage.setItem(key, "1"); } catch { /* Không yêu cầu lưu trên thiết bị. */ }
}
if(document.readyState==="complete") onArrival();
else window.addEventListener("load", onArrival, {once:true});

// Bản thông báo đang soạn. Lưu danh mục sẽ vẽ lại trang, nên giữ lại phần chưa lưu.
let unsaved = null;
// Chuyển tab hoặc đóng trang sẽ mất bản đang soạn, nên trình duyệt hỏi lại trước.
window.addEventListener("beforeunload", (event) => { if (unsaved) event.preventDefault(); });
export async function noticeEditor(root) {
  const panel=document.createElement("details");
  panel.className="card";
  panel.id="notice-panel";
  panel.innerHTML=`<summary>Thông báo khi vào website <span>Đang tải…</span></summary>
    <form hidden>
      <label class="notice-switch"><input type="checkbox" name="enabled"> Hiển thị cho người truy cập</label>
      <label>Tiêu đề<input type="text" name="title" maxlength="100"></label>
      <label>Nội dung<textarea name="body" maxlength="1000" rows="4"></textarea></label><small data-length></small>
      <small>Chỉ dùng văn bản. Khi bật, mọi người đều đọc được thông báo, kể cả khách chưa đăng nhập.</small>
      <div class="row"><button class="btn primary" type="submit">Lưu thông báo</button>
      <button type="button" class="btn" data-preview>Xem trước</button>
      <button type="button" class="btn" data-reset>Bỏ thay đổi</button></div>
    </form><p role="status"></p>`;
  root.querySelector(".tabs").before(panel);
  const status=panel.querySelector("p"),form=panel.querySelector("form"), fields=form.elements;
  const badge=panel.querySelector("summary span");
  let revision, saved;
  const count=()=>{panel.querySelector("[data-length]").textContent=`Tiêu đề ${fields.title.value.length}/100 · Nội dung ${fields.body.value.length}/1000 ký tự`};
  function display(data) {
    saved=data;
    revision=data.revision;
    fields.enabled.checked=data.enabled;
    fields.title.value=data.title;
    fields.body.value=data.body;
    badge.textContent=data.enabled?"Đang bật":"Đang tắt";
    badge.classList.toggle("is-on",data.enabled);
    form.hidden=false;
    count();
  }
  try {display(await request("admin/announcement"));}
  catch(error){badge.textContent="Chưa tải được";status.textContent=error.message;panel.open=true;return;}
  const draft=()=>({enabled:fields.enabled.checked,title:fields.title.value.trim(),body:fields.body.value.trim(),revision});
  const changed=()=>["enabled","title","body"].some(k=>draft()[k]!==saved[k]);
  form.oninput=()=>{
    count();
    unsaved=changed()?draft():null;
    status.textContent=unsaved?"Có thay đổi chưa lưu.":"";
  };
  if(unsaved) {
    fields.enabled.checked=unsaved.enabled;
    fields.title.value=unsaved.title;
    fields.body.value=unsaved.body;
    revision=unsaved.revision;
    panel.open=true;
    count();
    status.textContent="Có thay đổi chưa lưu.";
  }
  const valid=data=> {
    if(data.title && data.body) return true;
    status.textContent="Hãy nhập tiêu đề và nội dung.";
    (data.title ? fields.body : fields.title).focus();
    return false;
  };
  form.querySelector("[data-preview]").onclick=()=>{const data=draft();if(valid(data))showNotice(data,true)};
  // Đọc lại từ máy chủ, nên cũng dùng được khi quản trị viên khác đã lưu bản mới hơn.
  form.querySelector("[data-reset]").onclick=async()=>{
    try {
      display(await request("admin/announcement"));
      unsaved=null;
      status.textContent="Đã trở về bản đang lưu.";
    } catch(error){status.textContent=error.message}
  };
  form.onsubmit=async e=>{
    e.preventDefault();
    const data=draft();
    if(form.inert || (data.enabled && !valid(data))) return;
    form.inert=true;
    status.textContent="Đang lưu…";
    try {
      display(await request("admin/announcement",data));
      unsaved=null;
      status.textContent=data.enabled?"Đã lưu. Thông báo sẽ hiện ở lượt truy cập mới.":"Đã tắt thông báo. Nội dung được giữ làm bản nháp.";
    } catch(error){status.textContent=error.message}
    finally{
      form.inert=false;
      if(document.activeElement===document.body) form.querySelector("[type=submit]").focus();
    }
  };
}
