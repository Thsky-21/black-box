import { requireTeam } from "@/server/auth";
import { readJson, route } from "@/server/http";
import { buyHint } from "@/server/teams";

/** { slot } → buys the next hint of the current Black Box game. */
export const POST = route(async (req) => {
  const team = await requireTeam(req);
  const body = await readJson(req);
  return buyHint(team, body.slot);
});
