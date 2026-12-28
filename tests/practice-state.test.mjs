import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// Test the exact .js source as an ES module even in a CommonJS package / Node 18+.
// The module has no relative imports, so a data URL is sufficient. No dependencies.
const source = await readFile(new URL('../js/domain/practice-state.js', import.meta.url), 'utf8');
const { mergePractice, practiceKey } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));

const snapshot = overrides => Object.assign({
  draft: '', status: 'in-progress', result: null, revealed: false, hinted: false,
  attemptIds: [], best: 0
}, overrides);
const completed = () => snapshot({
  draft: 'tea', status: 'completed', result: { accuracy: 100 },
  revealed: true, hinted: true, attemptIds: ['attempt-a'], attempts: 1, best: 100
});
const cue = overrides => Object.assign({ id: 'cue-1', text: 'I like tea and tea.', targetWords: ['tea'] }, overrides);

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.keys(value).forEach(key => deepFreeze(value[key]));
  }
  return value;
}

test('retry resets current completion, feedback and assistance but retains history', () => {
  const old = completed();
  const next = mergePractice(old, snapshot({ status: 'in-progress' }));
  assert.equal(next.status, 'in-progress');
  assert.equal(next.draft, '');
  assert.equal(next.result, null);
  assert.equal(next.revealed, false);
  assert.equal(next.hinted, false);
  assert.equal(next.attempts, 1);
  assert.equal(next.best, 100);
  assert.deepEqual(next.attemptIds, ['attempt-a']);
});

test('omitted current fields do not leak stale completion/result into full snapshot', () => {
  const next = mergePractice(completed(), { attemptIds: [], status: 'in-progress' });
  for (const key of ['draft', 'result', 'revealed', 'hinted']) {
    assert.equal(Object.prototype.hasOwnProperty.call(next, key), false);
  }
  assert.equal(next.status, 'in-progress');
});

test('idempotent repeated writes and duplicate IDs count once', () => {
  const incoming = snapshot({ attemptIds: ['a', 'a'], attempts: 999, best: 80 });
  const once = mergePractice(null, incoming);
  const twice = mergePractice(once, incoming);
  assert.deepEqual(twice, once);
  assert.equal(twice.attempts, 1);
  assert.deepEqual(twice.attemptIds, ['a']);
});

test('legacy attempts with no IDs remain; new attempts increase count only once', () => {
  const legacy = { attempts: 5, best: 60, status: 'completed' };
  const saved = mergePractice(legacy, snapshot({ attemptIds: ['new-a'], attempts: 6, best: 80 }));
  const again = mergePractice(saved, snapshot({ attemptIds: ['new-a', 'new-a'] }));
  assert.equal(saved.attempts, 6);
  assert.equal(again.attempts, 6);
  assert.deepEqual(again.attemptIds, ['new-a']);
  assert.equal(again.best, 80);
});

test('legacy anonymous count is unchanged by plain draft save', () => {
  const next = mergePractice({ attempts: 7, best: 50 }, snapshot({ attempts: 999 }));
  assert.equal(next.attempts, 7);
  assert.deepEqual(next.attemptIds, []);
});

test('two tabs add unseen IDs even with stale local attempt counters', () => {
  const base = { attempts: 3, attemptIds: ['old-a'], best: 50 };
  const tabA = snapshot({ attemptIds: ['old-a', 'tab-a'], attempts: 4, best: 85, draft: 'A' });
  const tabB = snapshot({ attemptIds: ['old-a', 'tab-b'], attempts: 4, best: 70, draft: 'B' });
  const aThenB = mergePractice(mergePractice(base, tabA), tabB);
  const bThenA = mergePractice(mergePractice(base, tabB), tabA);
  assert.equal(aThenB.attempts, 5);
  assert.equal(bThenA.attempts, 5);
  assert.deepEqual(new Set(aThenB.attemptIds), new Set(['old-a', 'tab-a', 'tab-b']));
  assert.deepEqual(new Set(bThenA.attemptIds), new Set(aThenB.attemptIds));
  assert.equal(aThenB.best, 85);
  assert.equal(bThenA.best, 85);
  assert.equal(aThenB.draft, 'B');
  assert.equal(bThenA.draft, 'A');
});

test('failed write can be retried as a plain save if the pending attempt ID is retained', () => {
  const old = { attempts: 4, attemptIds: ['old'], best: 50 };
  const check = snapshot({ attemptIds: ['pending'], best: 100, result: { accuracy: 100 }, status: 'completed' });
  // A failed transaction does not persist the calculated record.
  const unsaved = mergePractice(old, check);
  assert.equal(unsaved.attempts, 5);
  assert.equal(old.attempts, 4);
  const laterSave = snapshot({ attemptIds: ['pending'], best: 100, draft: 'new draft' });
  const saved = mergePractice(old, laterSave);
  assert.equal(saved.attempts, 5);
  assert.equal(saved.best, 100);
  assert.equal(saved.draft, 'new draft');
  assert.equal(mergePractice(saved, laterSave).attempts, 5);
});

