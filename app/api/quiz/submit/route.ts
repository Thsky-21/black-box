import { route } from "@/server/http";
import { quizState, requireQuizTeam, submitQuiz } from "@/server/quiz/quiz";

export const POST = route(async (req) => quizState(await submitQuiz(await requireQuizTeam(req))));
