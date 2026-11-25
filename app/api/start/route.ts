import { requireTeam } from "@/server/auth";
import { route } from "@/server/http";
import { publicState, startTimer } from "@/server/teams";

/** Starts this team's timer (once; repeat calls are no-ops). */
export const POST = route(async (req) => publicState(await startTimer(await requireTeam(req))));
