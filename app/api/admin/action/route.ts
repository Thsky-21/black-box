import { requireAdmin } from "@/server/auth";
import { readJson, route } from "@/server/http";
import { adminAction } from "@/server/teams";

/**
 * { action, teamId?, ... }:
 *   reinstate | addTime {minutes} | adjustScore {delta} | skipGame | rejoinCode
 *   | resetTeam | deleteTeam | setRegistration {open}
 */
export const POST = route(async (req) => {
  requireAdmin(req);
  const body = await readJson(req);
  return { ok: true, ...(await adminAction(body.action, body)) };
});
