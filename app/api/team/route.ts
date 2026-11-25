import { requireTeam, setTeamCookie, TEAM_COOKIE } from "@/server/auth";
import { json, readJson, route } from "@/server/http";
import { getTeamByToken, publicState, registerTeam } from "@/server/teams";

/** Register a team: { name } → sets the httpOnly team cookie. */
export const POST = route(async (req) => {
  const existing = await getTeamByToken(req.cookies.get(TEAM_COOKIE)?.value);
  if (existing) return publicState(existing); // this browser already has a team
  const body = await readJson(req);
  const { team, token } = await registerTeam(body.name);
  const res = json(await publicState(team));
  setTeamCookie(res, token);
  return res;
});

/** Current team, or 401 { error: "no-team" }. */
export const GET = route(async (req) => publicState(await requireTeam(req)));
