import { readFileSync, writeFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

// Chạy lại khi học liệu mẫu của source thành viên thay đổi.
const sandbox = { window: {} };
sandbox.window = sandbox;
runInNewContext(readFileSync(new URL("../assets/member-experience/js/data.js", import.meta.url), "utf8"), sandbox);
const { articles, flashcardDecks, listeningLesson } = sandbox.LF.data;
const catalog = {
  articles: Object.values(articles).map((article) => ({
    title: article.title,
    level: article.level,
    paragraphs: article.paragraphs.map((text) => text.replace(/<\/?button\b[^>]*>/g, "")),
    questions: article.questions,
  })),
  decks: flashcardDecks,
  listening: [0, 2].map((index) => listeningLesson.steps[index].audio),
};
writeFileSync(new URL("../js/domain/member-catalog-data.js", import.meta.url),
  "// Sinh từ scripts/export-member-catalog.mjs.\nexport const memberCatalog = " + JSON.stringify(catalog, null, 2) + ";\n");
