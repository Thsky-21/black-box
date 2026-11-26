import { route } from "@/server/http";
import { reportAway, requireQuizTeam } from "@/server/quiz/quiz";

/** Left fullscreen or switched tab/window: a warning, or elimination on the 4th (see reportAway). */
export const POST = route(async (req) => reportAway(await requireQuizTeam(req)));
