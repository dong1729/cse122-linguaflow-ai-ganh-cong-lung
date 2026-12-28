// External destinations only. No imported Cambridge definitions or student payload.
const resources=[
  ["Luyện kỹ năng","Cambridge English","Lọc bài luyện theo kỹ năng, trình độ và thời gian bạn có.","https://www.cambridgeenglish.org/learning-english/activities-for-learners/"],
  ["Luyện viết","Write & Improve","Chọn một đề, viết trên trang của Cambridge rồi sửa theo phản hồi.","https://writeandimprove.com/"],
  ["Tra cứu","Cambridge Dictionary","Mở trang dịch Anh – Việt để đối chiếu từ và cách dùng.","https://dictionary.cambridge.org/translate/english-vietnamese/"]
];
export const dictionaryLink=`<a class="lex-link" data-cambridge href="${resources[2][3]}" target="_blank" rel="noopener noreferrer">Mở Cambridge Anh – Việt ↗</a>`;
export function referenceShelf(staff=false){
  return `<details id="cambridge" class="card mb cambridge-shelf" ${location.hash==="#cambridge"?"open":""}>
    <summary>Học liệu Cambridge <small>3 nguồn ngoài ↗</small></summary>
    <p>Liên kết mở ở thẻ mới. LinguaFlow không tự gửi từ tra, bài viết hay hồ sơ của bạn sang trang ngoài.</p>
    <div class="cambridge-list">${resources.map(([skill,title,desc,url])=>`<a data-cambridge href="${url}" target="_blank" rel="noopener noreferrer">
      <small>${skill}</small><strong>${title} ↗</strong><span>${desc}</span></a>`).join("")}</div>
    ${staff?`<p>Học viên tìm thấy các liên kết này trong Tổng quan. Từ điển có thêm lối mở trang Anh – Việt.</p>
      <p>Đang dùng liên kết công khai. Chưa nhập nội dung vào kho. 
      <a href="https://dictionary.cambridge.org/develop" rel="noopener noreferrer" target="_blank">Tùy chọn API từ điển ↗</a> ·
      <a href="https://www.cambridge.org/legal/website-terms-of-use" rel="noopener noreferrer" target="_blank">Điều kiện sử dụng ↗</a></p>`:""}
  </details>`;
}
