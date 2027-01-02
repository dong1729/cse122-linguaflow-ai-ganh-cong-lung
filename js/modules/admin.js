import {mountTaxonomy} from "./taxonomy.js";
import {tempPassword} from "../domain/temp-password.js";
import {pageOf,sortUsers} from "../domain/user-list.js";
import {activity,contentCounts,describe,happenedAt} from "../domain/admin-metrics.js";
import {checkAccess,cleanUser} from "../domain/user-rules.js";
import {
  $,
  $$,
  esc,
  dateTime,
  badge,
  empty,
  showEmpty,
  link,
  heading,
  stat,
  field,
  select,
  options,
  chart,
  toast,
  toolbar,
  bindFilters,
  readFilters,
  applyFilters,
  focusAfterClose,
  matches,
  showModal,
  confirmAction,
} from "../ui.js";
import {mountStatus} from "./system-status.js";
import {auditLabel} from "../domain/audit-labels.js";
import { contentSources } from "./content-sources.js";
import { request,sharedBackend } from "../services/shared-backend.js";
const roles = [
    { id: "student", name: "Sinh viên" },
    { id: "teacher", name: "Giảng viên" },
    { id: "admin", name: "Quản trị viên" },
  ],
  levels = ["A1","A2", "B1", "B2", "C1","C2"];
