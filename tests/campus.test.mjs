import test from "node:test";
import assert from "node:assert/strict";
import {addCampus} from "../js/domain/campus.js";
import {buildGrammarTopics} from "../js/domain/grammar-library.js";
const db=addCampus({quizzes:[],listeningLessons:[]});
test("Campus installs once with eight grammar units and four short readings",()=>{
  addCampus(db);
  assert.equal(db.quizzes.length,8);
  const topics=buildGrammarTopics(db);
  assert.equal(topics.length,8);
  for(const topic of topics) {
    assert.equal(topic.questions.length,2);
    topic.questions.forEach((q,i)=>assert.equal(topic.examples[i],q.question.replace("___",q.options[q.answer])));
  }
  const papers=db.quizzes.filter(q=>q.school);
  assert.equal(papers.length,4);
  for(const paper of papers)assert.ok(paper.reading_text && paper.questions.length===5);
});
test("Each short lesson has evidence, three distinct choices and reversible gaps",()=>{
  assert.equal(db.listeningLessons.length,12);
  for(const {check,sentences,questions} of db.listeningLessons){
    assert.equal(sentences.length,3);
    assert.ok(sentences.includes(check.evidence));
    assert.equal(new Set(check.choices).size,3);
    assert.ok(check.choices[check.answer]);
    assert.deepEqual(questions.map(q=>q.prompt.replace("_____",q.answer)),sentences);
  }
});
