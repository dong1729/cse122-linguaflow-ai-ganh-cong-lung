// One initial letter per compressed file. No external request for local searches.
export const normalizeTerm = (value) =>
  String(value ?? "")
    .normalize("NFC")
    .trim()
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, " ");
export function bucket(value) {
  const first = normalizeTerm(value).normalize("NFD").replace("đ", "d").charAt(0);
  return /^[a-z]$/.test(first) ? first : "other";
}
const exceptions = {
  am: "be",
  is: "be",
  are: "be",
  was: "be",
  were: "be",
  been: "be",
  has: "have",
  had: "have",
  does: "do",
  did: "do",
  done: "do",
  went: "go",
  gone: "go",
  took: "take",
  taken: "take",
  wrote: "write",
  written: "write",
  said: "say",
  spoke: "speak",
  spoken: "speak",
  made: "make",
  told: "tell",
  saw: "see",
  seen: "see",
  thought: "think",
  bought: "buy",
  knew: "know",
  known: "know",
  children: "child",
  men: "man",
  women: "woman",
  gave: "give",
  given: "give",
  lost: "lose",
  got: "get",
  ran: "run",
  felt: "feel",
  ate: "eat",
  eaten: "eat",
  brought: "bring",
  found: "find",
  left: "leave",
  heard: "hear",
  better: "good",
  best: "good",
};
export function headwords(term) {
  const word = normalizeTerm(term),
    keys = [word];
  if (!/^[a-z]+$/.test(word)) return keys;
  if (Object.hasOwn(exceptions, word)) keys.push(exceptions[word]);
  if (/(ies|ied)$/.test(word)) keys.push(word.slice(0, -3) + "y");
  if (/(ing|ed)$/.test(word)) {
    const stem = word.replace(/(ing|ed)$/, "");
    if (/([^aeiou])\1$/.test(stem)) keys.push(stem.slice(0, -1));
    keys.push(stem + "e", stem);
  }
  if (/s$/.test(word)) keys.push(word.slice(0, -1));
  if (/es$/.test(word)) keys.push(word.slice(0, -2));
  return [...new Set(keys.filter((k) => k === word || k.length > 1))];
}
const lists = new Map();
async function loadSlice(language, key) {
  if (language === "vi" && bucket(key) === "other") return {};
  const id = language + "-" + bucket(key);
  if (lists.has(id)) return lists.get(id);
  if (lists.size >= 5) lists.delete(lists.keys().next().value);
  const task = fetch(new URL("../../assets/lexicon/" + id + ".json.gz", import.meta.url))
    .then(async (r) => {
      if (!r.ok) throw Error("Không tải được dữ liệu từ điển.");
      const bytes = new Uint8Array(await r.arrayBuffer());
      const raw = new Response(bytes);
      if (bytes[0] !== 31 || bytes[1] !== 139) return raw.json();
      return new Response(raw.body.pipeThrough(new DecompressionStream("gzip"))).json();
    })
    .catch((e) => {
      lists.delete(id);
      throw e;
    });
  lists.set(id, task);
  return task;
}
const types = {
  N: "Danh từ",
  V: "Động từ",
  A: "Tính từ",
  D: "Trạng từ",
  E: "Giới từ",
  C: "Liên từ",
  P: "Đại từ",
  O: "Thán từ",
  M: "Số từ",
  Z: "Phụ tố",
  S: "Cụm từ",
  X: "Khác",
  idiom: "Thành ngữ",
  phrase: "Cụm từ",
  adv: "Trạng từ",
  noun: "Danh từ",
  verb: "Động từ",
  adj: "Tính từ",
  pron: "Đại từ",
};
export async function findLocal(value, read = loadSlice) {
  const key = normalizeTerm(value);
  if (!key || key.length > 160) return null;
  for (const candidate of headwords(key)) {
    const list = await read("en", candidate);
    if (!Object.hasOwn(list, candidate)) continue;
    let [lemma, phonetic, rows] = list[candidate];
    const senses = rows.map(([type, meaning, example]) => ({ type: types[type] || type, meaning, example }));
    if (!senses.length) continue;
    // Một số mục biến thể chỉ giải thích ngữ pháp. Bổ sung nghĩa và ví dụ từ mục gốc.
    const inflection = senses[0].meaning.match(
      /^(?:Dạng phân từ|Động từ chia|Quá khứ|Số nhiều|Dạng số nhiều).*?của\s+([a-z'-]+)[.\s]*$/i,
    );
    if (inflection && normalizeTerm(inflection[1]) !== candidate) {
      const parent = normalizeTerm(inflection[1]);
      const source = await read("en", parent);
      if (Object.hasOwn(source, parent)) {
        lemma = source[parent][0];
        senses.unshift(
          ...source[parent][2].map(([type, meaning, example]) => ({
            type: types[type] || type,
            meaning,
            example,
          })),
        );
      }
    }
    return {
      word: key,
      lemma,
      phoneticBase: candidate !== key,
      phonetic,
      senses,
      meaning: senses[0].meaning,
      example: senses[0].example,
      source: "Skypedia · MinhQND",
      license: { name: "CC BY-SA 4.0", url: "https://creativecommons.org/licenses/by-sa/4.0/" },
      sourceUrls: ["https://github.com/skypediacode/english-vietnamese-dictionary"],
    };
  }
  return null;
}
export async function reverseLookup(value, read = loadSlice) {
  const key = normalizeTerm(value);
  if (!key) return [];
  const list = await read("vi", key);
  const hits = Object.hasOwn(list, key) ? list[key] : [];
  const common = {
    "thư viện": "library",
    "giải thích": "explain",
    "học tập": "study",
    "xin chào": "hello",
    "cảm ơn": "thank you",
    "tiếng anh": "English",
    "bằng chứng": "evidence",
    "đúng giờ": "on time",
    học: "learn",
    "trường học": "school",
    "cơ hội": "opportunity",
  };
  return Object.hasOwn(common, key) ? [common[key], ...hits.filter((w) => w !== common[key])] : hits;
}
export async function suggestTerms(value, lang = "en") {
  const key = normalizeTerm(value);
  if (!key) return [];
  const list = await loadSlice(lang, key);
  return Object.keys(list)
    .filter((k) => k.startsWith(key))
    .slice(0, 6);
}
