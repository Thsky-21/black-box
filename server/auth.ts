import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";
import { ApiError, clientIp, cookieBase } from "./http";
import { store } from "./store";
import { getTeamByToken } from "./teams";

export const TEAM_COOKIE = "bb_team";
const ADMIN_COOKIE = "bb_admin";
const TWELVE_HOURS = 12 * 60 * 60;

// ── team ──────────────────────────────────────────────────────────────────────
export function setTeamCookie(res: NextResponse, token: string) {
  res.cookies.set(TEAM_COOKIE, token, { ...cookieBase, maxAge: TWELVE_HOURS });
}

export async function requireTeam(req: NextRequest) {
  const t = await getTeamByToken(req.cookies.get(TEAM_COOKIE)?.value);
  if (!t) throw new ApiError(401, "no-team");
  return t;
}

// ── admin ─────────────────────────────────────────────────────────────────────
function adminKey() {
  const k = process.env.ADMIN_KEY;
  if (!k || k.length < 8) throw new ApiError(500, "admin-not-configured");
  return k;
}

/** The cookie holds an HMAC derived from ADMIN_KEY, never the key itself. */
const adminCookieValue = () => createHmac("sha256", adminKey()).update("bb-admin-v1").digest("hex");

const sha = (s: string) => createHash("sha256").update(s).digest();

export function isAdmin(req: NextRequest) {
  const c = req.cookies.get(ADMIN_COOKIE)?.value;
  if (!c) return false;
  const a = Buffer.from(c);
  const b = Buffer.from(adminCookieValue());
  return a.length === b.length && timingSafeEqual(a, b);
}

export function requireAdmin(req: NextRequest) {
  if (!isAdmin(req)) throw new ApiError(401, "not-admin");
}

const MAX_FAILS = 8;
const FAIL_WINDOW_MS = 10 * 60 * 1000;

/** Constant-time password check, rate-limited per IP. */
export async function checkAdminLogin(req: NextRequest, password: unknown) {
  const key = adminKey();
  const s = store();
  const failKey = `bb:adminfail:${clientIp(req)}`;
  if (Number(await s.get(failKey)) >= MAX_FAILS) throw new ApiError(429, "too-many-attempts");
  const ok = typeof password === "string" && timingSafeEqual(sha(password), sha(key));
  if (!ok) {
    await s.incr(failKey);
    await s.pexpire(failKey, FAIL_WINDOW_MS);
    throw new ApiError(401, "wrong-password");
  }
  await s.del(failKey);
}

export function setAdminCookie(res: NextResponse) {
  res.cookies.set(ADMIN_COOKIE, adminCookieValue(), { ...cookieBase, maxAge: TWELVE_HOURS });
}

export function clearAdminCookie(res: NextResponse) {
  res.cookies.set(ADMIN_COOKIE, "", { ...cookieBase, maxAge: 0 });
}
