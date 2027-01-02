const clean = s => typeof s === "string" ? s.normalize("NFC").trim().replace(/\s+/gu, " ") : "";
const key = s => clean(s).toLocaleLowerCase("vi");
export const coreCode = (type, item) => type === "config" && item.id >= 1 && item.id <= 8;
export const byOrder = (a,b) => (a.order ?? a.id) - (b.order ?? b.id) || a.id-b.id;
// field là tên ô trong biểu mẫu, để giao diện đưa tiêu điểm về ô cần sửa.
const invalid = (message, status=400, field) => { throw Object.assign(Error(message),{status,field}); };

export function validateCategory(type,rows,old,input) {
  if (input.id != null && !old) invalid("Danh mục đã thay đổi. Hãy tải lại trang.",409);
  if (input.expectedRevision != null && input.expectedRevision !== (old?.revision || 0))
    invalid("Danh mục đã có phiên bản mới. Hãy tải lại trước khi sửa.",409);
  const topics = type === "topics";
  const name = clean(input.name ?? old?.name);
  const group = topics ? "topic" : input.category ?? old?.category;
  const description = clean(input.description ?? old?.description);
  const level = input.level ?? old?.level ?? 'A2';
  const status = input.status ?? old?.status ?? "active";
  const order = input.order ?? old?.order ?? old?.id ?? Math.max(0,...rows.map(r=>r.order ?? r.id))+1;
  if (!name) invalid(topics ? "Nhập tên chủ đề, không chỉ gồm khoảng trắng." : "Nhập mã định danh, không chỉ gồm khoảng trắng.",400,"name");
  if (name.length>(topics?80:50)) invalid(topics ? "Tên chủ đề dài tối đa 80 ký tự." : "Mã định danh dài tối đa 50 ký tự.",400,"name");
  if (!topics && !description) invalid("Nhập nhãn hiển thị, không chỉ gồm khoảng trắng.",400,"description");
  if (description.length>300) invalid("Mô tả dài tối đa 300 ký tự.",400,"description");
  if (!Number.isSafeInteger(order) || order<0 || order>999999) invalid("Thứ tự là số nguyên từ 0 đến 999999.",400,"order");
  if (!["active","archived"].includes(status)) invalid("Trạng thái chưa hợp lệ.");
  if (topics) {
    if(!["A2","B1","B2","C1"].includes(level)) invalid("Chọn cấp độ trong lớp.");
  } else {
    if(!["level","practice"].includes(group) || old && (old.name !== name || old.category !== group)) invalid("Giữ nguyên nhóm và mã đã tạo.");
    if(old && coreCode(type,old) && status !== "active") invalid("Mã chuẩn luôn được sử dụng.");
  }
  if (rows.some(r=>r.id!==old?.id && (topics || r.category===group) && key(r.name)===key(name))) invalid("Danh mục đã tồn tại. Kiểm tra cả mục đang lưu trữ.",409,"name");
  return {name,description,order,status,...topics?{level}:{category:group}};
}

const names = {videoLessons:'Video',topics:"Chủ đề",vocabSets:"Bộ từ",listeningLessons:"Bài nghe",quizzes:"Quiz",assignments:"Bài giao"};
export function references(db, type, item) {
  const list = [];
  for (const [table,label] of Object.entries(names)) {
    for (const row of db[table] || []) {
      const yes = type==="topics" ? row.topicId === item.id : item.category==="level"
        ? row.level === item.name : row.type === item.name ||
          (item.name==="listening" && table==="listeningLessons") ||
          (item.name==="vocabulary" && table==="vocabSets");
      if (yes) list.push({table,id:row.id,label,title:row.title||row.name||"#"+row.id});
    }
  }
  return list;
}
