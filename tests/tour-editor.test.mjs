import {test} from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {tourEditor} from "../backend/tour-editor.js";
import {catalogue,sourceTour} from "../js/domain/tour-content.js";
test("Editor keeps approved targets, validates all pages and restricts drafts and history to admins", t=>{
  const db=new DatabaseSync(":memory:");t.after(()=>db.close());
  db.exec("CREATE TABLE audit_log(at TEXT,actor_id INTEGER,action TEXT,detail TEXT)");
  const editor=tourEditor(db),admin={role:"admin",id:1};
  assert.throws(()=>editor.manage({role:"teacher"},"dashboard"),{status:403});
  assert.throws(()=>editor.manage(admin,"__proto__"),{status:400});
  for(const page of Object.keys(catalogue)){
    const send=(action,rev,extra)=>editor.manage(admin,page,{action,rev,...extra});
    const source=sourceTour(page);
    const draft=structuredClone(source);
    draft.steps.reverse();draft.steps[0].title="Cùng thử";draft.trigger="manual";
    const bad=structuredClone(draft);bad.steps[0].target=bad.steps[1].target;
    assert.throws(()=>send("save",0,{content:bad}),{status:400});
    bad.steps[0].target=draft.steps[0].target;bad.steps[1].body="<i>Text</i>";
    assert.throws(()=>send("save",0,{content:bad}),{status:400});
    send("save",0,{content:draft});
    assert.equal(editor.published()[page],undefined);
    assert.throws(()=>send("publish",0),{status:409});
    assert.equal(send("publish",1).history.length,2);
    assert.deepEqual(editor.published()[page],{...draft,version:2});
    assert.throws(()=>send("publish",2),{status:400});
    assert.equal(send("restore",2,{version:1}).history.length,3);
    assert.deepEqual(editor.published()[page],{...source,version:3});
  }
  assert.equal(db.prepare("SELECT COUNT(*) n FROM audit_log").get().n,3*Object.keys(catalogue).length);
});
