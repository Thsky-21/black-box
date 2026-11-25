import { requireAdmin } from "@/server/auth";
import { ApiError, readJson, route } from "@/server/http";
import { serverGame } from "@/server/games";
import { judge } from "@/server/judge";
import { HINT_COSTS } from "@/lib/config";
import { SLOTS } from "@/lib/registry";

// Admin "Test a game" sandbox. Judges answers and reveals hints for any game in the
// registry WITHOUT touching a team, the score or Redis. Admin cookie required.
const GAME_IDS = new Set(SLOTS.map((s) => s.gameId));

export const POST = route(async (req) => {
  requireAdmin(req);
  const body = await readJson(req);
  const gameId = String(body.gameId ?? "");
  if (!GAME_IDS.has(gameId)) throw new ApiError(400, "bad-game");
  const game = serverGame(gameId);

  if (body.action === "check") {
    const key = String(body.key ?? "");
    if (!Object.hasOwn(game.answers, key)) throw new ApiError(400, "bad-key");
    return { correct: judge(game.answers[key], body.value).correct };
  }

  if (body.action === "hint") {
    const i = Number(body.index);
    const hints = game.hints ?? [];
    if (!Number.isInteger(i) || i < 0 || i >= hints.length) return { ok: false, reason: "no-hints-left" };
    return { ok: true, hint: hints[i], index: i + 1, cost: HINT_COSTS[i] };
  }

  throw new ApiError(400, "bad-action");
});
