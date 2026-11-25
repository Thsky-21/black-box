import { requireTeam } from "@/server/auth";
import { route } from "@/server/http";
import { publicState } from "@/server/teams";

/** Full player state, used on load/refresh and to sync the clock (serverNow). */
export const GET = route(async (req) => publicState(await requireTeam(req)));
