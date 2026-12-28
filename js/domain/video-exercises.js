/**
 * LinguaFlow / CSE122 / P3: pure exercise algorithms (ES2015 / ES6 modules).
 * No DOM, network, storage, timers, randomness or third-party dependencies.
 * Word indices always refer to normalized tokens (zero-based), not characters.
 */

// NFC preserves accented letters; apostrophes inside contractions are kept.
function canonicalText(text) {
  if (typeof text !== 'string') throw new TypeError('text must be a string');
  return text.normalize('NFC')
    .replace(/[\u2018\u2019\u02BC\uFF07]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

// English/Latin-script words, digits and combining accents. Explicit ranges
// keep the tokenizer ES2015-compatible (no ES2018 Unicode property escapes).
// Hyphens and other punctuation separate words; surrounding punctuation is ignored.
function wordPattern() {
  const base = 'A-Za-z0-9\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u024F\\u1E00-\\u1EFF';
  const word = `[${base}][${base}\\u0300-\\u036F]*`;
  return new RegExp(`${word}(?:'${word})*`, 'g');
}

/** @param {string} text @returns {string[]} normalized words */
export function normalizeTokens(text) {
  return (canonicalText(text).match(wordPattern()) || [])
    .map(word => word.toLowerCase());
}

/**
 * Word-level Levenshtein alignment from expected to actual.
 * Each substitution, insertion and deletion costs 1; matches cost 0.
 * Deterministic tie-breaking: match, substitute, delete, insert.
 * Missing sides and their indices are null. Accuracy is not rounded.
 * @param {string} expectedText reference transcript cue
 * @param {string} actualText learner's answer
 */
export function alignDictation(expectedText, actualText) {
  const expectedTokens = normalizeTokens(expectedText);
  const actualTokens = normalizeTokens(actualText);
  // Bảng so khớp có kích thước m × n, giới hạn để ô nhập dài không làm treo trang.
  if (expectedTokens.length > 500 || actualTokens.length > 500)
    throw new RangeError("Mỗi câu luyện tối đa 500 từ.");
  const m = expectedTokens.length;
  const n = actualTokens.length;

  // dp[i][j]: minimum edits for the first i expected and j actual words.
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = expectedTokens[i - 1] === actualTokens[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j - 1] + cost,
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1
      );
    }
  }

  const operations = [];
  let i = m;
  let j = n;
  const append = (type, expectedIndex, actualIndex) => {
    operations.push({
      type,
      expectedIndex,
      actualIndex,
      expected: expectedIndex === null ? null : expectedTokens[expectedIndex],
      actual: actualIndex === null ? null : actualTokens[actualIndex]
    });
  };

  // Walk backward through an optimal path; reverse to get reading order.
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && expectedTokens[i - 1] === actualTokens[j - 1]
        && dp[i][j] === dp[i - 1][j - 1]) {
      append('match', --i, --j);
    } else if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + 1) {
      append('substitute', --i, --j);
    } else if (i > 0 && dp[i][j] === dp[i - 1][j] + 1) {
      append('delete', --i, null);
    } else {
      append('insert', null, --j);
    }
  }
  operations.reverse();

  const distance = dp[m][n];
  return {
    expectedTokens,
    actualTokens,
    expectedWordCount: m,
    actualWordCount: n,
    operations,
    distance,
    accuracy: m === 0 ? null : Math.max(0, 1 - distance / m) * 100
  };
}

/**
 * Construct a deterministic cloze from a transcript cue and selected word indices.
 * Duplicate indices are removed and sorted. No random blank selection.
 * Empty selections are legal (no exercise). Invalid indices throw.
 * parts preserves display casing and punctuation (after whitespace/apostrophe normalization).
 * A blank part has no text, but its answer exists in the in-memory model.
 * @param {string} text
 * @param {number[]} blankIndices zero-based normalized word positions
 */
