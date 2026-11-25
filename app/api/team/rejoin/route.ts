import { setTeamCookie } from "@/server/auth";
import { json, readJson, route } from "@/server/http";
import { publicState, rejoinTeam } from "@/server/teams";

/** Move a team to this browser: { name, code } (code issued on the admin page). */
export const POST = route(async (req) => {
  const body = await readJson(req);
  const { team, token } = await rejoinTeam(body.name, body.code);
  const res = json(await publicState(team));
  setTeamCookie(res, token);
  return res;
});
