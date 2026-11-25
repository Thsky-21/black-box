import { json, readJson, route } from "@/server/http";
import { optionalQuizTeam, quizState, registerQuizTeam, requireQuizTeam, setQuizCookie } from "@/server/quiz/quiz";

/** Register: { name, members } → sets the quiz cookie. */
export const POST = route(async (req) => {
  const existing = await optionalQuizTeam(req);
  if (existing) return quizState(existing); // this browser already has a team
  const body = await readJson(req);
  const team = await registerQuizTeam(body.name, body.members);
  const res = json(await quizState(team));
  setQuizCookie(res, team);
  return res;
});

/** Current state, or 401 { error: "no-team" } (then GET also says whether the quiz is open). */
export const GET = route(async (req) => quizState(await requireQuizTeam(req)));
