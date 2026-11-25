import { route } from "@/server/http";
import { reportAway, requireQuizTeam } from "@/server/quiz/quiz";

/** The page went to the background. Counted for the organisers only. */
export const POST = route(async (req) => reportAway(await requireQuizTeam(req)));
