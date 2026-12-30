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
