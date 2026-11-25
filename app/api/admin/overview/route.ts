import { TIMER_MS, TOTAL_SLOTS } from "@/lib/config";
import { SLOTS } from "@/lib/registry";
import { requireAdmin } from "@/server/auth";
import { route } from "@/server/http";
import { deadlineOf, listTeams, phaseOf, rankTeams, readLog, registrationOpen } from "@/server/teams";

/** Everything the admin/projector page needs in one poll. */
export const GET = route(async (req) => {
  requireAdmin(req);
  const now = Date.now();
  const [teams, regOpen, log] = await Promise.all([listTeams(), registrationOpen(), readLog()]);
  return {
    serverNow: now,
    registrationOpen: regOpen,
    timerMs: TIMER_MS,
    totalSlots: TOTAL_SLOTS,
    log,
    teams: rankTeams(teams).map((t, i) => {
      const cur = SLOTS[Math.min(t.completed, TOTAL_SLOTS - 1)];
      return {
        rank: i + 1,
        id: t.id,
        name: t.name,
        score: t.score,
        phase: phaseOf(t, now),
        completed: t.completed,
        checkpoint: cur.checkpoint,
        game: cur.game,
        hintsUsed: t.hintsUsed,
        violations: t.violations,
        startedAt: t.startedAt,
        deadline: deadlineOf(t),
        extraMs: t.extraMs,
        finishedAt: t.finishedAt,
        lastScoreAt: t.lastScoreAt,
        rejoinCode: t.rejoinExp && t.rejoinExp > now ? t.rejoinCode : null,
      };
    }),
  };
});
