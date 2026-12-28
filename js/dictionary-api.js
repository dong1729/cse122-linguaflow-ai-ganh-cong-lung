/** Free Dictionary API trả định nghĩa tiếng Anh, không tự dịch tiếng Việt.
 * Không ghi vào dữ liệu học: hiển thị, kiểm tra rồi người dùng quyết định lưu. */
export async function lookupDictionary(
  word,
  { fetchImpl = fetch, timeoutMs = 8000 } = {},
) {
  const value = String(word || "")
    .trim()
    .toLowerCase();
  if (!/^[a-z]+(?:['-][a-z]+)*$/.test(value) || value.length > 60)
    throw Error("Nhập một từ tiếng Anh hợp lệ; cụm nhiều từ nên tra từng từ.");
  const controller = new AbortController(),
    timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(
      `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(value)}`,
      { signal: controller.signal },
    );
    if (response.status === 404)
      throw Error(
        "Không tìm thấy từ. Kiểm tra chính tả hoặc nhập nghĩa thủ công.",
      );
    if (!response.ok)
      throw Error(`Từ điển tạm lỗi (${response.status}). Hãy thử lại sau.`);
    const payload = await response.json();
    if (!Array.isArray(payload) || !payload[0]?.word)
      throw Error("Phản hồi từ điển không hợp lệ.");
    const entry = payload[0];
    return {
      word: entry.word,
      phonetic:
        entry.phonetic || entry.phonetics?.find((p) => p.text)?.text || "",
      audioUrl: entry.phonetics?.find((p) => p.audio)?.audio || "",
      meanings: (entry.meanings || []).map((m) => ({
        type: m.partOfSpeech,
        definitions: m.definitions.map((d) => ({
          definition_en: d.definition,
          example_en: d.example || "",
          synonyms: d.synonyms || [],
          antonyms: d.antonyms || [],
        })),
      })),
      source: "https://dictionaryapi.dev/",
      license: entry.license || null,
      sourceUrls: entry.sourceUrls || [],
    };
  } catch (error) {
    if (error.name === "AbortError")
      throw Error(
        "Tra từ quá thời gian chờ. Thử lại hoặc dùng dữ liệu cục bộ.",
      );
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