test('without retained pending ID, helper cannot reconstruct a failed check', () => {
  const next = mergePractice({ attempts: 4, best: 50 }, snapshot({ attempts: 5 }));
  assert.equal(next.attempts, 4);
});

test('best is monotonic, including retries and lower-scoring attempts', () => {
  const old = completed();
  const low = mergePractice(old, snapshot({ attemptIds: ['attempt-b'], best: 25, result: { accuracy: 25 } }));
  assert.equal(low.best, 100);
  assert.equal(low.result.accuracy, 25);
  assert.equal(low.attempts, 2);
  assert.equal(mergePractice(low, snapshot({ best: null })).best, 100);
  assert.equal(mergePractice({}, snapshot({ best: 75 })).best, 75);
});

test('missing old counter falls back to unique stored IDs without counting repeats', () => {
  const old = { attemptIds: ['a', 'a', 'b'] };
  const next = mergePractice(old, snapshot({ attemptIds: ['b', 'c', 'c'] }));
  assert.equal(next.attempts, 3);
  assert.deepEqual(next.attemptIds, ['a', 'b', 'c']);
});

test('inconsistent old count fails explicitly instead of increasing without a new ID', () => {
  assert.throws(() => mergePractice({ attempts: 1, attemptIds: ['a', 'b'] }, {}), RangeError);
});

test('plain save, hint, reveal and skip without fresh IDs do not add attempts', () => {
  const old = completed();
  let next = old;
  for (const change of [{ hinted: true }, { revealed: true }, { status: 'skipped' }, { draft: 'tea' }]) {
    next = mergePractice(next, snapshot(change));
    assert.equal(next.attempts, 1);
    assert.equal(next.best, 100);
  }
});

test('unknown persisted fields survive stale input, new extension fields survive too', () => {
  const metadata = { duration: 5, tags: ['review'] };
  const next = mergePractice({ attempts: 2, custom: metadata, version: 9 }, snapshot({
    custom: { duration: 1 }, version: 2, extension: 'new', attempts: 100
  }));
  assert.deepEqual(next.custom, metadata);
  assert.equal(next.version, 9);
  assert.equal(next.extension, 'new');
  assert.equal(next.attempts, 2);
});

test('does not mutate either input, including frozen arrays and objects', () => {
  const old = deepFreeze(completed());
  const incoming = deepFreeze(snapshot({ attemptIds: ['attempt-b'], draft: { text: 'coffee' } }));
  const beforeOld = JSON.stringify(old);
  const beforeIncoming = JSON.stringify(incoming);
  const next = mergePractice(old, incoming);
  assert.equal(JSON.stringify(old), beforeOld);
  assert.equal(JSON.stringify(incoming), beforeIncoming);
  assert.notEqual(next, old);
  assert.notEqual(next.attemptIds, old.attemptIds);
  assert.notEqual(next.attemptIds, incoming.attemptIds);
});

test('new record defaults to zero counters and empty IDs', () => {
  const next = mergePractice(undefined, {});
  assert.deepEqual(next, { attempts: 0, best: 0, attemptIds: [] });
});

test('reject invalid attempts, scores and IDs instead of silently corrupting data', () => {
  assert.throws(() => mergePractice({ attempts: -1 }, {}), RangeError);
  assert.throws(() => mergePractice({ attempts: 1.5 }, {}), RangeError);
  assert.throws(() => mergePractice({ attempts: Number.MAX_SAFE_INTEGER }, { attemptIds: ['a'] }), RangeError);
  assert.throws(() => mergePractice({}, { best: Infinity }), RangeError);
  assert.throws(() => mergePractice({}, { attemptIds: [''] }), TypeError);
  assert.throws(() => mergePractice({}, { attemptIds: 'abc' }), TypeError);
  assert.throws(() => mergePractice({}, null), TypeError);
});

test('preserves JSON __proto__ as an own field without changing the result prototype', () => {
  const old = JSON.parse('{"__proto__":{"custom":true}}');
  const next = mergePractice(old, {});
  assert.equal(Object.getPrototypeOf(next), Object.prototype);
  assert.equal(Object.prototype.hasOwnProperty.call(next, '__proto__'), true);
  assert.deepEqual(next.__proto__, { custom: true });
});

test('practiceKey deterministic for same cue and mode; supports documented aliases', () => {
  const original = cue();
  assert.equal(practiceKey(original, 'cloze'), practiceKey(cue(), 'cloze'));
  assert.equal(practiceKey(original, 'cloze'), practiceKey({ cueId: original.id, sourceText: original.text, targetWords: original.targetWords }, 'cloze'));
});

