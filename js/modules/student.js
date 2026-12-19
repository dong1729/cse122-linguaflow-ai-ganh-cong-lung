import { videos } from "../learning/video.js";
/** Router vai trò sinh viên: mỗi màn hình nằm trong một module nhỏ.
 * Context dùng chung API, user và bộ dọn tài nguyên khi rời màn hình. */
import { dashboard } from "../learning/dashboard.js";
import { dictionary } from "../learning/dictionary.js";
import { flashcards } from "../learning/flashcards.js";
import { grammar } from "../learning/grammar.js";
import { listening } from "../learning/listening.js";
import { pronunciation } from "../learning/pronunciation.js";
import { quizzes } from "../learning/quiz.js";
import { reading } from "../learning/reading.js";
import { submissions } from "../learning/submission.js";
import { talk } from "../learning/talk.js";
const routes = {
  "student-dashboard": dashboard,
  "student-dictionary": dictionary,
  "student-flashcard": flashcards,
  "student-grammar": grammar,
  "student-listening": listening,
  "student-pronunciation": pronunciation,
  "student-quiz": quizzes,
  "student-reading": reading,
  "student-video": videos,
  "student-submission": submissions,
  "student-talk": talk,
};
export async function renderStudent(page, context) {
  return routes[page](context);
}
