import { checkAdminLogin, setAdminCookie } from "@/server/auth";
import { json, readJson, route } from "@/server/http";

/** { password } → sets the admin cookie. */
export const POST = route(async (req) => {
  const body = await readJson(req);
  await checkAdminLogin(req, body.password);
  const res = json({ ok: true });
  setAdminCookie(res);
  return res;
});
