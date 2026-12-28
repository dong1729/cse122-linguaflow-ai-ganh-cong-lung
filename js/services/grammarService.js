import { request } from "./shared-backend.js";
import { validate } from "../types/grammar.js";
export const curriculum = (data, rev = 0) =>
  request("grammar/curriculum" + (rev ? "?rev=" + rev : ""), data);
export function copyGroup(g, user) {
  const copy = structuredClone(g);
  copy.id = crypto.randomUUID();
  copy.owner = user.id;
  copy.status = "draft";
  for (const l of copy.lessons) l.id = crypto.randomUUID();
  return copy;
}
export async function importGroups(file, user) {
  if (file.size > 4000000) throw Error("Tệp vượt quá 4 MB.");
  const groups = validate(JSON.parse(await file.text()));
  return groups.map((g) => copyGroup(g, user));
}
export function download(groups) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(validate(groups), null, 2)], {
      type: "application/json",
    }),
  );
  a.download = "linguaflow-grammar.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
