// Event-wide constants. Safe to import from client and server (nothing secret here).

export const EVENT = {
  name: "Black Box",
  festival: "TECHFEST 2026",
  organiser: "Dept. of Electronics & Instrumentation Engineering",
  tagline: "Decode • Innovate • Overcome",
  motto: "You can't see inside, but you MUST figure it out",
} as const;

/** Checkpoints 1–2: 5 mini + 1 Black Box; checkpoint 3: 4 mini + 1 Black Box; checkpoint 4: 6 mini + 1 Black Box; checkpoint 5: 1 Black Box (see lib/registry.ts, which checks these). */
export const CHECKPOINTS = 5;
export const TOTAL_SLOTS = 25;

export const TIMER_MS = 45 * 60 * 1000;
/** Answers arriving this long after the deadline are still accepted (network latency). */
export const DEADLINE_GRACE_MS = 3000;

export type GameKind = "mini" | "blackbox";
export const POINTS: Record<GameKind, number> = { mini: 50, blackbox: 100 };

/** Price of hint 1, 2, 3 in a Black Box game (exposed to games as ctx.hintCosts). */
export const HINT_COSTS = [15, 25, 35] as const;

/** Brute-force lock: this many wrong answers in a row to the same question lock it for COOLDOWN_MS. */
export const WRONG_TRIES_BEFORE_LOCK = 5;
export const COOLDOWN_MS = 15_000;

/** Fullscreen exits and tab switches share one count; reaching this eliminates the team. */
export const MAX_VIOLATIONS = 2;

export const TEAM_NAME_MIN = 2;
export const TEAM_NAME_MAX = 24;
