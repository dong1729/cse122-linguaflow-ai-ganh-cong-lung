import test from "node:test";
import assert from "node:assert/strict";
import {validateCategory} from "../js/domain/taxonomy.js";

test("Lỗi danh mục nêu đúng ô cần sửa", () => {
  const topic = input => () => validateCategory("topics",[],null,{level:"A2",...input});
  const config = input => () => validateCategory("config",[],null,{category:"level",...input});
  assert.throws(topic({name:"   "}), {message:/Nhập tên chủ đề/, status:400});
  assert.throws(topic({name:"a".repeat(81)}), /Tên chủ đề dài tối đa 80/);
  assert.throws(topic({name:"Du lịch",description:"a".repeat(301)}), /Mô tả dài tối đa 300/);
  assert.throws(config({name:" ",description:"Nhãn"}), /Nhập mã định danh/);
  assert.throws(config({name:"D1",description:"  "}), /Nhập nhãn hiển thị/);
  assert.equal(topic({name:"  Du   lịch "})().name, "Du lịch");
});

test("Lỗi danh mục kèm tên ô để đưa tiêu điểm về", () => {
  const rows=[{id:20,name:"Du lịch",level:"A2",status:"archived"}];
  const save=input=>()=>validateCategory("topics",rows,null,{name:"Sức khỏe",level:"A2",...input});
  assert.throws(save({name:" "}),{field:"name"});
  assert.throws(save({name:"du  LỊCH"}),{field:"name",status:409});
  assert.throws(save({description:"a".repeat(301)}),{field:"description"});
  for(const order of [-1,1.5,1e6,NaN]) assert.throws(save({order}),{field:"order",message:/từ 0 đến 999999/});
  assert.equal(save({order:0})().order,0);
  assert.throws(save({status:"xóa"}),/Trạng thái/);
});
