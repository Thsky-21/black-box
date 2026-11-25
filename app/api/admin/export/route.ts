import { requireAdmin } from "@/server/auth";
import { route } from "@/server/http";
import { listTeams, phaseOf, rankTeams } from "@/server/teams";

const iso = (t: number | null) => (t ? new Date(t).toISOString() : "");
const cell = (v: unknown) => {
  const s = String(v ?? "");
  // Quote, and neutralise spreadsheet formulas in team names.
  return `"${(/^[=+\-@]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`;
};

/** Final results as CSV (open in Excel / Google Sheets). */
export const GET = route(async (req) => {
  requireAdmin(req);
  const now = Date.now();
  const rows = rankTeams(await listTeams()).map((t, i) => [
    i + 1, t.name, t.score, t.completed, t.hintsUsed, t.violations, phaseOf(t, now),
    iso(t.startedAt), iso(t.finishedAt), iso(t.lastScoreAt),
  ]);
  const header = ["rank", "team", "score", "games_completed", "hints_used", "violations", "status", "started_at", "finished_at", "last_score_at"];
  const csv = [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
  const stamp = new Date(now).toISOString().slice(0, 16).replace(/:/g, "");
  return new Response("﻿" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="black-box-results-${stamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
});
