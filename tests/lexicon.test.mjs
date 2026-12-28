import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { normalizeTerm, bucket, findLocal, headwords, reverseLookup } from "../js/domain/lexicon.js";
import { revealCue } from "../js/learning/transcript-view.js";

const root = new URL("../assets/lexicon/", import.meta.url);
const decode = (file) => JSON.parse(gunzipSync(readFileSync(new URL(file, root))));
const read = (lang, key) => decode(lang + "-" + bucket(key) + ".json.gz");

test("Lexicon files are readable and terms are indexed by the right letter", () => {
  const count = { en: 0, vi: 0 };
  for (const file of readdirSync(root).filter((name) => name.endsWith(".json.gz"))) {
    const keys = Object.keys(decode(file)),
      lang = file.slice(0, 2);
    assert.ok(keys.length);
    assert.ok(
      keys.every((key) => file === lang + "-" + bucket(key) + ".json.gz"),
      file,
    );
    count[lang] += keys.length;
  }
  assert.ok(count.en >= 100000 && count.vi >= 100000);
});
test("Video vocabulary resolves inflections to meaningful entries", async () => {
  for (const [term, base] of [
    [" explaining ", "explain"],
    ["IGNORED", "ignore"],
  ]) {
    const result = await findLocal(term, read);
    assert.equal(normalizeTerm(result.lemma), base);
    assert.ok(result.meaning && result.phonetic);
  }
  assert.equal(await findLocal("__proto__", read), null);
  assert.ok(headwords("studied").includes("study"));
  assert.ok(headwords("swimming").includes("swim"));
  assert.ok(headwords("written").includes("write"));
});
test("Vietnamese search keeps accents and normalizes spaces", async () => {
  assert.equal(bucket("Đúng"), "d");
  assert.equal((await reverseLookup("giải  thích".normalize("NFD"), read))[0], "explain");
  assert.equal((await reverseLookup("Thư viện", read))[0], "library");
  assert.ok((await reverseLookup("con mèo", read)).includes("cat"));
});
test("The active cue is positioned within the scroll area, independently of the header", () => {
  const box = { clientHeight: 380, scrollTop: 20, getBoundingClientRect: () => ({ top: 88 }) };
  const cue = { offsetHeight: 80, getBoundingClientRect: () => ({ top: 800 }) };
  revealCue(box, cue);
  assert.equal(800 - 88 - (box.scrollTop - 20), 120);
  const before = box.scrollTop;
  box.clientHeight = 0;
  revealCue(box, cue);
  assert.equal(box.scrollTop, before);
});
