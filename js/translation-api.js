const ENDPOINT = "https://api.mymemory.translated.net/get";

// Chỉ gửi từ/cụm từ người học chủ động tra; bản dịch không tự lưu vào hồ sơ.
export async function translateEnglishToVietnamese(text, { signal, reverse=false } = {}) {
  signal ||= AbortSignal.timeout(8500);
  const query = String(text || "").trim();
  if (!query || query.length > 500) {
    throw new Error("Nhập từ hoặc cụm từ tối đa 500 ký tự.");
  }
  const params = new URLSearchParams({ q: query, langpair: reverse?"vi|en":"en|vi" });
  const response = await fetch(`${ENDPOINT}?${params}`, {
    signal,
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error(`API dịch đang lỗi (HTTP ${response.status}).`);
  const payload = await response.json();
  if (Number(payload.responseStatus) !== 200 || !payload.responseData?.translatedText) {
    throw new Error(payload.responseDetails || "API chưa có bản dịch cho cụm này.");
  }
  return String(payload.responseData.translatedText)
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}
