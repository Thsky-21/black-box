import "server-only";
import { randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import {
  DEADLINE_GRACE_MS, HINT_COSTS, MAX_VIOLATIONS, POINTS, TEAM_NAME_MAX, TEAM_NAME_MIN, TIMER_MS, TOTAL_SLOTS,
} from "@/lib/config";
import { SLOTS } from "@/lib/registry";
import { answerKeys, serverGame } from "./games";
import { ApiError } from "./http";
import { judge, ruleKind, WRONG_LIMITS } from "./judge";
import { store } from "./store";

// ── Redis keys ────────────────────────────────────────────────────────────────
// All writes that could double-count are guarded by HSETNX/SADD, so repeating
// a request (double click, retry, refresh) never awards points twice.
const K = {
  names: "bb:names", //                      HASH nameLower → teamId
  settings: "bb:settings", //                HASH regClosed
  log: "bb:log", //                          LIST of JSON events (newest first)
  team: (id: string) => `bb:team:${id}`, //  HASH team fields (see Team)
  token: (t: string) => `bb:token:${t}`, //  STRING → teamId
  done: (id: string) => `bb:done:${id}`, //  HASH slot → completedAt
  ack: (id: string) => `bb:ack:${id}`, //    HASH slot → volunteer step continued at
  solved: (id: string, s: number) => `bb:solved:${id}:${s}`, //            SET of solved answer keys
  found: (id: string, s: number, k: string) => `bb:found:${id}:${s}:${k}`, // SET of found pair indexes
  hints: (id: string, s: number) => `bb:hints:${id}:${s}`, //               HASH hintNo → boughtAt
  wrong: (id: string, s: number, k: string) => `bb:wrong:${id}:${s}:${k}`, // wrong tries in a row
  cool: (id: string, s: number, k: string) => `bb:cool:${id}:${s}:${k}`, //  cooldown lock (PX)
  vlock: (id: string) => `bb:vlock:${id}`, // debounce: one violation per burst of events
  rejoinFail: (id: string) => `bb:rejoinfail:${id}`,
};

const VIOLATION_DEBOUNCE_MS = 2500;
const REJOIN_CODE_TTL_MS = 10 * 60 * 1000;

export type Team = {
  id: string;
  name: string;
  token: string;
  createdAt: number;
  startedAt: number | null;
  extraMs: number;
  score: number;
  lastScoreAt: number | null;
  violations: number;
  eliminated: boolean;
  eliminatedAt: number | null;
  completed: number;
  acked: number;
  hintsUsed: number;
  finishedAt: number | null;
  rejoinCode: string | null;
  rejoinExp: number | null;
};

export type Phase = "ready" | "playing" | "volunteer" | "timeup" | "finished" | "eliminated";

const num = (v: string | undefined) => (v == null || v === "" ? null : Number(v));

function parseTeam(h: Record<string, string>): Team | null {
  if (!h.id) return null;
  return {
    id: h.id,
    name: h.name,
    token: h.token,
    createdAt: Number(h.createdAt),
    startedAt: num(h.startedAt),
    extraMs: num(h.extraMs) ?? 0,
    score: num(h.score) ?? 0,
    lastScoreAt: num(h.lastScoreAt),
    violations: num(h.violations) ?? 0,
    eliminated: h.eliminated === "1",
    eliminatedAt: num(h.eliminatedAt),
    completed: num(h.completed) ?? 0,
    acked: num(h.acked) ?? 0,
    hintsUsed: num(h.hintsUsed) ?? 0,
    finishedAt: num(h.finishedAt),
    rejoinCode: h.rejoinCode || null,
    rejoinExp: num(h.rejoinExp),
  };
}

export async function getTeam(id: string) {
  return parseTeam(await store().hgetall(K.team(id)));
}

export async function getTeamByToken(token: string | undefined) {
  if (!token || token.length > 100) return null;
  const id = await store().get(K.token(token));
  if (!id) return null;
  const t = await getTeam(id);
  return t && t.token === token ? t : null;
}

export async function logEvent(msg: string) {
  const s = store();
  await s.lpush(K.log, JSON.stringify({ t: Date.now(), msg }));
  await s.ltrim(K.log, 0, 199);
}

export async function readLog(n = 60): Promise<{ t: number; msg: string }[]> {
  return (await store().lrange(K.log, 0, n - 1)).map((x) => JSON.parse(x));
}

// ── settings ──────────────────────────────────────────────────────────────────
export async function registrationOpen() {
  return (await store().hget(K.settings, "regClosed")) !== "1";
}

export async function setRegistrationOpen(open: boolean) {
  await store().hset(K.settings, { regClosed: open ? "0" : "1" });
  await logEvent(`Admin ${open ? "opened" : "closed"} registration`);
}

// ── derived state ─────────────────────────────────────────────────────────────
export function deadlineOf(t: Team) {
  return t.startedAt == null ? null : t.startedAt + TIMER_MS + t.extraMs;
}

export function phaseOf(t: Team, now = Date.now()): Phase {
  if (t.eliminated) return "eliminated";
  if (t.completed > t.acked) return "volunteer";
  if (t.completed >= TOTAL_SLOTS) return "finished";
  if (t.startedAt == null) return "ready";
  if (now > deadlineOf(t)!) return "timeup";
  return "playing";
}

/** Throws unless the team may answer / buy hints right now. */
function assertPlaying(t: Team, now: number) {
  if (t.eliminated) throw new ApiError(403, "eliminated");
  if (t.startedAt == null) throw new ApiError(409, "not-started");
  if (t.completed >= TOTAL_SLOTS) throw new ApiError(409, "finished");
  if (now > deadlineOf(t)! + DEADLINE_GRACE_MS) throw new ApiError(403, "time-up");
  if (t.acked < t.completed) throw new ApiError(409, "awaiting-volunteer");
}

function assertCurrentSlot(t: Team, slot: unknown): number {
  if (typeof slot !== "number" || !Number.isInteger(slot) || slot < 0 || slot >= TOTAL_SLOTS) {
    throw new ApiError(400, "bad-slot");
  }
  if (slot !== t.completed) throw new ApiError(409, "wrong-slot", { current: t.completed });
  return slot;
}

async function boughtHints(t: Team, slot: number): Promise<string[]> {
  const def = SLOTS[slot];
  if (!def || def.kind !== "blackbox") return [];
  const n = await store().hlen(K.hints(t.id, slot));
  const hints = serverGame(def.gameId).hints ?? [];
  return hints.slice(0, n);
}

/** What the player's browser is allowed to know. */
export async function publicState(t: Team) {
  const now = Date.now();
  const current = t.completed < TOTAL_SLOTS ? t.completed : null;
  return {
    name: t.name,
    phase: phaseOf(t, now),
    serverNow: now,
    startedAt: t.startedAt,
    deadline: deadlineOf(t),
    finishedAt: t.finishedAt,
    score: t.score,
    completed: t.completed,
    acked: t.acked,
    totalSlots: TOTAL_SLOTS,
    current: current == null ? null : SLOTS[current],
    hints: current == null ? [] : await boughtHints(t, current),
    hintCosts: HINT_COSTS,
    violations: t.violations,
    maxViolations: MAX_VIOLATIONS,
  };
}

// ── registration & identity ───────────────────────────────────────────────────
export function cleanTeamName(raw: unknown): string {
  if (typeof raw !== "string") throw new ApiError(400, "bad-name");
  const name = raw.normalize("NFC").replace(/\s+/g, " ").trim();
  if (name.length < TEAM_NAME_MIN || name.length > TEAM_NAME_MAX) throw new ApiError(400, "bad-name-length");
  if (!/^[\p{L}\p{N} _.&'!-]+$/u.test(name)) throw new ApiError(400, "bad-name-chars");
  return name;
}

const newToken = () => randomBytes(24).toString("base64url");

export async function registerTeam(rawName: unknown) {
  const name = cleanTeamName(rawName);
  if (!(await registrationOpen())) throw new ApiError(403, "registration-closed");
  const s = store();
  const id = randomBytes(6).toString("hex");
  if (!(await s.hsetnx(K.names, name.toLowerCase(), id))) throw new ApiError(409, "name-taken");
  const token = newToken();
  await s.hset(K.team(id), { id, name, token, createdAt: Date.now(), score: 0, violations: 0, completed: 0, acked: 0, hintsUsed: 0, extraMs: 0 });
  await s.set(K.token(token), id);
  await logEvent(`Team "${name}" registered`);
  return { team: (await getTeam(id))!, token };
}

/** Moves a team to a new browser using a one-time code issued from the admin page. */
export async function rejoinTeam(rawName: unknown, rawCode: unknown) {
  const name = cleanTeamName(rawName);
  const code = typeof rawCode === "string" ? rawCode.trim() : "";
  const s = store();
  const id = await s.hget(K.names, name.toLowerCase());
  const t = id ? await getTeam(id) : null;
  const ok =
    !!t && !!t.rejoinCode && t.rejoinExp! > Date.now() && code.length === t.rejoinCode.length &&
    timingSafeEqual(Buffer.from(code), Buffer.from(t.rejoinCode));
  if (!ok) {
    if (t) {
      const fails = await s.incr(K.rejoinFail(t.id));
      await s.pexpire(K.rejoinFail(t.id), REJOIN_CODE_TTL_MS);
      if (fails >= 5) await s.hdel(K.team(t.id), "rejoinCode", "rejoinExp"); // burn the code
    }
    throw new ApiError(403, "bad-rejoin");
  }
  const token = newToken();
  await s.del(K.token(t.token), K.rejoinFail(t.id));
  await s.hset(K.team(t.id), { token });
  await s.hdel(K.team(t.id), "rejoinCode", "rejoinExp");
  await s.set(K.token(token), t.id);
  await logEvent(`Team "${t.name}" rejoined on a new device`);
  return { team: (await getTeam(t.id))!, token };
}

// ── play ──────────────────────────────────────────────────────────────────────
export async function startTimer(t: Team) {
  if (t.eliminated) throw new ApiError(403, "eliminated");
  if (await store().hsetnx(K.team(t.id), "startedAt", Date.now())) {
    await logEvent(`Team "${t.name}" started`);
  }
  return (await getTeam(t.id))!;
}

async function completeSlot(t: Team, slot: number, points: number, why: string) {
  const s = store();
  const now = Date.now();
  if (!(await s.hsetnx(K.done(t.id), String(slot), now))) return false; // already completed
  const completed = await s.hincrby(K.team(t.id), "completed", 1);
  if (points > 0) {
    await s.hincrby(K.team(t.id), "score", points);
    await s.hset(K.team(t.id), { lastScoreAt: now });
  }
  if (completed >= TOTAL_SLOTS) await s.hset(K.team(t.id), { finishedAt: now });
  const d = SLOTS[slot];
  await logEvent(`Team "${t.name}" ${why} checkpoint ${d.checkpoint} game ${d.game}${points ? ` (+${points})` : ""}`);
  return true;
}

export async function submitAnswer(t: Team, rawSlot: unknown, rawKey: unknown, value: unknown) {
  const now = Date.now();
  assertPlaying(t, now);
  const slot = assertCurrentSlot(t, rawSlot);
  const def = SLOTS[slot];
  const game = serverGame(def.gameId);
  if (typeof rawKey !== "string" || !Object.hasOwn(game.answers, rawKey)) throw new ApiError(400, "bad-key");
  const key = rawKey;
  const rule = game.answers[key];
  const s = store();

  const coolMs = await s.pttl(K.cool(t.id, slot, key));
  if (coolMs > 0) return { correct: false, cooldownMs: coolMs };

  const verdict = judge(rule, value);
  if (!verdict.correct) {
    const limit = WRONG_LIMITS[ruleKind(rule)];
    if (limit) {
      const n = await s.incr(K.wrong(t.id, slot, key));
      await s.pexpire(K.wrong(t.id, slot, key), 10 * 60 * 1000);
      if (n >= limit.tries) {
        await s.set(K.cool(t.id, slot, key), "1", { px: limit.cooldownMs });
        await s.del(K.wrong(t.id, slot, key));
        return { correct: false, cooldownMs: limit.cooldownMs };
      }
    }
    return { correct: false };
  }

  await s.del(K.wrong(t.id, slot, key));
  let keySolved = true;
  if (verdict.pairIndex != null && typeof rule === "object" && !Array.isArray(rule) && "pairs" in rule) {
    await s.sadd(K.found(t.id, slot, key), String(verdict.pairIndex));
    keySolved = (await s.scard(K.found(t.id, slot, key))) >= rule.pairs.length;
  }
  let completed = false;
  if (keySolved) {
    await s.sadd(K.solved(t.id, slot), key);
    if ((await s.scard(K.solved(t.id, slot))) >= answerKeys(def.gameId).length) {
      completed = await completeSlot(t, slot, POINTS[def.kind], "solved");
    }
  }
  return { correct: true, completed };
}

export async function buyHint(t: Team, rawSlot: unknown) {
  assertPlaying(t, Date.now());
  const slot = assertCurrentSlot(t, rawSlot);
  const def = SLOTS[slot];
  if (def.kind !== "blackbox") throw new ApiError(400, "no-hints-here");
  const hints = serverGame(def.gameId).hints ?? [];
  const s = store();
  const n = (await s.hlen(K.hints(t.id, slot))) + 1;
  if (n > hints.length) return { ok: false, reason: "no-hints-left" as const };
  const cost = HINT_COSTS[n - 1];
  if (t.score < cost) return { ok: false, reason: "no-points" as const };
  if (!(await s.hsetnx(K.hints(t.id, slot), String(n), Date.now()))) {
    // A parallel request bought hint n a moment ago: return it without charging again.
    return { ok: true, index: n, cost, hint: hints[n - 1], score: (await getTeam(t.id))!.score };
  }
  const score = await s.hincrby(K.team(t.id), "score", -cost);
  if (score < 0) {
    // Lost a race with another deduction: undo.
    await s.hincrby(K.team(t.id), "score", cost);
    await s.hdel(K.hints(t.id, slot), String(n));
    return { ok: false, reason: "no-points" as const };
  }
  await s.hincrby(K.team(t.id), "hintsUsed", 1);
  await logEvent(`Team "${t.name}" bought hint ${n} in checkpoint ${def.checkpoint} (−${cost})`);
  return { ok: true, index: n, cost, hint: hints[n - 1], score };
}

export async function reportViolation(t: Team, kind: unknown) {
  const label = kind === "fullscreen" ? "left fullscreen" : kind === "blur" ? "switched tab/window" : null;
  if (!label) throw new ApiError(400, "bad-kind");
  if (phaseOf(t) !== "playing") return { violations: t.violations, eliminated: t.eliminated, counted: false };
  const s = store();
  // Leaving fullscreen with Alt+Tab fires several events at once; count them as one.
  if (!(await s.set(K.vlock(t.id), "1", { nx: true, px: VIOLATION_DEBOUNCE_MS }))) {
    return { violations: t.violations, eliminated: t.eliminated, counted: false };
  }
  const violations = await s.hincrby(K.team(t.id), "violations", 1);
  let eliminated = false;
  if (violations >= MAX_VIOLATIONS) {
    await s.hset(K.team(t.id), { eliminated: "1", eliminatedAt: Date.now() });
    eliminated = true;
    await logEvent(`⚠ Team "${t.name}" ELIMINATED (${label}, violation ${violations})`);
  } else {
    await logEvent(`Team "${t.name}" warned: ${label} (violation ${violations})`);
  }
  return { violations, eliminated, counted: true };
}

/** "Got the piece — Continue" after the volunteer overlay. Idempotent. */
export async function continueAfterVolunteer(t: Team, rawSlot: unknown) {
  if (t.eliminated) throw new ApiError(403, "eliminated");
  if (typeof rawSlot !== "number" || !Number.isInteger(rawSlot)) throw new ApiError(400, "bad-slot");
  if (rawSlot < t.acked) return (await getTeam(t.id))!; // already continued
  if (rawSlot !== t.acked || rawSlot >= t.completed) throw new ApiError(409, "wrong-slot");
  const s = store();
  if (await s.hsetnx(K.ack(t.id), String(rawSlot), Date.now())) await s.hincrby(K.team(t.id), "acked", 1);
  return (await getTeam(t.id))!;
}

// ── admin ─────────────────────────────────────────────────────────────────────
export async function listTeams(): Promise<Team[]> {
  const s = store();
  const ids = await s.hvals(K.names);
  const rows = await s.hgetallMany(ids.map(K.team));
  return rows.map(parseTeam).filter((t): t is Team => !!t);
}

/** Points descending, then whoever reached that score first. */
export function rankTeams(teams: Team[]) {
  return [...teams].sort(
    (a, b) =>
      b.score - a.score ||
      (a.lastScoreAt ?? Infinity) - (b.lastScoreAt ?? Infinity) ||
      a.createdAt - b.createdAt,
  );
}

function perSlotKeys(id: string) {
  const keys: string[] = [K.done(id), K.ack(id), K.vlock(id), K.rejoinFail(id)];
  for (const d of SLOTS) {
    keys.push(K.solved(id, d.slot), K.hints(id, d.slot));
    for (const k of answerKeys(d.gameId)) keys.push(K.found(id, d.slot, k), K.wrong(id, d.slot, k), K.cool(id, d.slot, k));
  }
  return keys;
}

async function mustGetTeam(id: unknown) {
  const t = typeof id === "string" ? await getTeam(id) : null;
  if (!t) throw new ApiError(404, "no-team");
  return t;
}

export type AdminAction =
  | "reinstate" | "addTime" | "adjustScore" | "skipGame" | "rejoinCode" | "resetTeam" | "deleteTeam" | "setRegistration";

export async function adminAction(action: unknown, body: Record<string, unknown>) {
  const s = store();
  switch (action as AdminAction) {
    case "setRegistration":
      await setRegistrationOpen(body.open === true);
      return {};

    case "reinstate": {
      const t = await mustGetTeam(body.teamId);
      await s.hset(K.team(t.id), { eliminated: "0", violations: 0 });
      await s.hdel(K.team(t.id), "eliminatedAt");
      await logEvent(`Admin reinstated "${t.name}" (violations reset)`);
      return {};
    }

    case "addTime": {
      const t = await mustGetTeam(body.teamId);
      const minutes = Number(body.minutes);
      if (!Number.isFinite(minutes) || minutes === 0 || Math.abs(minutes) > 60) throw new ApiError(400, "bad-minutes");
      await s.hincrby(K.team(t.id), "extraMs", Math.round(minutes * 60_000));
      await logEvent(`Admin gave "${t.name}" ${minutes > 0 ? "+" : ""}${minutes} min`);
      return {};
    }

    case "adjustScore": {
      const t = await mustGetTeam(body.teamId);
      const delta = Number(body.delta);
      if (!Number.isInteger(delta) || delta === 0 || Math.abs(delta) > 1000) throw new ApiError(400, "bad-delta");
      await s.hincrby(K.team(t.id), "score", delta);
      if (delta > 0) await s.hset(K.team(t.id), { lastScoreAt: Date.now() });
      await logEvent(`Admin adjusted "${t.name}" score by ${delta > 0 ? "+" : ""}${delta}`);
      return {};
    }

    case "skipGame": {
      // For a broken game or device: completes the current game with 0 points.
      const t = await mustGetTeam(body.teamId);
      if (t.completed >= TOTAL_SLOTS) throw new ApiError(409, "finished");
      if (t.acked < t.completed) throw new ApiError(409, "awaiting-volunteer");
      await completeSlot(t, t.completed, 0, "was skipped past (admin)");
      return {};
    }

    case "rejoinCode": {
      const t = await mustGetTeam(body.teamId);
      const code = String(randomInt(100000, 1000000));
      await s.hset(K.team(t.id), { rejoinCode: code, rejoinExp: Date.now() + REJOIN_CODE_TTL_MS });
      await s.del(K.rejoinFail(t.id));
      await logEvent(`Admin issued a rejoin code for "${t.name}"`);
      return { code, expiresInMin: REJOIN_CODE_TTL_MS / 60_000 };
    }

    case "resetTeam": {
      const t = await mustGetTeam(body.teamId);
      await s.del(...perSlotKeys(t.id));
      await s.hdel(K.team(t.id), "startedAt", "lastScoreAt", "eliminatedAt", "finishedAt", "rejoinCode", "rejoinExp");
      await s.hset(K.team(t.id), { score: 0, violations: 0, eliminated: "0", completed: 0, acked: 0, hintsUsed: 0, extraMs: 0 });
      await logEvent(`Admin reset "${t.name}" to the start`);
      return {};
    }

    case "deleteTeam": {
      const t = await mustGetTeam(body.teamId);
      await s.del(...perSlotKeys(t.id), K.team(t.id), K.token(t.token));
      await s.hdel(K.names, t.name.toLowerCase());
      await logEvent(`Admin deleted team "${t.name}"`);
      return {};
    }

    default:
      throw new ApiError(400, "bad-action");
  }
}
