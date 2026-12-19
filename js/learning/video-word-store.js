export function normalizeVideoWord(value) {
  const word = String(value).trim().toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ");
  if (word.length > 80 || !/^[a-z]+(?:[' -][a-z]+)*$/.test(word))
    throw Error("Chọn từ hoặc cụm từ tiếng Anh tối đa 80 ký tự.");
  return word;
}

// Một giao dịch cập nhật cả từ cá nhân và lịch ôn của thẻ có sẵn.
export async function saveVideoWord({ api, user, lessonId, sourceTime, word, meaning, entry }) {
  const key = normalizeVideoWord(word);
  if (!String(meaning || "").trim()) throw Error("Nhập nghĩa tiếng Việt trước khi lưu.");
  await api.transaction((current, put) => {
    const old = current.personalWords.find(item =>
      item.studentId === user.id && item.word.trim().toLowerCase() === key);
    const card = current.flashcards.find(item =>
      item.status === "active" && item.word.toLowerCase().trim() === key);
    const previous = {};
    if (card && !old) {
      const review = current.cardReviews.find(item => item.studentId === user.id && item.cardId === card.id);
      if (review && (card.meaning || card.meaning_vi || "").trim().toLowerCase()===meaning.trim().toLowerCase()) {
        for (const field of ["reviewedAt","rating","nextReviewAt","intervalDays","ease","status","lapses","repetitions"]) {
          if (review[field] != null) previous[field]=review[field];
        }
      }
      if (!review) put("cardReviews", { ...review, studentId: user.id, cardId: card.id, expectedReview:null,
        status: "review", nextReviewAt: new Date().toISOString() });
    }
    put("personalWords", { ...old, studentId: user.id, word: key,
      meaning: meaning.trim(), phonetic: entry.phonetic || "",
      example: entry.example || old?.example || "", source: entry.source || "LinguaFlow",
      sourceUrls: entry.sourceUrls || [], license: entry.license || null,
      sourceVideoId: lessonId??old?.sourceVideoId,
      sourceTime: lessonId==null?old?.sourceTime:sourceTime, status: old?.status || "review",
      nextReviewAt: old?.nextReviewAt || new Date().toISOString(), ...previous,expectedReview:old?.reviewedAt||null });
  });
}
