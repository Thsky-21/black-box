import { requireTeam } from "@/server/auth";
import { readJson, route } from "@/server/http";
import { submitAnswer } from "@/server/teams";

/** { slot, key, value } → { correct, completed?, cooldownMs? }. Never reveals the answer. */
export const POST = route(async (req) => {
  const team = await requireTeam(req);
  const body = await readJson(req, 2048);
  return submitAnswer(team, body.slot, body.key, body.value);
});
