import test from "node:test";
import assert from "node:assert/strict";
import {pageOf,sortUsers} from "../js/domain/user-list.js";

test("Sắp xếp tên theo tiếng Việt, hoặc mới thêm trước", () => {
  const users=[{id:1,name:"Yến"},{id:2,name:"Đông"},{id:3,name:"Dương"},{id:4,name:"Ánh"}];
  assert.deepEqual(sortUsers(users,"name").map(u=>u.name),["Ánh","Dương","Đông","Yến"]);
  assert.deepEqual(sortUsers(users,"id").map(u=>u.id),[4,3,2,1]);
  assert.deepEqual(users.map(u=>u.id),[1,2,3,4],"không đổi dữ liệu gốc");
});

test("Chia trang mười người và không đứng ở trang không còn", () => {
  const rows=Array.from({length:21},(_,i)=>i);
  assert.deepEqual(pageOf(rows,3),{pages:3,page:3,rows:[20]});
  assert.equal(pageOf(rows.slice(0,20),3).page,2);
  assert.deepEqual(pageOf([],5),{pages:1,page:1,rows:[]});
  assert.equal(pageOf(rows,0).page,1);
});