// Bộ lọc và trang đang xem ở màn Người dùng, chỉ giữ qua một lần lưu.
const userFilters = ["#search", "#level-filter", "#role-filter", "#status-filter", "#user-sort"];
let keptUsers = null;
export async function renderAdmin(page, ctx) {
  const { api, user, db, refresh } = ctx,
    root = $("#content");
  // Màn dùng chung với giảng viên: tránh nhánh else mặc định của admin-config.
  if (page === "content-sources") return contentSources(ctx);
  if (page === "admin-dashboard") {
    const entities = [
      "topics",
      "vocabSets",
      "flashcards",
      "listeningLessons",
      "quizzes",
    ];
    root.innerHTML =
      heading(
        "Không gian vận hành LinguaFlow",
        "Quản lý con người, tổ chức học liệu và theo dõi hoạt động hệ thống.",
        link("admin-user-management", "Quản lý tài khoản", true),
      ) +
      `<div class="grid four mb">${stat("Tài khoản", db.users.length, `${db.users.filter((u) => u.status === "active").length} đang hoạt động`, "♙")}${stat(
        "Đối tượng học liệu",
        entities.reduce((s, k) => s + db[k].length, 0),
        "Chủ đề, bộ từ, thẻ, nghe, quiz",
        "▤",
      )}${stat("Lượt quiz", db.quizResults.length, "Đã hoàn thành", "✓")}${stat("Bài đã nộp", db.submissions.length, `${db.submissions.filter((s) => s.status === "pending").length} đang chờ chấm`, "▧")}</div><div class="dashboard-grid"><section class="card"><div class="card-head"><h2>Hoạt động toàn hệ thống</h2><span class="badge gray">7 ngày</span></div>${chart(db.progressLogs)}<h2 class="mt">Học liệu theo loại</h2><div class="table-wrap"><table><thead><tr><th>Loại</th><th>Tổng số</th><th>Hoạt động</th><th>Lưu trữ</th></tr></thead><tbody>${entities.map((k, i) => { const n = contentCounts(k, db[k]); return `<tr><td>${["Chủ đề", "Bộ từ", "Flashcard", "Bài nghe", "Quiz"][i]}</td><td>${n.total}</td><td>${n.active}</td><td>${n.archived}</td></tr>`; }).join("")}</tbody></table></div></section><aside class="stack"><section class="card"><h2>Phân bố vai trò</h2>${roles.map((r) => `<a class="task row between" href="admin-user-management.html?role=${r.id}"><span>${r.name}</span><strong>${db.users.filter((u) => u.role === r.id).length}</strong></a>`).join("")}</section><section class="card"><h2>Tài khoản đang khóa</h2>${[["disabled","Vô hiệu hóa"],["archived","Lưu trữ"]].map(([id,name]) => `<a class="task row between" href="admin-user-management.html?status=${id}"><span>${name}</span><strong>${db.users.filter((u) => u.status === id).length}</strong></a>`).join("")}</section><section class="card"><h2>Mô hình lưu dữ liệu</h2>${sharedBackend
        ? `<p>Tài khoản, phiên đăng nhập, bài giao và bài nộp lưu trong SQLite trên máy chủ.</p><p class="small">Tiến độ tự học và kết quả quiz được lưu theo tài khoản. Video đã tải và sổ từ cá nhân chỉ học viên xem được.</p>`
        : `<p>Mock API + LocalStorage. Thay đổi được lưu trên thiết bị hiện tại.</p><p class="small">Không có máy chủ xác thực hoặc đồng bộ giữa các thiết bị. Chạy <code>npm start</code> để dùng chế độ máy chủ.</p>`}${link("admin-config", "Cấu hình học tập")}</section></aside></div>`;
    if(sharedBackend){
      const quick=document.createElement("section");
      quick.className="card mb lf-operations";
      const tools=[
        ["Hồ sơ đầu vào","reviews","Phân công, duyệt hồ sơ và xem lỗi ngữ pháp theo lớp."],
        ["Biên tập bài đọc","reader","Soạn bài, xem trước, xuất bản và khôi phục phiên bản."],
        ["Điều hành","features","Tỉ lệ đăng ký, lượt học thử và quyền theo lớp."],
        ["Nguồn học liệu","content-sources","Cambridge English và các kênh video."],
        ["Xưởng Lumi","packages","Xem thử trang phục và quản lý gói phần thưởng."],
        ["Tài khoản","admin-user-management","Phân vai trò, khóa hoặc khôi phục."],
        ["Cấu hình","admin-config","Thiết lập thông số học tập."]
      ];
      quick.innerHTML=`<div class="row between"><h2>Truy cập nhanh</h2><span class="badge">${["localhost","127.0.0.1"].includes(location.hostname)?"Máy cục bộ":esc(location.hostname)}</span>
        <a href="trial.html">Xem học thử →</a></div>
        <input type="search" id="ops-search" aria-label="Tìm công cụ quản trị" placeholder="Tìm hồ sơ, học liệu, Cambridge, phần thưởng…">
        <p class="sr-only" role="status" id="ops-count"></p><div class="cambridge-list" id="ops-links"></div>
        <details><summary>Nhật ký thay đổi gần đây</summary><div role="status"></div></details>`;
      root.querySelector(".grid").before(quick);
      const filter=quick.querySelector("input"),log=quick.querySelector("details");
      const search=s=>s.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replaceAll("đ","d");
      filter.oninput=()=>{
        const found=tools.filter(row=>search(row.join(" ")).includes(search(filter.value.trim())));
        quick.querySelector("#ops-count").textContent=found.length+" công cụ phù hợp";
        quick.querySelector("#ops-links").innerHTML=found
          .map(([label,slug,tip])=>`<a href="${slug}.html"><strong>${label} ↗</strong><span>${tip}</span></a>`).join("")||"<p>Không có công cụ phù hợp.</p>";
      };
      filter.oninput();
      log.ontoggle=async()=>{
        if(!log.open)return;
        const target=log.querySelector("div");
        target.textContent="Đang tải…";
        try{
          const {entries}=await request("admin/audit?limit=12");
          target.innerHTML=entries.map(e=>`<p>${dateTime(e.at)} · ${esc(auditLabel(e.action))} · ${e.actorId?"Tài khoản #"+Number(e.actorId):"Hệ thống"}</p>`).join("")||"<p>Chưa có thay đổi được ghi nhận.</p>";
        }catch(e){target.textContent=e.message}
      };
    }
    const scope = document.createElement("section");
    scope.className = "card mb";
    const labels = ["Chủ đề", "Bộ từ", "Thẻ từ", "Bài nghe", "Quiz"];
    scope.innerHTML = `<div class="row between"><h2>Kiểm tra số liệu</h2><small>${sharedBackend ? "Máy chủ SQLite" : "Bản mẫu trên trình duyệt"}</small></div>
      <p>Hiện có ${entities.map((k,i)=>db[k].length+" "+labels[i].toLowerCase()).join(" · ")}. Không bao gồm video và bài đọc.</p>
      <label>Phát sinh trong kỳ <select id="metric-period"><option value="0">Toàn bộ</option><option value="7">7 ngày qua</option><option value="30">30 ngày qua</option></select></label>
      <div class="row mt" id="metric-list"></div><div id="metric-details" aria-live="polite"></div>
      <details class="mt"><summary>Tình trạng hệ thống</summary><p>Độ trễ dịch vụ và hàng đợi nhập chưa được thu thập.</p></details>`;
    root.querySelector(".grid").after(scope);
    function report() {
      const groups=activity(db,Number($("#metric-period").value));
      $("#metric-details").replaceChildren();
      $("#metric-list").innerHTML=groups.map(({name,rows},i)=>`<button class="btn sm" aria-pressed="false" data-count="${i}">${name} · ${rows.length}</button>`).join("");
      $$("[data-count]",scope).forEach(b=>b.onclick=()=>{
        const {name,rows}=groups[b.dataset.count];
        $$("[data-count]",scope).forEach(x=>x.setAttribute("aria-pressed",String(x===b)));
        $("#metric-details").innerHTML=`<h3 class="mt">${name}</h3>`+(rows.length?rows.slice(0,20).map(r=>`<p>#${esc(r.id)} · ${esc(describe(db,r))} · ${esc(happenedAt(r)?dateTime(happenedAt(r)):"Chưa rõ thời gian")}</p>`).join("")+(rows.length>20?`<p class="small">Hiện 20 mục mới nhất trong ${rows.length} mục.</p>`:""):empty("Chưa có hoạt động trong kỳ"));
      });
    }
    // Đổi kỳ thì vẫn mở mục đang xem, chỉ cập nhật số liệu.
    $("#metric-period").onchange=()=>{
      const open=$("[data-count][aria-pressed=true]",scope)?.dataset.count;
      report();
      if(open)$(`[data-count="${open}"]`,scope).click();
    };
    report();
    mountStatus(root);
    if(sharedBackend)mountAISettings(root);
  } else if (page === "admin-user-management") {
    root.innerHTML =
      heading(
        "Người dùng & quyền truy cập",
        "Tạo tài khoản, phân vai trò, gán cấp độ và quản lý vòng đời tài khoản.",
        `<button class="btn primary" id="create">+ Thêm người dùng</button>`,
      ) +
      toolbar(
        `<select id="role-filter" aria-label="Lọc vai trò"><option value="">Mọi vai trò</option>${options(roles)}</select><select id="status-filter" aria-label="Lọc trạng thái"><option value="">Mọi trạng thái</option><option value="active">Hoạt động</option><option value="disabled">Vô hiệu hóa</option><option value="archived">Lưu trữ</option>${sharedBackend?'<option value="pending_activation">Chờ kích hoạt</option>':""}</select>`,
        levels,
      ) +
      `<div class="row between mb"><label>Sắp xếp <select id="user-sort"><option value="name">Tên A–Z</option><option value="id">Mới thêm trước</option></select></label><div id="users-pager" class="row" role="group" aria-label="Phân trang người dùng"></div></div>
      <section class="card table-wrap" id="users-table"></section><p id="users-count" class="sr-only" role="status"></p><h2 id="user-audit-name" class="mt" hidden></h2><div id="user-audit" aria-live="polite"></div>`;
    async function refreshUsers(id) {
      keptUsers = {filters:readFilters(userFilters), page:currentPage};
      await refresh();
      focusAfterClose(`[data-edit="${id}"]`);
    }
    function edit(row = {}) {
      showModal(
        row.id ? "Chỉnh sửa người dùng" : "Tạo người dùng",
        field(
          "name",
          "Họ và tên",
          row.name,
          "text",
          'required minlength="2" maxlength="70"',
        ) +
          field(
            "email",
            "Email",
            row.email,
            "email",
            'required maxlength="120"',
          ) +
          `<div class="grid two">${select("role", "Vai trò", roles, row.role)}${select("level", "Cấp độ", levels, row.level)}</div>` +
          // Chế độ máy chủ: tài khoản mới cần mật khẩu tạm (băm ở server). Chế độ demo không dùng mật khẩu.
          (sharedBackend && !row.id
            ? field("password", "Mật khẩu tạm thời (10–200 ký tự)", "", "password", 'required minlength="10" maxlength="200" autocomplete="new-password"') +
              `<label style="display:flex;align-items:center;gap:10px"><input type="checkbox" id="show-password" style="margin:0"> Hiện mật khẩu</label><button type="button" class="btn sm" id="make-password">Tạo mật khẩu ngẫu nhiên</button><p class="small">Gửi mật khẩu này cho người dùng qua kênh riêng; không gửi kèm email tài khoản.</p>`
            : "") +
          select(
            "status",
            "Trạng thái",
            [
              { id: "active", name: "Hoạt động" },
              { id: "disabled", name: "Vô hiệu hóa" },
              { id: "archived", name: "Lưu trữ" },
            ],
            row.status || "active",
          ),
        async (data) => {
          data = cleanUser(db.users, row.id, data);
          checkAccess(db, user.id, row, data);
          if (!sharedBackend) delete data.password;
          if(row.id && (data.role!==row.role || data.status!==row.status) &&
              !confirm("Đổi quyền hoặc khóa tài khoản sẽ kết thúc phiên hoạt động. Lịch sử học và bài giao vẫn được giữ. Tiếp tục?"))
            throw Error("Chưa lưu. Kiểm tra lại vai trò và trạng thái rồi bấm lưu khi sẵn sàng.");
          await api.save("users", { id: row.id, ...data, expectedRevision:row.accountRevision });
          toast("Đã lưu người dùng.");
          // Tài khoản mới có thể không khớp bộ lọc, nên bỏ lọc và xếp mới nhất lên đầu.
          if (!row.id) keptUsers = {filters:[["#user-sort","id"]], page:1};
          await (row.id ? refreshUsers(row.id) : refresh());
        },
      );
      $("#show-password")?.addEventListener("change", (event) => {
        $("#modal [name=password]").type = event.target.checked ? "text" : "password";
      });
      $("#make-password")?.addEventListener("click", () => {
        const input = $("#modal [name=password]");
        input.value = tempPassword();
        input.type = "text";
        $("#show-password").checked = true;
        input.select();
      });
    }
    let currentPage=1;
    function list(event) {
      if (event) currentPage=1;
      const filtered = sortUsers(db.users.filter(
        (u) =>
          matches(u, u.name + " " + u.email) &&
          (!$("#role-filter").value || u.role === $("#role-filter").value),
      ), $("#user-sort").value);
      const {pages,page,rows}=pageOf(filtered,currentPage);
      currentPage=page;
      $("#users-count").textContent=filtered.length+" tài khoản phù hợp";
      $("#users-pager").innerHTML=`<button class="btn sm" id="user-prev" aria-label="Trang trước" ${currentPage===1?"disabled":""}>Trước</button>
        <span><span class="sr-only">Trang </span>${currentPage}/${pages} · ${filtered.length} tài khoản</span>
        <button class="btn sm" id="user-next" aria-label="Trang sau" ${currentPage>=pages?"disabled":""}>Sau</button>`;
      $("#user-prev").onclick=()=>{currentPage--;list()};
      $("#user-next").onclick=()=>{currentPage++;list()};
      // Máy chủ chỉ cho kích hoạt qua liên kết trong hồ sơ đầu vào, nên không hiện nút sẽ bị từ chối.
      const userActions = (u) => u.status === "pending_activation"
        ? `<a class="btn sm" href="reviews.html">Xem hồ sơ đầu vào</a>`
        : `<button class="btn sm" data-edit="${u.id}">Sửa</button><button class="btn sm" data-status="${u.id}" data-next="${u.status === "active" ? "disabled" : "active"}" ${u.id === user.id ? "disabled" : ""}>${u.status === "active" ? "Vô hiệu hóa" : "Kích hoạt"}</button><button class="btn sm danger" data-archive="${u.id}" ${u.id === user.id || u.status === "archived" ? "disabled" : ""}>Lưu trữ</button>`;
      $("#users-table").innerHTML = rows.length
        ? `<table><thead><tr><th>Người dùng</th><th>Vai trò</th><th>Cấp độ</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>${rows.map((u) => `<tr><td><button type="button" class="btn sm" data-user-log="${u.id}">${esc(u.name)}</button><small>${esc(u.email)}</small></td><td>${roles.find((r) => r.id === u.role)?.name}</td><td>${esc(u.level)}</td><td>${badge(u.status)}</td><td><div class="row">${userActions(u)}</div></td></tr>`).join("")}</tbody></table><p class="note">Xóa logic bằng “Lưu trữ” để bảo toàn bài nộp và lịch sử học tập.</p>`
        : "";
      if (!rows.length)
        showEmpty($("#users-table"), ["#search", "#level-filter", "#status-filter", "#role-filter"], {
          noMatch: "Không có người dùng phù hợp",
          title: "Chưa có người dùng",
          text: "Bấm Thêm người dùng để tạo tài khoản đầu tiên.",
        }, list);
      $$("[data-user-log]").forEach(b=>b.onclick=async()=>{
        const log=$("#user-audit"),uid=Number(b.dataset.userLog);
        log.textContent=sharedBackend?"Đang đọc lịch sử…":"Bản mẫu không có nhật ký máy chủ.";
        if(!sharedBackend)return;
        try {
          const response=await fetch("/api/admin/audit?limit=100&account="+uid);
          if(!response.ok)throw Error();
          const events=(await response.json()).entries;
          log.textContent=events.length?events.map(e=>`${dateTime(e.at)} · Quản trị viên #${e.actorId} · ${auditLabel(e.action)}`).join(" | "):"Tài khoản chưa có thay đổi nào.";
        } catch {log.textContent="Không đọc được lịch sử. Kiểm tra phiên và thử lại."}
      });
      $$("[data-edit]").forEach(
        (b) =>
          (b.onclick = () =>
            edit(db.users.find((u) => u.id === Number(b.dataset.edit)))),
      );
      $$("[data-status],[data-archive]").forEach(
        (b) =>
          (b.onclick = () => {
            const id = Number(b.dataset.status || b.dataset.archive),
              row = db.users.find((u) => u.id === id),
              status = b.dataset.next || "archived";
            confirmAction(
              "Cập nhật quyền truy cập?",
              `${row.name}: ${status === "active" ? "kích hoạt lại" : status === "disabled" ? "vô hiệu hóa" : "lưu trữ"} tài khoản. Khi bị khóa, các phiên sẽ kết thúc. Lịch sử học vẫn được giữ.`,
              async () => {
                checkAccess(db, user.id, row, { ...row, status });
                await api.save("users", { id, status, expectedRevision:row.accountRevision });
                toast("Đã cập nhật tài khoản.");
                await refreshUsers(id);
              },
              { active: "Kích hoạt", disabled: "Vô hiệu hóa", archived: "Lưu trữ" }[status],
            );
          }),
      );
      // Nút khóa ở dòng của chính mình bị tắt, nên ghi rõ lý do.
      $(`[data-user-log="${user.id}"]`)?.insertAdjacentHTML("afterend", '<small data-self>Tài khoản bạn đang dùng, không thể tự khóa.</small>');
    }
    $("#create").onclick = () => edit();
    $("#search").placeholder = "Tìm theo tên hoặc email…";
    bindFilters(list);
    $("#user-sort").onchange=list;
    $("#role-filter").onchange = list;
    // Lịch sử nằm dưới bảng: ghi rõ của ai và đưa vào tầm nhìn.
    $("#users-table").addEventListener("click", (event) => {
      const button = event.target.closest("[data-user-log]"), title = $("#user-audit-name");
      if (!button) return;
      title.textContent = "Lịch sử · " + button.textContent;
      title.hidden = false;
      title.scrollIntoView({ block: "center" });
    });
    // Chuyển trang vẽ lại hai nút, nên đặt lại tiêu điểm cho người dùng bàn phím.
    $("#users-pager").addEventListener("click", (event) => {
      if (!event.target.id) return;
      const button = $("#" + event.target.id);
      (button.disabled ? $("#users-pager button:not(:disabled)") : button)?.focus();
    });
    // Tổng quan mở màn này kèm ?role=teacher để xem đúng nhóm đã đếm.
    const query = new URLSearchParams(location.search), role = query.get("role"), status = query.get("status");
    if (roles.some((r) => r.id === role)) $("#role-filter").value = role;
    if (["active", "disabled", "archived"].includes(status)) $("#status-filter").value = status;
    applyFilters(keptUsers?.filters);
    currentPage = keptUsers?.page ?? 1;
    keptUsers = null;
    list();
  } else {
    mountTaxonomy(root, ctx);
    if(sharedBackend && new URLSearchParams(location.search).get("tab")!=="topics") {
      const {noticeEditor}=await import("../announcement.js");
      await noticeEditor(root);
      mountAISettings(root);
    }
  }
}

