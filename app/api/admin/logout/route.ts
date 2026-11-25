import { clearAdminCookie } from "@/server/auth";
import { json, route } from "@/server/http";

export const POST = route(async () => {
  const res = json({ ok: true });
  clearAdminCookie(res);
  return res;
});
