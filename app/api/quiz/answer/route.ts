import { readJson, route } from "@/server/http";
import { requireQuizTeam, saveAnswer } from "@/server/quiz/quiz";

/** { q, o } → saves one choice (no feedback on whether it is right). */
export const POST = route(async (req) => {
  const t = await requireQuizTeam(req);
  const body = await readJson(req);
  return saveAnswer(t, body.q, body.o);
});
