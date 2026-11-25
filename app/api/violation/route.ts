import { requireTeam } from "@/server/auth";
import { readJson, route } from "@/server/http";
import { reportViolation } from "@/server/teams";

/** { kind: "fullscreen" | "blur" } → { violations, eliminated, counted }. */
export const POST = route(async (req) => {
  const team = await requireTeam(req);
  const body = await readJson(req);
  return reportViolation(team, body.kind);
});
