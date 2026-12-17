import { alignDictation } from "./video-exercises.js";

// Chỉ so khớp văn bản người học tự gõ với câu mẫu; không suy ra chất lượng phát âm.
export function compareShadowingText(reference, typed) {
  if (typeof reference !== "string" || !reference.trim())
    throw new Error("Câu mẫu chưa có nội dung.");
  if (typeof typed !== "string" || !typed.trim())
    throw new Error("Hãy gõ lại câu bạn vừa nói trước khi đối chiếu.");

  const result = alignDictation(reference, typed);
  const counts = { match: 0, substitute: 0, delete: 0, insert: 0 };
  for (const operation of result.operations) counts[operation.type]++;
  return {
    matchedWords: counts.match,
    expectedWords: result.expectedWordCount,
    missingWords: counts.delete,
    differentWords: counts.substitute,
    extraWords: counts.insert,
    textMatchPercent: Math.round(result.accuracy),
  };
}
