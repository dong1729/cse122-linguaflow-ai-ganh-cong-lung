import { readFileSync, writeFileSync } from "node:fs";
import { adaptCurriculum } from "../js/domain/curriculum.js";
const raw = JSON.parse(
  readFileSync(new URL("../assets/data/db.json", import.meta.url)),
);
const seed = {
  storageKey: "linguaflow.db.v1",
  sessionKey: "linguaflow.session",
  demoSession: { id: 1 },
  note: "Dùng seed.data khi ghi LocalStorage. Không ghi đè kho có bài làm thật; dùng mergeCatalog để chỉ nhập học liệu.",
  data: adaptCurriculum(raw),
};
writeFileSync(
  new URL("../assets/data/localstorage.seed.json", import.meta.url),
  JSON.stringify(seed, null, 2) + "\n",
);
console.log("Runtime seed exported:", seed.data.flashcards.length, "cards");
