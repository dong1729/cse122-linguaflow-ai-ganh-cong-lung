import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewHub,rateCard} from '../js/domain/review-hub.js';

test("one review for one sense, isolated by learner, card type and revision",async()=>{
  const item={status:"active",word:"bank",meaning:"ngân hàng",setId:8};
  const db={vocabSets:[{id:8,status:"active"}],flashcards:[
    {...item,id:1},{...item,id:2,word:" BANK "},{...item,id:3,meaning:"bờ sông"}],
    cardReviews:[],personalWords:[{...item,id:1,studentId:7},{...item,id:42,studentId:8}],progressLogs:[]};
  const api={transaction:f=>f(db,(table,data)=>{
    if(table==="personalWords") db[table][0]=data;
    else db[table].push(data);
  })};
  assert.equal(reviewHub(db,7).cards.length,2);
  await rateCard(api,7,"set",2,"easy",null);
  const view=reviewHub(db,7);
  assert.equal(view.byId.get("p1").next,view.byId.get("c1").next);
  assert.ok(view.byId.get("c2").next);
  assert.equal(view.byId.get("c3").next,undefined);
  assert.equal(reviewHub(db,8).byId.get("c2").next,undefined);
  assert.match(view.byId.get("c1").intervals.good,/ngày$/);
  await assert.rejects(rateCard(api,7,"personal",1,"good",null),/nơi khác/);
  await assert.rejects(rateCard(api,7,"personal",42,"easy"),/tài khoản/);
  await assert.rejects(rateCard(api,7,"set",3,"bogus"));
  assert.equal(db.progressLogs.length,1);
  assert.equal(db.cardReviews.length,1);
});

