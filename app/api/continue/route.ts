import { requireTeam } from "@/server/auth";
import { readJson, route } from "@/server/http";
import { continueAfterVolunteer, publicState } from "@/server/teams";

/** { slot } → "Got the piece — Continue" after the volunteer overlay. */
export const POST = route(async (req) => {
  const team = await requireTeam(req);
  const body = await readJson(req);
  return publicState(await continueAfterVolunteer(team, body.slot));
});