function mountAISettings(root){
  const panel=document.createElement("section");
  panel.className="card stack mt";
  panel.id="ai-settings";
  panel.innerHTML=`<div class="card-head"><h2>Trợ lý AI</h2><span class="badge" data-mode>Đang kiểm tra…</span></div>
    <p data-status role="status"></p>
    <div class="grid two">
      <label>Nhà cung cấp<select name="provider">
        <option value="gemini">Google Gemini · Văn bản và giọng nói</option>
        <option value="claude">Anthropic Claude · Văn bản</option>
        <option value="openai">OpenAI · Văn bản và giọng nói</option>
      </select></label>
      <label>Khóa API<input type="password" autocomplete="new-password" maxlength="256" spellcheck="false" placeholder="Dán khóa của nhà cung cấp đã chọn"></label>
    </div>
    <p class="small" data-help></p>
    <div class="row">
      <button type="button" class="btn primary" data-action="enable">Kiểm tra và bật AI</button>
      <button type="button" class="btn" data-action="disable">Tắt AI</button>
      <button type="button" class="btn danger" data-action="remove">Gỡ khóa</button>
      <button type="button" class="btn sm" data-action="refresh">Làm mới</button>
    </div>
    <p role="alert" data-error></p>
    <p class="small muted">Đây là nhà cung cấp chính. Khóa dự phòng, số liệu và giới hạn nằm ở trang <a href="admin-ai.html">Trợ lý AI</a>. Bật thành công sẽ thay khóa cũ. Lần kiểm tra gửi một yêu cầu mẫu. Các lượt dùng, kể cả học thử, có thể phát sinh phí. Hãy đặt hạn mức ở nhà cung cấp. Khóa bị từ chối sẽ tắt AI. Khi quá tải, hệ thống tạm dùng chế độ thủ công.</p>`;
  const tabs=root.querySelector(".tabs");
  if(tabs)tabs.before(panel);else root.append(panel);
  const find=s=>panel.querySelector(s),key=find("input"),select=find("select");
  let saved;
  const help=()=>{
    const model={gemini:"Gemini 3.1 Flash-Lite",claude:"Claude Haiku 5.5",openai:"GPT-6 Luna · gpt-transcribe · Trả phí"}[select.value];
    find("[data-help]").textContent=model+(saved?.managed&&saved.vendor===select.value?" · Để trống để kiểm tra lại khóa đã lưu.":" · Cần khóa mới.")+
      (saved?.temporary?" Lớp demo dùng dữ liệu tạm. Chỉ dùng khóa thử có giới hạn, khóa có thể mất khi Render khởi động lại.":"");
  };
  select.onchange=()=>{key.value="";help()};
  key.onkeydown=e=>{if(e.key==="Enter")act("enable")};
  function render(data){
    saved=data;
    if(data.vendor)select.value=data.vendor;
    find("[data-mode]").textContent=data.enabled?"Đang bật":"Không dùng AI";
    find("[data-status]").textContent=data.enabled?data.provider+" · "+data.model+(data.voice?" · Có nhận dạng giọng nói nếu khóa có quyền.":" · Tự đối chiếu giọng nói."):
      ({invalid:"Khóa không dùng được. Nhập khóa mới để bật lại.",busy:"Dịch vụ tạm gián đoạn. Thử lại sau một phút."}[data.reason]||"Đang dùng bài mẫu và công cụ trên máy.");
    help();
  }
  async function act(action){
    if(action==="remove"&&!confirm("Gỡ khóa đã nhập và tắt AI cho lớp?"))return;
    const buttons=panel.querySelectorAll("button,select,input");
    const error=find("[data-error]");
    error.textContent="";
    const pressed=document.activeElement;
    const payload=action==="refresh"?undefined:action==="enable"?{action,vendor:select.value,key:key.value.trim()}:{action};
    key.value="";
    buttons.forEach(b=>b.disabled=true);
    find("[data-mode]").textContent="Đang kiểm tra…";
    try{render(await request("admin/ai",payload))}
    catch(e){
      error.textContent=e.message;
      try{render(await request("admin/ai"))}catch{find("[data-mode]").textContent="Chưa rõ trạng thái"}
    }finally{
      buttons.forEach(b=>b.disabled=false);
      find("[data-action=remove]").disabled=!saved?.managed;
      // Các ô bị khóa lúc chờ nên mất tiêu điểm. Chỉ trả lại nếu người dùng chưa chuyển sang chỗ khác.
      if(panel.contains(pressed)&&document.activeElement===document.body)(pressed.disabled?find("[data-action=enable]"):pressed).focus();
    }
  }
  panel.querySelectorAll("button").forEach(b=>b.onclick=()=>act(b.dataset.action));
  void act("refresh");
}
