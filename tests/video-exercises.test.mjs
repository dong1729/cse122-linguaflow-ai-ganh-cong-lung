import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeTokens, alignDictation, makeCloze, gradeCloze, hintCloze
} from '../js/domain/video-exercises.js';

const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9,
  `${actual} != ${expected}`);
const types = result => result.operations.map(operation => operation.type);

test('normalize: lowercase, whitespace and surrounding punctuation', () => {
  assert.deepEqual(normalizeTokens('  Hello,\t WORLD!\n "Yes."  '), ['hello', 'world', 'yes']);
});
test('normalize: straight and curly contractions remain one word', () => {
  assert.deepEqual(normalizeTokens("I’m sure we CAN'T; they‘re here, itʼs fine."),
    ["i'm", 'sure', 'we', "can't", "they're", 'here', "it's", 'fine']);
});
test('normalize: apostrophes around a quoted word are not contractions', () => {
  assert.deepEqual(normalizeTokens('‘Hello’ and \'world\''), ['hello', 'and', 'world']);
});
test('normalize: NFC, numbers, and hyphens as separators', () => {
  assert.deepEqual(normalizeTokens('CAFE\u0301, 2026, well-known'), ['caf\u00e9', '2026', 'well', 'known']);
});
test('normalize: empty/punctuation-only text produces no tokens', () => {
  for (const text of ['', ' \t\n ', '?! ...']) assert.deepEqual(normalizeTokens(text), []);
});
test('normalize: reject non-string inputs', () => {
  for (const value of [null, undefined, 123, {}, []]) assert.throws(() => normalizeTokens(value), TypeError);
});
test('dictation: exact normalized match and operation indices', () => {
  const r = alignDictation('I’m ready!', "I'M READY");
  assert.equal(r.distance, 0);
  assert.equal(r.accuracy, 100);
  assert.deepEqual(r.operations, [
    { type: 'match', expectedIndex: 0, actualIndex: 0, expected: "i'm", actual: "i'm" },
    { type: 'match', expectedIndex: 1, actualIndex: 1, expected: 'ready', actual: 'ready' }
  ]);
});
test('dictation: substitution costs one', () => {
  const r = alignDictation('I like tea', 'I like coffee');
  assert.equal(r.distance, 1);
  near(r.accuracy, 2 / 3 * 100);
  assert.deepEqual(types(r), ['match', 'match', 'substitute']);
  assert.equal(r.operations[2].expected, 'tea');
  assert.equal(r.operations[2].actual, 'coffee');
});
test('dictation: inserted word does not shift every later match', () => {
  const r = alignDictation('I like tea', 'I really like tea');
  assert.equal(r.distance, 1);
  assert.deepEqual(types(r), ['match', 'insert', 'match', 'match']);
  assert.deepEqual(r.operations[1], { type: 'insert', expectedIndex: null, actualIndex: 1, expected: null, actual: 'really' });
  near(r.accuracy, 2 / 3 * 100);
});
test('dictation: deleted word has null actual side', () => {
  const r = alignDictation('I really like tea', 'I like tea');
  assert.equal(r.distance, 1);
  assert.deepEqual(types(r), ['match', 'delete', 'match', 'match']);
  assert.deepEqual(r.operations[1], { type: 'delete', expectedIndex: 1, actualIndex: null, expected: 'really', actual: null });
  assert.equal(r.accuracy, 75);
});
test('dictation: repeated expected words use distinct indices', () => {
  const r = alignDictation('very very good', 'very good');
  assert.equal(r.distance, 1);
  assert.deepEqual(r.operations.filter(o => o.expected !== null).map(o => o.expectedIndex), [0, 1, 2]);
  assert.equal(types(r).filter(t => t === 'delete').length, 1);
  assert.equal(types(r).filter(t => t === 'match').length, 2);
});
test('dictation: repeated actual words incur an insertion', () => {
  const r = alignDictation('go home', 'go go home');
  assert.equal(r.distance, 1);
  assert.equal(r.accuracy, 50);
  assert.equal(types(r).filter(t => t === 'insert').length, 1);
});
test('dictation: deterministic substitution preference for transposed words', () => {
  const r = alignDictation('a b', 'b a');
  assert.deepEqual(types(r), ['substitute', 'substitute']);
  assert.equal(r.distance, 2);
  assert.equal(r.accuracy, 0);
});
test('dictation: incomplete answer is penalized by missing words', () => {
  const r = alignDictation('one two three four', 'one two');
  assert.equal(r.distance, 2);
  assert.equal(r.accuracy, 50);
  assert.deepEqual(types(r), ['match', 'match', 'delete', 'delete']);
});
test('dictation: empty learner answer has zero accuracy', () => {
  const r = alignDictation('one two', ' ... ');
  assert.equal(r.distance, 2);
  assert.equal(r.accuracy, 0);
  assert.deepEqual(types(r), ['delete', 'delete']);
});
test('dictation: empty expected text has null accuracy', () => {
  const r = alignDictation(' ... ', 'one two');
  assert.equal(r.distance, 2);
  assert.equal(r.accuracy, null);
  assert.deepEqual(types(r), ['insert', 'insert']);
});
test('dictation: both empty have distance zero and accuracy null', () => {
  const r = alignDictation('', '');
  assert.equal(r.distance, 0);
  assert.equal(r.accuracy, null);
  assert.deepEqual(r.operations, []);
});
test('dictation: clamp score at zero when extra words exceed reference length', () => {
  const r = alignDictation('tea', 'coffee milk juice water');
  assert.equal(r.distance, 4);
  assert.equal(r.accuracy, 0);
});
test('dictation: mixed errors preserve both word sequences and edit count', () => {
  const r = alignDictation('I drink green tea every day', 'I like tea every sunny day today');
  assert.deepEqual(r.operations.filter(o => o.expected !== null).map(o => o.expected), r.expectedTokens);
  assert.deepEqual(r.operations.filter(o => o.actual !== null).map(o => o.actual), r.actualTokens);
  assert.equal(r.operations.filter(o => o.type !== 'match').length, r.distance);
  assert.equal(r.expectedWordCount, 6);
  assert.equal(r.actualWordCount, 7);
  assert.equal(r.distance, 4);
});
test('dictation: invalid input throws rather than silently grading', () => {
  assert.throws(() => alignDictation(null, 'a'), TypeError);
  assert.throws(() => alignDictation('a', 2), TypeError);
});
test('cloze: stable, sorted, deduplicated indices, no mutation', () => {
  const indices = [3, 1, 3];
  const a = makeCloze('I like tea today.', indices);
  assert.deepEqual(a.blankIndices, [1, 3]);
  assert.deepEqual(a.blanks, [{ tokenIndex: 1, expected: 'like' }, { tokenIndex: 3, expected: 'today' }]);
  assert.deepEqual(indices, [3, 1, 3]);
  assert.deepEqual(a, makeCloze('I like tea today.', [1, 3]));
});
test('cloze: repeated words have separate stable answer keys', () => {
  const c = makeCloze('Go, go, GO!', [0, 2]);
  assert.deepEqual(c.blanks, [{ tokenIndex: 0, expected: 'go' }, { tokenIndex: 2, expected: 'go' }]);
  assert.equal(gradeCloze(c, { 0: 'go', 2: 'GO' }).accuracy, 100);
});
test('cloze: display parts retain casing and punctuation but blank parts omit text', () => {
  const c = makeCloze('Hello, I’m here!', [1]);
  assert.deepEqual(c.parts, [
    { type: 'word', tokenIndex: 0, text: 'Hello' },
    { type: 'text', text: ', ' },
    { type: 'blank', tokenIndex: 1 },
    { type: 'text', text: ' ' },
    { type: 'word', tokenIndex: 2, text: 'here' },
    { type: 'text', text: '!' }
  ]);
});
test('cloze: index negative or outside token range throws RangeError', () => {
  for (const indices of [[-1], [2], [0, 7], [99]]) assert.throws(() => makeCloze('one two', indices), RangeError);
});
test('cloze: fractional, string, sparse, NaN and non-array indices rejected', () => {
  for (const indices of [[1.5], ['1'], [NaN], [Infinity], Array(1), '0', null]) {
    assert.throws(() => makeCloze('one two', indices), TypeError);
  }
});
test('cloze: zero blanks are legal but cannot be graded', () => {
  const c = makeCloze('one two', []);
  const r = gradeCloze(c);
  assert.deepEqual(c.blanks, []);
  assert.equal(r.accuracy, null);
  assert.equal(r.canCheck, false);
  assert.equal(r.isComplete, false);
});
test('cloze: empty text has no valid blank index', () => {
  assert.deepEqual(makeCloze('', []).parts, []);
  assert.throws(() => makeCloze('...', [0]), RangeError);
});
test('grade: case, contractions, punctuation and whitespace normalized', () => {
  const c = makeCloze("I'm learning English.", [0, 2]);
  const r = gradeCloze(c, { 0: ' I’M! ', 2: 'ENGLISH.' });
  assert.equal(r.accuracy, 100);
  assert.equal(r.correctCount, 2);
  assert.equal(r.canCheck, true);
  assert.equal(r.isComplete, true);
});
test('grade: incomplete answers cannot be submitted even if one answer correct', () => {
  const c = makeCloze('one two three', [0, 1, 2]);
  const r = gradeCloze(c, { 0: 'one', 1: ' ' });
  assert.equal(r.correctCount, 1);
  assert.equal(r.unansweredCount, 2);
  assert.equal(r.incorrectCount, 0);
  assert.equal(r.canCheck, false);
  assert.equal(r.accuracy, null);
  assert.deepEqual(r.results.map(x => x.status), ['correct', 'unanswered', 'unanswered']);
});
test('grade: all empty, null and punctuation-only disable Check', () => {
  const c = makeCloze('one two three', [0, 1, 2]);
  for (const answers of [{}, { 0: null, 1: '?!', 2: '\n' }]) {
    const r = gradeCloze(c, answers);
    assert.equal(r.unansweredCount, 3);
    assert.equal(r.canCheck, false);
    assert.equal(r.accuracy, null);
  }
});
test('grade: complete but incorrect answers can be submitted with partial score', () => {
  const r = gradeCloze(makeCloze('one two three', [0, 1]), { 0: 'one', 1: 'wrong' });
  assert.equal(r.accuracy, 50);
  assert.equal(r.correctCount, 1);
  assert.equal(r.incorrectCount, 1);
  assert.equal(r.canCheck, true);
});
test('grade: extra words inside a blank are incorrect', () => {
  const r = gradeCloze(makeCloze('I like tea', [1]), { 1: 'really like' });
  assert.equal(r.accuracy, 0);
  assert.equal(r.results[0].status, 'incorrect');
});
test('grade: unknown keys and invalid answer values are rejected', () => {
  const c = makeCloze('one two', [1]);
  assert.throws(() => gradeCloze(c, { 0: 'one' }), RangeError);
  assert.throws(() => gradeCloze(c, { 1: 42 }), TypeError);
  assert.throws(() => gradeCloze(c, ['two']), TypeError);
  assert.throws(() => gradeCloze(c, null), TypeError);
});
test('hint: first letter only and does not fill blank or alter score', () => {
  const c = makeCloze('I really like tea', [1, 3]);
  const answers = { 3: 'tea' };
  const snapshot = JSON.stringify(c);
  const before = gradeCloze(c, answers);
  assert.deepEqual(hintCloze(c, 1), { tokenIndex: 1, prefix: 'r' });
  assert.deepEqual(hintCloze(c, 1), { tokenIndex: 1, prefix: 'r' });
  assert.deepEqual(gradeCloze(c, answers), before);
  assert.deepEqual(answers, { 3: 'tea' });
  assert.equal(JSON.stringify(c), snapshot);
});
test('hint: contraction and one-letter word reveal only first character', () => {
  const c = makeCloze("I don't know", [0, 1]);
  assert.deepEqual(hintCloze(c, 0), { tokenIndex: 0, prefix: 'i' });
  assert.deepEqual(hintCloze(c, 1), { tokenIndex: 1, prefix: 'd' });
});
test('hint: invalid indices cannot reveal unselected words', () => {
  const c = makeCloze('one two', [1]);
  assert.throws(() => hintCloze(c, 0), RangeError);
  assert.throws(() => hintCloze(c, -1), RangeError);
  assert.throws(() => hintCloze(c, '1'), TypeError);
});
test('cloze: frozen input answers and model are not mutated by grading or hints', () => {
  const c = makeCloze('one two', Object.freeze([0, 1]));
  c.blanks.forEach(Object.freeze);
  Object.freeze(c.blanks);
  Object.freeze(c);
  const answers = Object.freeze({ 0: 'one', 1: 'two' });
  assert.equal(gradeCloze(c, answers).accuracy, 100);
  assert.equal(hintCloze(c, 1).prefix, 't');
});
test('normalize: Latin accented words, symbols and emoji', () => {
  assert.deepEqual(normalizeTokens('Café ☕, tiếng Việt! 2×3.'), ['caf\u00e9', 'tiếng', 'việt', '2', '3']);
});
test('hint: a later manually typed correct answer gets ordinary credit, no bonus', () => {
  const c = makeCloze('study English', [0]);
  assert.equal(gradeCloze(c).accuracy, null);
  assert.deepEqual(hintCloze(c, 0), { tokenIndex: 0, prefix: 's' });
  assert.equal(gradeCloze(c, { 0: 's' }).accuracy, 0);
  assert.equal(gradeCloze(c, { 0: 'study' }).accuracy, 100);
});

test('Large dictation input is bounded before allocating the alignment table', () => {
  assert.throws(() => alignDictation('word '.repeat(501), 'word'), /500/);
});
