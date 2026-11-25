import { json, readJson, route } from "@/server/http";
import { quizState, rejoinQuizTeam, setQuizCookie } from "@/server/quiz/quiz";

/** { name, pin } → signs this browser in as an existing team. */
export const POST = route(async (req) => {
  const body = await readJson(req);
  const team = await rejoinQuizTeam(body.name, body.pin);
  const res = json(await quizState(team));
  setQuizCookie(res, team);
  return res;
});
