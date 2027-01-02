import {esc} from "../ui.js";
import {request,sharedBackend} from "../services/shared-backend.js";

export function mountStatus(root){
  const card=document.createElement("section");
  card.className="card mb";
  card.innerHTML=`<div class="row between"><h2>Dịch vụ học tập</h2>
    ${sharedBackend?'<button type="button" class="btn sm">Kiểm tra máy chủ</button>':'<span class="badge gray">Bản trình duyệt</span>'}</div>
    <div aria-live="polite" class="small" style="overflow-wrap:anywhere">${sharedBackend?
      "Chưa thu thập. Kiểm tra kho dữ liệu, xử lý video, giọng đọc và cấu hình AI.":
      "Học thử lưu trên thiết bị. Tài khoản thật và xử lý video riêng cần bản máy chủ."}</div>`;
  root.append(card);
  if(!sharedBackend)return;
  const status=card.querySelector("[aria-live]"),button=card.querySelector("button");
  button.onclick=async()=>{
    button.disabled=true;
    status.textContent="Đang kiểm tra các dịch vụ…";
    try{
      const r=await request("admin/system");
      const rows=[
        ["Dữ liệu",r.storage?"SQLite sẵn sàng":"Cần kiểm tra quyền đọc và ghi",r.freeMiB!=null?"Còn "+r.freeMiB.toLocaleString("vi-VN")+" MiB":"Chưa đo dung lượng"],
        ["Tài khoản",r.gated?"Cần mã mời":"Cho phép đăng ký",r.secure?"Cookie chỉ qua HTTPS":"Chế độ nội bộ"],
        ["Xử lý video",r.ffmpeg&&r.ffprobe?"FFmpeg và FFprobe sẵn sàng":"Cần cài FFmpeg và FFprobe","Tối đa 100 MB một tệp"],
        ["Nhận dạng tiếng Anh",r.whisper&&r.model&&r.ffmpeg?"Đã cài Whisper":"Có thể nhập SRT hoặc VTT",r.captions?"Đã cài thư viện đọc phụ đề YouTube":"Chưa cài công cụ YouTube"],
        ["Giọng mẫu",r.voice||"Dùng trình duyệt","Có thể thử A/B trong bài nghe"],
        ["Trợ giảng",r.provider?r.provider+" · "+r.modelName:"Dùng gợi ý trên máy","Kiểm tra cấu hình, chưa gọi mô hình"]
      ];
      status.innerHTML=rows.map(([name,state,note])=>`<div class="task"><strong>${name}</strong><div>${esc(state)} · ${esc(note)}</div></div>`).join("");
      button.textContent="Kiểm tra lại";
    }catch(e){status.textContent=e.message;}
    finally{
      button.disabled=false;
      if(document.activeElement===document.body)button.focus();
    }
  };
}
