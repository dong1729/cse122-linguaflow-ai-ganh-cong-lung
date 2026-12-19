// node scripts/build-lexicon.mjs /path/to/dictionary_en_vi.db
// The derived word lists in assets/lexicon remain CC BY-SA 4.0. See ATTRIBUTION.md.
import { DatabaseSync } from "node:sqlite";
import { writeFileSync, mkdirSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { bucket, normalizeTerm } from "../js/domain/lexicon.js";
const source = new DatabaseSync(process.argv[2], { readOnly: true });
source.exec("PRAGMA trusted_schema=OFF");
const root = new URL("../assets/lexicon/", import.meta.url);
mkdirSync(root, { recursive: true });
const ipa = new Map();
for (const row of source
  .prepare("SELECT word_id,ipa FROM pronunciations WHERE ipa<>'' ORDER BY id")
  .iterate()) {
  if (!ipa.has(row.word_id)) ipa.set(row.word_id, row.ipa);
}
const slices = new Map();
function record(language, word, key, init) {
  const file = language + "-" + bucket(word);
  if (!slices.has(file)) slices.set(file, Object.create(null));
  return (slices.get(file)[key] ??= init);
}
const query = source.prepare(`SELECT w.id,w.word,d.definition,d.pos,wd.example FROM words w
 JOIN word_definitions wd ON wd.word_id=w.id JOIN definitions d ON d.id=wd.definition_id
 WHERE w.lang_code='en' ORDER BY wd.id`);
let senses = 0;
for (const { id, word, definition, pos, example } of query.iterate()) {
  const key = normalizeTerm(word);
  if (!key || !definition) continue;
  const entry = record("en", key, key, [word, ipa.get(id) || "", []]);
  entry[2].push([pos, definition, example || ""]);
  senses++;
  for (let term of definition.split(/[;,]/)) {
    term = normalizeTerm(term.replace(/\([^()]*\)/g, " ").replace(/[.!?]+$/, ""));
    if (!/^[\p{L}][\p{L} '-]{0,38}$/u.test(term) || term.split(" ").length > 6) continue;
    const words = record("vi", term, term, []);
    if (words.length < 10 && !words.includes(word)) words.push(word);
  }
}
let en = 0,
  vi = 0;
for (const [file, entries] of slices) {
  const sorted = Object.keys(entries).sort();
  if (file.startsWith("en-")) en += sorted.length;
  else vi += sorted.length;
  const json = JSON.stringify(Object.fromEntries(sorted.map((k) => [k, entries[k]])));
  writeFileSync(new URL(file + ".json.gz", root), gzipSync(json, { level: 9 }));
}
console.log({ en, vi, senses });
source.close();
