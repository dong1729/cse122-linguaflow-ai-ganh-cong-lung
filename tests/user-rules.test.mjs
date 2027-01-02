import test from "node:test";
import assert from "node:assert/strict";
import {checkAccess,cleanUser,hasHistory} from "../js/domain/user-rules.js";

const user=(id,role,status="active")=>({id,name:"Người "+id,email:`u${id}@example.test`,role,status});
const data=(extra={})=>({users:[user(1,"admin"),user(2,"teacher"),user(3,"student"),user(4,"student")],
  assignments:[{teacherId:2,studentIds:[3]}],submissions:[],quizResults:[],vocabSets:[],...extra});

test("Quản trị viên không tự khóa hoặc tự bỏ quyền", () => {
  const db=data(),me=db.users[0];
  assert.throws(()=>checkAccess(db,1,me,{...me,status:"disabled"}),/tự thu hồi quyền/);
  assert.throws(()=>checkAccess(db,1,me,{...me,role:"teacher"}),/tự thu hồi quyền/);
  assert.doesNotThrow(()=>checkAccess(db,1,me,{...me,name:"Tên mới"}));
});

test("Luôn còn một quản trị viên hoạt động", () => {
  const only=data(),admin=only.users[0];
  assert.throws(()=>checkAccess(only,9,admin,{...admin,status:"archived"}),/ít nhất một quản trị viên/);
  const two=data();two.users.push(user(5,"admin"));
  assert.doesNotThrow(()=>checkAccess(two,9,two.users[0],{...two.users[0],status:"archived"}));
  const locked=data();locked.users.push(user(5,"admin","disabled"));
  assert.throws(()=>checkAccess(locked,9,locked.users[0],{...locked.users[0],role:"teacher"}),/ít nhất một quản trị viên/);
});

test("Có lịch sử thì không đổi vai trò, chưa có thì đổi được", () => {
  const db=data();
  assert.equal(hasHistory(db,3),true);
  assert.equal(hasHistory(db,4),false);
  assert.equal(hasHistory(data({vocabSets:[{ownerId:4}]}),4),true);
  assert.throws(()=>checkAccess(db,1,db.users[2],{...db.users[2],role:"teacher"}),{field:"role"});
  assert.doesNotThrow(()=>checkAccess(db,1,db.users[3],{...db.users[3],role:"teacher"}));
  assert.doesNotThrow(()=>checkAccess(db,1,db.users[2],{...db.users[2],status:"disabled"}));
  assert.doesNotThrow(()=>checkAccess(db,1,{},{role:"teacher",status:"active"}));
});

test("Tên và email được chuẩn hóa, lỗi nêu đúng ô", () => {
  const {users}=data();
  assert.deepEqual(cleanUser(users,null,{name:"  An  ",email:" An@Example.TEST ",role:"student"}),{name:"An",email:"an@example.test",role:"student"});
  assert.throws(()=>cleanUser(users,null,{name:" A ",email:"an@example.test"}),{field:"name"});
  assert.throws(()=>cleanUser(users,null,{name:"An",email:"U2@example.test"}),{field:"email",message:/đã tồn tại/});
  assert.throws(()=>cleanUser(users,null,{name:"An",email:"a@b"}),{field:"email",message:/tên miền/});
  assert.doesNotThrow(()=>cleanUser(users,2,{name:"An",email:"u2@example.test"}));
});
