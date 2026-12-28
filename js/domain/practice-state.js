/**
 * LinguaFlow / P3.1 - pure practice-state helpers (ES2015 modules).
 * No DOM, player, clock, storage, API calls or dependencies.
 *
 * Incoming is the CURRENT full exercise snapshot, not a partial draft patch.
 * The controller must retain each check's attempt ID until a successful save.
 */

const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
const CURRENT_FIELDS = ['draft', 'status', 'result', 'revealed', 'hinted', 'answers', 'indices', 'skipped'];

function requireRecord(value, name) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError(name + ' must be an object');
  }
}

function readAttemptIds(value, name) {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) throw new TypeError(name + ' must be an array');
  const ids = new Set();
  for (let i = 0; i < value.length; i += 1) {
    const id = value[i];
    if (typeof id !== 'string' || id.trim() === '') {
      throw new TypeError(name + ' must contain non-empty string IDs');
    }
    ids.add(id);
  }
  return Array.from(ids);
}

function readAttempts(value, trackedCount) {
  if (value === undefined || value === null) return trackedCount;
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError('previous.attempts must be a non-negative safe integer');
  }
  if (value < trackedCount) {
    throw new RangeError('previous.attempts is smaller than its tracked ID count');
  }
  return value;
}

function readBest(value, name) {
  if (value === undefined || value === null) return 0;
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new RangeError(name + ' must be a finite non-negative number');
  }
  return value;
}

// Define an own data property, including when a JSON key is named __proto__.
function put(record, key, value) {
  Object.defineProperty(record, key, {
    value: value, enumerable: true, configurable: true, writable: true
  });
}

/**
 * Merge one practice record inside the caller's existing api.transaction.
 *
 * previous: latest persisted record for THIS practiceKey (null/undefined if new).
 * incoming: full current snapshot + ALL attempt IDs pending/relevant to this save.
 * Each attempt ID identifies one actual Check, not a save, Hint, Reveal, Skip or Retry.
 * Existing anonymous legacy attempts are counted but must NOT be backfilled with IDs.
 * incoming.attempts is deliberately ignored: a stale tab's counter is not authoritative.
 * Missing current-snapshot fields are removed rather than inherited from an old attempt.
 * Unknown old fields win over stale incoming values; new extension fields are retained.
 * Returns a new record and a new attemptIds array. Other values are shared read-only.
 * Does not order snapshots, grant learning credit, migrate keys or perform retries.
 */
export function mergePractice(previous, incoming) {
  const old = previous === undefined || previous === null ? {} : previous;
  requireRecord(old, 'previous');
  requireRecord(incoming, 'incoming');

  const oldIds = readAttemptIds(old.attemptIds, 'previous.attemptIds');
  const newIds = readAttemptIds(incoming.attemptIds, 'incoming.attemptIds');
  const union = new Set(oldIds);
  newIds.forEach(id => union.add(id));

  // Keep the old counter, including anonymous legacy attempts. If absent,
  // the old unique ID count is the baseline. Reject an inconsistent old counter
  // rather than increasing it without a new ID.
  const unseen = union.size - oldIds.length;
  const attempts = readAttempts(old.attempts, oldIds.length) + unseen;
  if (!Number.isSafeInteger(attempts)) throw new RangeError('attempt counter overflow');
  const best = Math.max(readBest(old.best, 'previous.best'), readBest(incoming.best, 'incoming.best'));

  // Preserve the persisted record's unknown fields even if a tab sends stale copies.
  const merged = {};
  Object.keys(incoming).forEach(key => put(merged, key, incoming[key]));
  Object.keys(old).forEach(key => put(merged, key, old[key]));
  CURRENT_FIELDS.forEach(key => {
    if (own(incoming, key)) put(merged, key, incoming[key]);
    else delete merged[key];
  });
  merged.attemptIds = Array.from(union);
  merged.attempts = attempts;
  merged.best = best;
  return merged;
}

// Stable JSON for targetWords (ordered arrays, sorted plain-object keys).
// Reject non-JSON values, holes and cycles rather than silently colliding keys.
function canonicalJSON(value, ancestors) {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') {
    return JSON.stringify(value);
  }
  if (typeof value === 'number' && Number.isFinite(value)) return JSON.stringify(value);
  if (typeof value !== 'object' || value === null) {
    throw new TypeError('targetWords must contain JSON-compatible values');
  }
  if (ancestors.has(value)) throw new TypeError('targetWords must not contain cycles');
  ancestors.add(value);
  let encoded;
  if (Array.isArray(value)) {
    const items = [];
    for (let i = 0; i < value.length; i += 1) {
      if (!own(value, i)) throw new TypeError('targetWords must not contain array holes');
      items.push(canonicalJSON(value[i], ancestors));
    }
    encoded = '[' + items.join(',') + ']';
  } else {
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null) {
      throw new TypeError('targetWords objects must be plain JSON objects');
    }
    encoded = '{' + Object.keys(value).sort().map(key =>
      JSON.stringify(key) + ':' + canonicalJSON(value[key], ancestors)
    ).join(',') + '}';
  }
  ancestors.delete(value);
  return encoded;
}

/**
 * Versioned, collision-safe key for a cue's exercise revision.
 * Supported cue fields: id (or cueId), sourceText (or text), targetWords (optional array).
 * Aliases must agree if both are supplied. ID type and exact source text are retained.
 * Target order and duplicates matter; missing/null targetWords means [].
 * All modes include targetWords, so a changed target list invalidates the key.
 * JSON encoding avoids delimiter collisions; no hashing or normalization of source text.
 * Old key migration is intentionally outside this helper.
 */
export function practiceKey(cue, mode) {
  requireRecord(cue, 'cue');
  if (typeof mode !== 'string' || mode.trim() === '') {
    throw new TypeError('mode must be a non-empty string');
  }
  if (cue.id !== undefined && cue.cueId !== undefined && cue.id !== cue.cueId) {
    throw new TypeError('cue.id and cue.cueId disagree');
  }
  if (cue.sourceText !== undefined && cue.text !== undefined && cue.sourceText !== cue.text) {
    throw new TypeError('cue.sourceText and cue.text disagree');
  }
  const id = cue.id === undefined ? cue.cueId : cue.id;
  const sourceText = cue.sourceText === undefined ? cue.text : cue.sourceText;
  if (!((typeof id === 'string' && id.trim() !== '') || Number.isSafeInteger(id))) {
    throw new TypeError('cue requires a stable string or integer ID');
  }
  if (typeof sourceText !== 'string') throw new TypeError('cue requires source text');
  const targets = cue.targetWords === undefined || cue.targetWords === null ? [] : cue.targetWords;
  if (!Array.isArray(targets)) throw new TypeError('cue.targetWords must be an array');
  return '[' + [JSON.stringify('practice:v2'), JSON.stringify(id), JSON.stringify(sourceText),
    JSON.stringify(mode), canonicalJSON(targets, new Set())].join(',') + ']';
}