export function makeCloze(text, blankIndices) {
  const source = canonicalText(text);
  const tokens = normalizeTokens(source);
  if (!Array.isArray(blankIndices)) throw new TypeError('blankIndices must be an array');
  // for...of also rejects sparse arrays (their holes yield undefined).
  for (const index of blankIndices) {
    if (!Number.isInteger(index)) throw new TypeError('blank indices must be integers');
    if (index < 0 || index >= tokens.length) {
      throw new RangeError(`blank index ${index} is outside the token range`);
    }
  }
  const indices = Array.from(new Set(blankIndices)).sort((a, b) => a - b);
  const selected = new Set(indices);
  const parts = [];
  const pattern = wordPattern();
  let cursor = 0;
  let tokenIndex = 0;
  let match;
  while ((match = pattern.exec(source)) !== null) {
    if (match.index > cursor) {
      parts.push({ type: 'text', text: source.slice(cursor, match.index) });
    }
    if (selected.has(tokenIndex)) {
      parts.push({ type: 'blank', tokenIndex });
    } else {
      parts.push({ type: 'word', tokenIndex, text: match[0] });
    }
    cursor = match.index + match[0].length;
    tokenIndex++;
  }
  if (cursor < source.length) parts.push({ type: 'text', text: source.slice(cursor) });

  return {
    tokens,
    blankIndices: indices,
    blanks: indices.map(index => ({ tokenIndex: index, expected: tokens[index] })),
    parts
  };
}

function requireCloze(cloze) {
  if (!cloze || !Array.isArray(cloze.blanks)) {
    throw new TypeError('cloze must be a model created by makeCloze');
  }
}

/**
 * Grade typed answers by stable token index, e.g. { 0: 'hello', 3: 'world' }.
 * Missing, whitespace-only, or punctuation-only values count as unanswered.
 * More than one normalized word in an answer is incorrect.
 * Incomplete exercises have accuracy=null and canCheck=false; the UI must
 * not submit them. correctCount remains available for preview/testing.
 * Unknown answer indices or non-string values (except null) throw.
 */
export function gradeCloze(cloze, answers = {}) {
  requireCloze(cloze);
  if (!answers || typeof answers !== 'object' || Array.isArray(answers)) {
    throw new TypeError('answers must be an object keyed by token index');
  }
  const validKeys = new Set(cloze.blanks.map(blank => String(blank.tokenIndex)));
  for (const key of Object.keys(answers)) {
    if (!validKeys.has(key)) throw new RangeError(`answer index ${key} is not a blank`);
  }

  const results = cloze.blanks.map(({ tokenIndex, expected }) => {
    const key = String(tokenIndex);
    const raw = Object.prototype.hasOwnProperty.call(answers, key) ? answers[key] : '';
    const tokens = normalizeTokens(raw == null ? '' : raw);
    const actual = tokens.join(' ');
    const status = tokens.length === 0 ? 'unanswered'
      : tokens.length === 1 && actual === expected ? 'correct' : 'incorrect';
    return { tokenIndex, expected, actual, status };
  });
  const total = results.length;
  const correctCount = results.filter(result => result.status === 'correct').length;
  const unansweredCount = results.filter(result => result.status === 'unanswered').length;
  const incorrectCount = total - correctCount - unansweredCount;
  const isComplete = total > 0 && unansweredCount === 0;
  return {
    results,
    total,
    correctCount,
    incorrectCount,
    unansweredCount,
    isComplete,
    canCheck: isComplete,
    accuracy: isComplete ? correctCount / total * 100 : null
  };
}

/**
 * Reveal only the first character of a selected blank, without modifying the
 * model, answers, grade, or progress. For a one-letter word, its first letter
 * necessarily reveals the word. A hint is not an answer submission.
 */
export function hintCloze(cloze, tokenIndex) {
  requireCloze(cloze);
  if (!Number.isInteger(tokenIndex)) throw new TypeError('tokenIndex must be an integer');
  const blank = cloze.blanks.find(item => item.tokenIndex === tokenIndex);
  if (!blank) throw new RangeError(`token index ${tokenIndex} is not a blank`);
  return { tokenIndex, prefix: Array.from(blank.expected)[0] };
}
