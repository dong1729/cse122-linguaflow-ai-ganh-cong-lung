import { analyzeDraft, words } from "./assessment.js";
/** Tất cả đầu ra là quy tắc và từ điển cục bộ, không gọi dịch vụ AI. */
const lexicon = {
  routine: {
    meaning: "thói quen hằng ngày",
    phonetic: "/ruːˈtiːn/",
    type: "noun",
    synonyms: "habit, pattern",
    antonyms: "irregularity",
    confusion: "Routine là danh từ hoặc tính từ; habitual là tính từ.",
    example: "Reading is part of my daily routine.",
  },
  deadline: {
    meaning: "hạn chót",
    phonetic: "/ˈded.laɪn/",
    type: "noun",
    synonyms: "due date, time limit",
    antonyms: "Không có từ trái nghĩa trực tiếp.",
    confusion: "Dùng meet a deadline; không dùng do a deadline.",
    example: "We need to meet the project deadline.",
  },
  collaborate: {
    meaning: "hợp tác",
    phonetic: "/kəˈlæb.ə.reɪt/",
    type: "verb",
    synonyms: "cooperate, work together",
    antonyms: "compete (tùy ngữ cảnh)",
    confusion: "Collaborate with someone on a project.",
    example: "We collaborate on an English project.",
  },
  sustainable: {
    meaning: "bền vững",
    phonetic: "/səˈsteɪ.nə.bəl/",
    type: "adjective",
    synonyms: "viable, long-lasting",
    antonyms: "unsustainable",
    confusion: "Sustainable là tính từ; sustainability là danh từ.",
    example: "Cycling is a sustainable way to travel.",
  },
  destination: {
    meaning: "điểm đến",
    phonetic: "/ˌdes.tɪˈneɪ.ʃən/",
    type: "noun",
    synonyms: "endpoint, arrival point",
    antonyms: "origin, departure point",
    confusion: "Destination là điểm đến; destiny là số phận.",
    example: "London is our next destination.",
  },
  hypothesis: {
    meaning: "giả thuyết",
    phonetic: "/haɪˈpɒθ.ə.sɪs/",
    type: "noun",
    synonyms: "proposition, tentative explanation",
    antonyms: "Không có từ trái nghĩa trực tiếp.",
    confusion: "Số nhiều của hypothesis là hypotheses.",
    example: "Our evidence supports this hypothesis.",
  },
  curious: {
    meaning: "tò mò",
    phonetic: "/ˈkjʊə.ri.əs/",
    type: "adjective",
    synonyms: "inquisitive, interested",
    antonyms: "indifferent",
    confusion: "Dùng curious about, không dùng curious of.",
    example: "Students are curious about the new lesson.",
  },
  habit: {
    meaning: "thói quen",
    phonetic: "/ˈhæb.ɪt/",
    type: "noun",
    synonyms: "routine, practice",
    antonyms: "Không có từ trái nghĩa trực tiếp.",
    confusion: "Dùng form a habit hoặc break a habit.",
    example: "Reading every day is a useful habit.",
  },
  library: {
    meaning: "thư viện",
    phonetic: "/ˈlaɪ.brər.i/",
    type: "noun",
    synonyms: "Không có từ đồng nghĩa hoàn toàn trong từ điển mẫu.",
    antonyms: "Không có từ trái nghĩa trực tiếp.",
    confusion: "Library là thư viện; bookstore là hiệu sách.",
    example: "I study in the library after class.",
  },
  train: {
    meaning: "tàu hỏa; huấn luyện",
    phonetic: "/treɪn/",
    type: "noun",
    synonyms: "rail service (ngữ cảnh giao thông)",
    antonyms: "Không có từ trái nghĩa trực tiếp.",
    confusion: "Travel by train, không thêm a sau by.",
    example: "We travel to London by train.",
  },
};
export function lookupWord(word, db) {
  const key = word
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[^a-z '-]/g, "");
  const card = db?.flashcards.find((c) => c.word.toLowerCase() === key);
  if (card?.context_examples)
    return {
      ...card,
      known: true,
      meaning: card.meaning ?? card.meaning_vi,
      example: card.example ?? card.example_en,
      synonyms: card.synonyms?.length
        ? card.synonyms.join(", ")
        : "Không có đồng nghĩa trực tiếp trong bộ dữ liệu.",
      antonyms: card.antonyms?.length
        ? card.antonyms.join(", ")
        : card.antonym_note || "Không có trái nghĩa trực tiếp.",
      confusion: card.common_mistake,
    };
  return lexicon[key]
    ? { word: key, ...lexicon[key], known: true }
    : card
      ? {
          ...card,
          known: true,
          synonyms: "Chưa có dữ liệu từ đồng nghĩa.",
          antonyms: "Chưa có dữ liệu trái nghĩa.",
          confusion: "Đối chiếu từ điển học thuật trước khi dùng.",
        }
      : {
          word: key,
          known: false,
          meaning: "Chưa có trong từ điển cục bộ. Nhập nghĩa thủ công.",
          phonetic: "",
          type: "noun",
          example: "",
          synonyms: "Chưa có dữ liệu.",
          antonyms: "Chưa có dữ liệu.",
          confusion: "Không tự đoán IPA hoặc nghĩa khi thiếu dữ liệu.",
        };
}
export function draftVocabulary(word, level, context, db) {
  if (!/^[a-zA-Z][a-zA-Z '-]{1,59}$/.test(word.trim()))
    throw Error("Nhập một từ/cụm từ tiếng Anh 2–60 ký tự.");
  const entry = lookupWord(word.trim(), db),
    suffix =
      {
        A2: "",
        B1:
          context === "work"
            ? " It helps us work as a team."
            : " It helps us learn together.",
        B2:
          context === "work"
            ? " This approach is useful when our team works towards a shared goal."
            : " This approach is useful when we study complex topics together.",
        C1:
          context === "work"
            ? " Although collaboration can be challenging, a shared understanding enables the team to achieve more."
            : " Although independent study matters, exchanging ideas helps us develop a deeper understanding.",
      }[level] || "";
  return {
    ...entry,
    example:
      entry.context_examples?.find((e) => e.context === context)?.example_en ||
      (entry.example ? `${entry.example}${suffix}` : ""),
    explanation: entry.context_examples
      ? `Ví dụ ${level} được biên soạn sẵn theo ngữ cảnh ${context === "work" ? "công việc" : "học tập"} trong bộ học liệu. Các từ đồng/trái nghĩa cần xét ngữ cảnh; đây không phải đánh giá CEFR tự động.`
      : `Từ điển cục bộ ${entry.known ? "có" : "chưa có"} mục từ này. Ví dụ ${level} được mở rộng bằng mẫu câu; không phải đánh giá CEFR tự động. Hãy kiểm tra IPA và ngữ nghĩa.`,
  };
}
export function draftFromTranscript(text, kind) {
  if (words(text).length < 5 || text.length > 4000)
    throw Error("Transcript cần 5 từ trở lên và tối đa 4.000 ký tự.");
  const sentences =
    text
      .match(/[^.!?]+[.!?]*/g)
      ?.map((s) => s.trim())
      .filter((s) => words(s).length >= 4) || [];
  const questions = sentences
    .slice(0, 3)
    .map((sentence, i) => {
      const candidates = sentence.match(/\b[A-Za-z]{4,}\b/g) || [];
      const answer = candidates.at(-1);
      if (!answer) return null;
      const prompt = sentence.replace(new RegExp(`\\b${answer}\\b`), "_____");
      return kind === "listeningLessons"
        ? { id: i + 1, prompt, answer }
        : {
            id: i + 1,
            question: `Theo đoạn văn, điền từ gốc: ${prompt}`,
            options: [
              answer,
              "something else",
              "none of these",
              "not stated in this sentence",
            ],
            answer: 0,
            explain: `Transcript gốc là: ${sentence}`,
            optionExplanations: [
              `Đúng: từ gốc trong transcript là “${answer}”.`,
              "Sai: cụm này không khớp từ gốc trong câu.",
              "Sai: transcript có đáp án phù hợp ở lựa chọn đầu.",
              "Sai: từ gốc được nêu trực tiếp trong transcript.",
            ],
          };
    })
    .filter(Boolean);
  if (!questions.length)
    throw Error(
      "Không tìm được từ ít nhất 4 chữ cái để đục lỗ. Hãy sửa transcript hoặc dùng thủ công.",
    );
  return {
    title: "Practice from transcript",
    level: "B1",
    transcript: text.trim(),
    sentences,
    questions,
    explanation:
      "Chọn một từ từ mỗi câu, thay bằng chỗ trống. Quiz là bài truy hồi nội dung transcript; phương án nhiễu cần giảng viên chỉnh trước khi công bố.",
  };
}
export async function simulateAI(factory, { fail = false } = {}) {
  await new Promise((resolve) => setTimeout(resolve, 650));
  if (fail) throw Error("AI mô phỏng tạm lỗi. Hãy thử lại hoặc làm thủ công.");
  return factory();
}
export function preliminaryGrade(text, assignment) {
  if (!words(text).length)
    throw Error(
      "Chưa có kịch bản/nội dung để phân tích. Không suy đoán điểm từ tên audio.",
    );
  const result = analyzeDraft(
    text,
    assignment.keywords || [],
    assignment.targetWords || 80,
  );
  return {
    ...result,
    feedback: `Phân tích tham khảo: ${result.wordCount} từ. ${result.suggestions.join(" ")}`,
    explanation:
      "Điểm quy tắc = độ dài (5) + từ khóa (3, hoặc 2,5 khi không yêu cầu) + nền 2, trừ lỗi mẫu. Không đánh giá phát âm, độ đúng nội dung hay chất lượng lập luận. Giảng viên quyết định điểm chính thức.",
  };
}
const DISCOURSE_CONNECTORS = [
  "however",
  "therefore",
  "moreover",
  "furthermore",
  "in addition",
  "for example",
  "for instance",
  "because",
  "although",
  "even though",
  "firstly",
  "secondly",
  "finally",
  "in conclusion",
  "on the other hand",
  "so that",
  "as a result",
];
const round1 = (n) => Math.round(n * 10) / 10;
/** Chấm luyện viết theo rubric 4 tiêu chí bằng quy tắc cục bộ (chỉ dùng tự luyện, không ghi điểm chính thức). */
export function evaluateWritingPractice(text, promptSpec = {}) {
  const raw = String(text || "").trim();
  const tokens = words(raw);
  if (tokens.length < 10)
    throw Error("Hãy viết ít nhất 10 từ trước khi nhận phản hồi mô phỏng.");
  const targetMin = Number(promptSpec.targetMin) || 60;
  const targetMax = Number(promptSpec.targetMax) || 120;
  const keywords = Array.isArray(promptSpec.keywords) ? promptSpec.keywords : [];
  const base = analyzeDraft(raw, keywords, targetMax);
  const sentences = raw
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => words(s).length > 0);
  const paragraphs = raw
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const padded = ` ${tokens.join(" ")} `;
  const connectorsFound = DISCOURSE_CONNECTORS.filter((c) =>
    padded.includes(` ${c} `),
  );
  const errors = [...base.errors];
  if (/\b([a-z]{2,})\s+\1\b/i.test(raw))
    errors.push("Phát hiện từ bị lặp liên tiếp; hãy đọc lại để tránh gõ đúp.");
  if (/(?:^|\s)i(?:\s|$|[.,!?'’])/.test(raw))
    errors.push("Đại từ “I” trong tiếng Anh cần viết hoa.");
  const isEmail = promptSpec.genre === "email";
  const hasGreeting = /^(dear|hi|hello)\b/i.test(raw);
  // Sau lời kết được phép có một dòng ghi tên người viết.
  const hasClosing =
    /(regards|sincerely|thanks|thank you|best wishes)\s*[,!.]?\s*(?:\n\s*[^\n]{1,40})?$/i.test(raw);
  if (!(isEmail && hasClosing) && !/[.!?]["”']?$/.test(raw))
    errors.push("Câu kết nên có dấu kết câu (., ! hoặc ?).");
  const uniqueRatio = new Set(tokens).size / Math.max(1, tokens.length);

  const defaultRubric = [
    { criterion: "Task fulfilment", maxScore: 3 },
    { criterion: "Organisation", maxScore: 2 },
    { criterion: "Language use", maxScore: 3 },
    { criterion: "Target vocabulary", maxScore: 2 },
  ];
  const rubricDefs =
    Array.isArray(promptSpec.rubric) && promptSpec.rubric.length === 4
      ? promptSpec.rubric
      : defaultRubric;

  const inRange = tokens.length >= targetMin && tokens.length <= targetMax;
  const taskRatio = inRange
    ? 0.9
    : tokens.length < targetMin
      ? Math.max(0.25, (tokens.length / Math.max(1, targetMin)) * 0.78)
      : Math.max(0.65, 0.85 - (tokens.length - targetMax) / Math.max(40, targetMax));
  const taskScore = round1(
    Math.min(
      rubricDefs[0].maxScore,
      Math.max(
        0.5,
        (taskRatio * 0.78 + (sentences.length >= 3 ? 0.22 : 0.08)) *
          rubricDefs[0].maxScore,
      ),
    ),
  );

  const orgPoints =
    (sentences.length >= 3 ? 0.45 : 0.2) +
    (connectorsFound.length >= 2 ? 0.35 : connectorsFound.length === 1 ? 0.2 : 0.05) +
    (isEmail
      ? (hasGreeting ? 0.1 : 0) + (hasClosing ? 0.1 : 0)
      : paragraphs.length >= 2 || sentences.length >= 4
        ? 0.2
        : 0.05);
  const orgScore = round1(
    Math.min(rubricDefs[1].maxScore, Math.max(0.4, orgPoints * rubricDefs[1].maxScore)),
  );

  const langBase = 0.68 + Math.min(0.28, uniqueRatio * 0.32);
  const langScore = round1(
    Math.min(
      rubricDefs[2].maxScore,
      Math.max(0.4, langBase * rubricDefs[2].maxScore - errors.length * 0.35),
    ),
  );

  const kwCoverage = keywords.length ? base.found.length / keywords.length : 0.65;
  const vocabScore = round1(
    Math.min(
      rubricDefs[3].maxScore,
      Math.max(0.3, (0.25 + kwCoverage * 0.75) * rubricDefs[3].maxScore),
    ),
  );

  const notes = [
    inRange
      ? `Độ dài ${tokens.length} từ nằm trong mục tiêu (${targetMin}–${targetMax} từ) với ${sentences.length} câu.`
      : tokens.length < targetMin
        ? `Hiện có ${tokens.length}/${targetMin}–${targetMax} từ; nên bổ sung thêm ví dụ hoặc lý giải.`
        : `Dài hơn mục tiêu (${tokens.length}/${targetMax} từ); cân nhắc cô đọng ý trùng.`,
    isEmail
      ? `Mở đầu lịch sự: ${hasGreeting ? "Có" : "Chưa rõ"} · Kết thư: ${hasClosing ? "Có" : "Chưa rõ"} · Từ nối: ${connectorsFound.length}.`
      : `Có ${sentences.length} câu, ${paragraphs.length} đoạn và ${connectorsFound.length} từ nối mạch lạc.`,
    errors.length
      ? `Phát hiện ${errors.length} điểm cần rà trong bộ quy tắc mẫu (không thay kiểm tra ngữ pháp đầy đủ).`
      : `Không phát hiện lỗi mẫu; độ đa dạng từ đạt ${Math.round(uniqueRatio * 100)}%.`,
    keywords.length
      ? `Đã dùng ${base.found.length}/${keywords.length} từ khóa gợi ý (${base.found.join(", ") || "chưa có"}).`
      : "Chưa yêu cầu từ khóa bắt buộc.",
  ];

  const scores = [taskScore, orgScore, langScore, vocabScore];
  const rubricBreakdown = rubricDefs.map((def, idx) => ({
    criterion: def.criterion,
    maxScore: def.maxScore,
    score: scores[idx],
    description_vi: def.description_vi || "",
    note: notes[idx],
  }));
  const totalScore = round1(
    Math.min(10, Math.max(0, rubricBreakdown.reduce((sum, r) => sum + r.score, 0))),
  );
  const bandLabel =
    totalScore >= 8
      ? "Diễn đạt rõ, bám sát yêu cầu"
      : totalScore >= 6
        ? "Nền tảng tốt — có thể nâng thêm từ khóa/liên kết"
        : "Cần bổ sung ý và cấu trúc rõ hơn";

  const strengths = [];
  if (inRange) strengths.push(`Độ dài hợp lý (${tokens.length} từ).`);
  if (base.found.length >= 2)
    strengths.push(`Vận dụng được từ khóa gợi ý: ${base.found.join(", ")}.`);
  if (connectorsFound.length)
    strengths.push(`Có dùng từ nối (${connectorsFound.slice(0, 4).join(", ")}).`);
  if (isEmail && hasGreeting && hasClosing)
    strengths.push("Đủ lời chào mở đầu và lời kết lịch sự đúng văn phong email.");
  if (!strengths.length)
    strengths.push("Đã hoàn thành bản nháp đầu tiên để có cơ sở chỉnh sửa tiếp.");

  const improvements = [];
  if (tokens.length < targetMin)
    improvements.push(`Viết thêm khoảng ${targetMin - tokens.length} từ để đạt mức tối thiểu ${targetMin} từ.`);
  if (base.missing.length)
    improvements.push(`Cân nhắc đưa thêm từ khóa còn thiếu: ${base.missing.slice(0, 4).join(", ")}.`);
  if (!connectorsFound.length)
    improvements.push("Thêm từ nối (ví dụ: however, because, for example) để liên kết các câu.");
  if (isEmail && !hasGreeting)
    improvements.push("Bắt đầu email bằng lời chào phù hợp như “Dear …,” hoặc “Hi …,”.");
  if (isEmail && !hasClosing)
    improvements.push("Thêm câu kết lịch sự trước tên bạn (ví dụ: “Kind regards,”).");
  improvements.push(...errors);

  return {
    isSimulated: true,
    wordCount: tokens.length,
    sentenceCount: sentences.length,
    paragraphCount: paragraphs.length,
    foundKeywords: base.found,
    missingKeywords: base.missing,
    connectorsFound,
    errors,
    rubricBreakdown,
    totalScore,
    bandLabel,
    strengths,
    improvements,
    disclaimer:
      "Phản hồi được tạo bằng quy tắc mô phỏng cục bộ để tự luyện; không phải mô hình LLM và không phải điểm chính thức.",
    explanation:
      "Điểm tham khảo tổng hợp từ 4 tiêu chí rubric (Task fulfilment 3, Organisation 2, Language use 3, Target vocabulary 2) dựa trên độ dài, số câu/từ nối, tỷ lệ từ khóa và kiểm tra lỗi mẫu cục bộ.",
  };
}