test('key changes for cue ID, exact source text and mode', () => {
  const original = practiceKey(cue(), 'cloze');
  assert.notEqual(original, practiceKey(cue({ id: 'cue-2' }), 'cloze'));
  assert.notEqual(original, practiceKey(cue({ text: 'I like tea and coffee.' }), 'cloze'));
  assert.notEqual(original, practiceKey(cue(), 'dictation'));
});

test('changed targetWords invalidate old cloze state, including order and duplicates', () => {
  const original = practiceKey(cue({ targetWords: ['tea', 'and'] }), 'cloze');
  assert.notEqual(original, practiceKey(cue({ targetWords: ['and', 'tea'] }), 'cloze'));
  assert.notEqual(original, practiceKey(cue({ targetWords: ['tea', 'and', 'tea'] }), 'cloze'));
  assert.notEqual(original, practiceKey(cue({ targetWords: ['tea', 'like'] }), 'cloze'));
  assert.notEqual(practiceKey(cue({ targetWords: [2] }), 'cloze'), practiceKey(cue({ targetWords: [4] }), 'cloze'));
});

test('changed targetWords also change the key for dictation (explicit revision policy)', () => {
  assert.notEqual(practiceKey(cue(), 'dictation'), practiceKey(cue({ targetWords: ['like'] }), 'dictation'));
});

test('target objects have stable key order and changed target position changes key', () => {
  const one = cue({ targetWords: [{ word: 'tea', index: 2 }] });
  const same = cue({ targetWords: [{ index: 2, word: 'tea' }] });
  const changed = cue({ targetWords: [{ index: 4, word: 'tea' }] });
  assert.equal(practiceKey(one, 'cloze'), practiceKey(same, 'cloze'));
  assert.notEqual(practiceKey(one, 'cloze'), practiceKey(changed, 'cloze'));
});

test('optional targetWords absent, null and empty are equivalent', () => {
  const missing = { id: 'cue', sourceText: 'Hello.' };
  const empty = Object.assign({}, missing, { targetWords: [] });
  const nil = Object.assign({}, missing, { targetWords: null });
  assert.equal(practiceKey(missing, 'cloze'), practiceKey(empty, 'cloze'));
  assert.equal(practiceKey(nil, 'cloze'), practiceKey(empty, 'cloze'));
});

test('JSON key encoding avoids delimiter collisions and preserves ID type', () => {
  const left = { id: 'a|b', text: 'c', targetWords: [] };
  const right = { id: 'a', text: 'b|c', targetWords: [] };
  assert.notEqual(practiceKey(left, 'cloze'), practiceKey(right, 'cloze'));
  assert.notEqual(practiceKey(cue({ id: 1 }), 'cloze'), practiceKey(cue({ id: '1' }), 'cloze'));
  assert.deepEqual(JSON.parse(practiceKey(left, 'cloze')), ['practice:v2', 'a|b', 'c', 'cloze', []]);
});

test('reject invalid or ambiguous cue fields and non-JSON targets', () => {
  assert.throws(() => practiceKey({}, 'cloze'), TypeError);
  assert.throws(() => practiceKey(cue({ cueId: 'different' }), 'cloze'), TypeError);
  assert.throws(() => practiceKey(cue({ sourceText: 'different' }), 'cloze'), TypeError);
  assert.throws(() => practiceKey(cue(), ' '), TypeError);
  assert.throws(() => practiceKey(cue({ targetWords: 'tea' }), 'cloze'), TypeError);
  assert.throws(() => practiceKey(cue({ targetWords: [undefined] }), 'cloze'), TypeError);
  assert.throws(() => practiceKey(cue({ targetWords: Array(1) }), 'cloze'), TypeError);
  const cycle = [];
  cycle.push(cycle);
  assert.throws(() => practiceKey(cue({ targetWords: cycle }), 'cloze'), TypeError);
});

test('key generation does not sort or mutate the caller targetWords', () => {
  const original = deepFreeze(cue({ targetWords: [{ word: 'tea', index: 4 }, 'like', 'tea'] }));
  const before = JSON.stringify(original);
  practiceKey(original, 'cloze');
  assert.equal(JSON.stringify(original), before);
});

test('Cloze edits replace stale answers while extension fields survive', () => {
  const merged = mergePractice(
    { answers: { 0: 'old' }, indices: [0], skipped: true, custom: 'keep' },
    { answers: { 0: 'new' }, indices: [0], skipped: false, status: 'learning' },
  );
  assert.deepEqual(merged.answers, { 0: 'new' });
  assert.equal(merged.skipped, false);
  assert.equal(merged.custom, 'keep');
});
