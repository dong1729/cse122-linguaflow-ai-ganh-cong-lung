import {providerName,request,sharedBackend} from "../services/shared-backend.js";
import { $, esc, toast } from "../ui.js";
import { simulateAI } from "../domain/ai-mock.js";
/** Cùng một state machine cho AI-1, AI-2, AI-3 và soạn học liệu.
 * Accept chỉ chuyển gợi ý sang biểu mẫu; bước lưu/công bố vẫn là thao tác riêng. */
export function mountAI(
  host,
  {
    title,
    remote,
    getInput,
    validate = () => {},
    generate,
    renderResult,
    onAccept,
    manual = () => {},
    acceptLabel = "Chấp nhận vào bản nháp",
    acceptedMessage = "Đã chấp nhận. Hãy kiểm tra và lưu/công bố khi sẵn sàng.",
  },
) {
  host.innerHTML = `<section class="ai-panel"><div class="card-head"><div><span class="eyebrow">${remote&&sharedBackend&&providerName?esc(providerName)+" · Có thể dùng thủ công":"Quy tắc trên máy"}</span><h3>${esc(title)}</h3></div><span class="badge">Cần bạn xem xét</span></div><p class="small">Nhập liệu → kiểm tra → xử lý → giải thích → xem xét. Gợi ý chưa được lưu.</p><div class="row"><button type="button" class="btn primary" data-ai-run>Tạo gợi ý</button><button type="button" class="btn" data-ai-manual>Dùng thủ công</button><label class="small inline-check"><input type="checkbox" data-ai-fail>Thử lỗi AI</label></div><div data-ai-state aria-live="polite"></div></section>`;
  const state = $("[data-ai-state]", host),
    run = $("[data-ai-run]", host);
  let inputKey = "",
    result,
    sequence = 0;
  async function process() {
    const token = ++sequence;
    try {
      const input = getInput();
      validate(input);
      inputKey = JSON.stringify(input);
      const task=remote&&sharedBackend&&providerName&&!$("[data-ai-fail]",host).checked?remote(input):null;
      run.disabled = true;
      state.innerHTML =
        '<div class="loading" aria-busy="true">Đang phân tích bằng quy tắc mô phỏng…</div>';
      result = await simulateAI(() => generate(input), {
        fail: $("[data-ai-fail]", host).checked,
      });
      if (!state.isConnected || token !== sequence) return;
      let origin="Quy tắc trên máy";
      if(task&&task.text.length<=2400&&confirm("Gửi nội dung dưới đây tới "+providerName+" để nhận gợi ý? Chọn Hủy để dùng quy tắc trên máy.\n\n"+task.text)){
        state.textContent="Đang nhận phản hồi từ "+providerName+"…";
        try{
          const reply=await request("coach",{task:task.name,text:task.text,accepted:true});
          if(!state.isConnected||token!==sequence)return;
          result={...result,...task.apply(reply),explanation:reply.reason};
          origin=providerName+" · Chỉ là gợi ý";
        }catch{origin="AI chưa sẵn sàng · Đã dùng quy tắc trên máy"}
      }
      if(!state.isConnected||token!==sequence)return;
      state.innerHTML = `<div class="ai-result"><p class="small">${esc(origin)}</p>${renderResult(result)}<div class="note"><strong>Vì sao có kết quả này?</strong><br>${esc(result.explanation || "Kết quả tham khảo từ quy tắc cục bộ.")}</div><div class="row"><button type="button" class="btn primary" data-ai-accept>${esc(acceptLabel)}</button><button type="button" class="btn" data-ai-edit>Chỉnh sửa</button><button type="button" class="btn danger" data-ai-reject>Từ chối</button><button type="button" class="btn" data-ai-retry>Thử lại</button></div><p class="small muted" data-ai-feedback></p></div>`;
      $("[data-ai-edit]", host).onclick = () => {
        const first = state.querySelector("input,textarea,select");
        if (first) first.focus();
        else toast("Dùng Chấp nhận để chuyển sang biểu mẫu chỉnh sửa.");
        $("[data-ai-feedback]", host).textContent =
          "Bạn có thể chỉnh nội dung trước khi chấp nhận. Chưa lưu vào dữ liệu.";
      };
      $("[data-ai-reject]", host).onclick = () => {
        sequence++;
        result = null;
        state.innerHTML =
          '<p class="note">Đã từ chối gợi ý. Nội dung hiện tại được giữ nguyên.</p>';
      };
      $("[data-ai-retry]", host).onclick = process;
      $("[data-ai-accept]", host).onclick = async (event) => {
        const b = event.currentTarget;
        b.disabled = true;
        try {
          if (JSON.stringify(getInput()) !== inputKey)
            throw Error(
              "Đầu vào đã thay đổi. Hãy tạo lại gợi ý trước khi chấp nhận.",
            );
          await onAccept(result, state);
          $("[data-ai-feedback]", host) &&
            ($("[data-ai-feedback]", host).textContent = acceptedMessage);
        } catch (error) {
          toast(error.message);
          b.disabled = false;
        }
      };
    } catch (error) {
      if (!state.isConnected || token !== sequence) return;
      state.innerHTML = `<div class="note error-note">${esc(error.message)}</div><button type="button" class="btn" data-ai-retry>Thử lại</button>`;
      $("[data-ai-retry]", host).onclick = process;
    } finally {
      run.disabled = false;
    }
  }
  run.onclick = process;
  $("[data-ai-manual]", host).onclick = () => {
    sequence++;
    run.disabled = false;
    state.innerHTML =
      '<p class="note">Đã chuyển sang thủ công. Không áp dụng gợi ý.</p>';
    manual();
  };
  return () => {
    sequence++;
  };
}
