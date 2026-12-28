/**
 * Chủ điểm ngữ pháp lấy câu hỏi thật từ quiz hiện có, không tạo bài kiểm tra mới.
 * Mỗi chủ điểm chỉ tham chiếu quizId/questionId để tránh sao chép nội dung.
 */
import { campusTopics } from "./campus.js";
const TOPICS = [
  {
    id: 601,
    level: "A2",
    title: "Hiện tại đơn & câu trả lời ngắn",
    focus: "Thói quen, ngôi thứ ba và trả lời với động từ be",
    summary:
      "Dùng hiện tại đơn cho thói quen lặp lại. Với câu hỏi Yes/No dùng be, câu trả lời ngắn giữ đúng động từ be.",
    rules: [
      "Chủ ngữ ngôi thứ ba số ít thêm -s hoặc -es: my brother studies.",
      "Trạng từ như every evening là dấu hiệu của thói quen.",
      "Câu hỏi “Are you available?” trả lời ngắn là “Yes, I am.”",
    ],
    examples: [
      "My brother studies English for twenty minutes every evening.",
      "Are you available after class? — Yes, I am.",
    ],
    refs: [
      { quizId: 401, questionId: 1 },
      { quizId: 401, questionId: 4 },
    ],
  },
  {
    id: 602,
    level: "A2",
    title: "Quá khứ đơn & lời yêu cầu lịch sự",
    focus: "Mốc thời gian quá khứ và Could you…?",
    summary:
      "Dùng was/were cho trạng thái trong quá khứ. Khi nhờ ai làm rõ điều gì, “Could you …, please?” lịch sự hơn mệnh lệnh trực tiếp.",
    rules: [
      "Yesterday afternoon là mốc quá khứ; we were là dạng đúng.",
      "Could you + động từ nguyên mẫu + …, please? dùng để yêu cầu lịch sự.",
      "Tránh “You must explain me this” vì sai cấu trúc và sắc thái.",
    ],
    examples: [
      "We were in the library yesterday afternoon.",
      "Could you clarify the instructions, please?",
    ],
    refs: [
      { quizId: 401, questionId: 5 },
      { quizId: 401, questionId: 2 },
    ],
  },
  {
    id: 603,
    level: "B1",
    title: "Mục đích & giới từ đi kèm",
    focus: "so that + mệnh đề và collaborate with",
    summary:
      "“So that” nối một mệnh đề mục đích. Một số động từ đi với giới từ cố định, ví dụ collaborate with someone on something.",
    rules: [
      "so that + chủ ngữ + động từ: so that we could meet the deadline.",
      "collaborate with a person/team; work on a project.",
      "Không dùng “collaborate to” để nói làm việc cùng ai.",
    ],
    examples: [
      "Our team worked late so that we could meet the deadline.",
      "I collaborate with the design team on our new website.",
    ],
    refs: [
      { quizId: 402, questionId: 1 },
      { quizId: 402, questionId: 3 },
    ],
  },
  {
    id: 604,
    level: "B2",
    title: "Danh từ không đếm được trong học thuật",
    focus: "feedback, evidence và cụm evidence to support",
    summary:
      "Feedback và evidence là danh từ không đếm được: không dùng a/an hoặc thêm -s. Cụm học thuật thường gặp là evidence to support a claim.",
    rules: [
      "Không nói “a feedback” hoặc “two feedbacks”; dùng some feedback hoặc a piece of feedback.",
      "Không nói “an evidence”; dùng evidence hoặc a piece of evidence.",
      "Cấu trúc: evidence to support + noun phrase.",
    ],
    examples: [
      "The tutor gave me useful feedback.",
      "We found some evidence to support the claim.",
    ],
    refs: [
      { quizId: 402, questionId: 2 },
      { quizId: 403, questionId: 5 },
    ],
  },
];

function findQuestion(db, quizId, questionId) {
  const quiz = (db.quizzes || []).find(
    (item) => item.id === quizId && item.status === "active",
  );
  const question = quiz?.questions?.find((item) => item.id === questionId);
  if (!question) return null;
  return {
    id: `${quizId}-${questionId}`,
    quizId,
    quizTitle: quiz.title,
    question: question.question,
    options: [...question.options],
    answer: question.answer,
    explain_correct:
      question.explain_correct ||
      `Đáp án đúng là “${question.options[question.answer]}”.`,
  };
}

export function buildGrammarTopics(db) {
  return [...campusTopics(db), ...TOPICS].map((topic) => ({
    ...topic,
    questions: topic.refs
      .map(({ quizId, questionId }) => findQuestion(db, quizId, questionId))
      .filter(Boolean),
  })).filter((topic) => topic.questions.length);
}

export { TOPICS as grammarTopicBlueprint };
