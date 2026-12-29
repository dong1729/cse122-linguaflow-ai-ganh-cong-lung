// Lớp học mẫu cho bản chạy cục bộ: 5 màn giảng viên có dữ liệu để xem ngay.
// Mọi thao tác đi qua store.courses.write nên chịu cùng quy tắc quyền như giao diện.
import { randomBytes } from 'node:crypto';

const DAY = 86400000;
export const demoStudents = [
  ['Học viên mẫu An', 'hocvien1@linguaflow.test', 'A2'],
  ['Học viên mẫu Bình', 'hocvien2@linguaflow.test', 'B1'],
  ['Học viên mẫu Chi', 'hocvien3@linguaflow.test', 'B1'],
];
const cards = [
  ['deadline', 'hạn chót', '/ˈdedlaɪn/', 'noun', 'The deadline for our group report is Friday.'],
  ['submit', 'nộp', '/səbˈmɪt/', 'verb', 'Please submit your essay before class.'],
  ['feedback', 'phản hồi, góp ý', '/ˈfiːdbæk/', 'noun', 'Her feedback helped me improve my writing.'],
  ['available', 'có mặt, rảnh', '/əˈveɪləbl/', 'adjective', 'The lecturer is available after three o\'clock.'],
];
const choice = (question, options, answer, explain) => ({
  question, options, answer, explain, skill_tag: 'vocabulary',
  optionExplanations: options.map((o, i) => i === answer ? 'Đúng: ' + explain : `Sai: “${o}” không phù hợp. ${explain}`),
});

/** Trả về true nếu vừa tạo lớp mẫu; false nếu giảng viên đã có bài giao (giữ nguyên dữ liệu). */
export async function seedDemoClass(store, { teacher, student }) {
  const course = store.courses;
  if (course.snapshot(teacher).assignments.length) return false;

  // Ba học viên mẫu có mật khẩu ngẫu nhiên, không lưu lại: chỉ để hiển thị, không đăng nhập.
  const accounts = store.accounts(), classmates = [];
  for (const [name, email, level] of demoStudents) {
    classmates.push(accounts.find(a => a.email === email)
      || await store.create({ name, email, level, password: randomBytes(18).toString('hex') }, 'student'));
  }
  const [an, binh, chi] = classmates;
  const save = (user, entity, values) => course.write(user, [{ entity, values }]);
  const mine = (entity, title) => course.snapshot(teacher)[entity].find(r => r.title === title
    && (r.ownerId ?? r.teacherId) === teacher.id);

  // T02 · Từ vựng
  const setTitle = 'Lớp mẫu · Campus deadlines';
  if (!mine('vocabSets', setTitle)) {
    const topic = course.snapshot(teacher).topics.find(t => t.status === 'active');
    save(teacher, 'vocabSets', { title: setTitle, topicId: topic.id, level: 'A2' });
    const setId = mine('vocabSets', setTitle).id;
    for (const [word, meaning, phonetic, type, example] of cards)
      save(teacher, 'flashcards', { setId, word, meaning, phonetic, type, example });
  }
  const set = mine('vocabSets', setTitle);

  // T03 · Quiz và bài nghe
  const quizTitle = 'Lớp mẫu · Quiz Campus deadlines';
  if (!mine('quizzes', quizTitle)) save(teacher, 'quizzes', { title: quizTitle, level: 'A2', status: 'active', questions: [
    { id: 1, ...choice('The ___ for the report is Friday, so we must finish it on Thursday.', ['deadline', 'feedback', 'library', 'schedule'], 0, 'Deadline là thời hạn cuối cùng để hoàn thành việc gì đó.') },
    { id: 2, ...choice('Please ___ your essay online before 5 p.m.', ['borrow', 'submit', 'arrive', 'clarify'], 1, 'Submit an essay nghĩa là nộp bài luận.') },
  ] });
  const lessonTitle = 'Lớp mẫu · A message from your lecturer';
  if (!mine('listeningLessons', lessonTitle)) {
    const sentences = ['Hello everyone.', 'Please submit your report by Friday.', 'I am available on Thursday if you need feedback.'];
    save(teacher, 'listeningLessons', { title: lessonTitle, level: 'A2', status: 'active', audioMode: 'speech-synthesis',
      transcript: sentences.join(' '), sentences, questions: [
        { id: 1, prompt: 'Please _____ your report by Friday.', answer: 'submit' },
        { id: 2, prompt: 'I am _____ on Thursday.', answer: 'available' },
      ] });
  }

  // T04 · Giao bài. Hạn tính từ lúc tạo để luôn nằm ở tương lai.
  const assign = (title, days, students, extra) => {
    save(teacher, 'assignments', { title, dueAt: new Date(Date.now() + days * DAY).toISOString(), allowLate: true,
      studentIds: students.map(s => s.id), resourceId: null, resourceType: 'vocabSets', status: 'active', ...extra });
    return mine('assignments', title).id;
  };
  const everyone = [student, an, binh, chi];
  const routine = assign('Lớp mẫu · My study routine', 7, everyone, { type: 'writing', level: 'A2', targetWords: 40,
    keywords: ['deadline', 'feedback'], description: 'Viết 40–60 từ về cách bạn sắp xếp việc học trong tuần.' });
  const email = assign('Lớp mẫu · Email to a lecturer', 10, everyone, { type: 'writing', level: 'B1', targetWords: 50,
    keywords: ['available', 'submit'], description: 'Viết email lịch sự xin gặp giảng viên để hỏi về bài báo cáo nhóm.' });
  assign('Lớp mẫu · Campus deadlines words', 14, everyone, { type: 'vocabulary', level: 'A2', targetWords: 30,
    keywords: ['deadline'], resourceId: set.id, description: 'Ôn bộ từ đính kèm rồi viết ba câu có dùng từ mới.' });

  // T05 · Bài nộp chờ chấm và đã chấm. T01 tổng hợp từ chính các bản ghi này.
  const submit = (who, assignmentId, text) => save(who, 'submissions', { assignmentId, text });
  const grade = (who, assignmentId, score, feedback) => {
    const { id } = course.snapshot(teacher).submissions.find(s => s.studentId === who.id && s.assignmentId === assignmentId);
    save(teacher, 'submissions', { id, score, feedback });
  };
  submit(an, routine, 'I study English every evening after dinner. I write each deadline in my notebook and check it on Sunday. My teacher gives me feedback, so I can correct my mistakes and learn new words.');
  submit(binh, routine, 'I study at night. I have many deadline. I am tired but I try.');
  submit(chi, routine, 'On weekdays I review my notes for thirty minutes. Before every deadline I ask a friend for feedback on my writing. At the weekend I read a short article and save useful phrases.');
  submit(an, email, 'Dear Ms Hoa, I am writing to ask about our group report. Are you available on Thursday afternoon? We would like to check our outline before we submit it. Thank you for your time. Best regards, An.');
  grade(an, routine, 8, 'Ý rõ ràng, dùng deadline và feedback đúng. Hãy thêm một ví dụ cụ thể về lỗi em đã sửa.');
  grade(binh, routine, 4.5, 'Bài còn ngắn. Sửa “many deadline” thành “many deadlines” và viết thêm cách em sắp xếp thời gian.');
  return true;
}
