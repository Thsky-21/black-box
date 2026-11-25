import { route } from "@/server/http";
import { quizState, requireQuizTeam, startQuiz } from "@/server/quiz/quiz";

export const POST = route(async (req) => quizState(await startQuiz(await requireQuizTeam(req))));
