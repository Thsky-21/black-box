import "server-only";
import { COOLDOWN_MS, WRONG_TRIES_BEFORE_LOCK } from "@/lib/config";

// Server-side judging. Must match the rules in games/GEMINI.md §4 and the
// judge() in the preview harness there.

export type AnswerRule =
  | string
  | readonly string[]
  | { type: "text"; value: string | readonly string[] }
  | { type: "exact"; value: unknown }
  | { type: "pairs"; pairs: readonly (readonly [string, string])[] }
  | { type: "circle"; x: number; y: number; r: number };

export type RuleKind = "text" | "exact" | "pairs" | "circle";

export function ruleKind(rule: AnswerRule): RuleKind {
  if (typeof rule === "string" || Array.isArray(rule)) return "text";
  return (rule as { type: RuleKind }).type;
}

const norm = (v: unknown) => String(v).trim().toUpperCase();
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export type Verdict = { correct: boolean; pairIndex?: number };

export function judge(rule: AnswerRule, value: unknown): Verdict {
  if (typeof rule === "string" || Array.isArray(rule)) {
    return { correct: typeof value === "string" && ([] as string[]).concat(rule).map(norm).includes(norm(value)) };
  }
  const r = rule as Exclude<AnswerRule, string | readonly string[]>;
  switch (r.type) {
    case "text":
      return { correct: typeof value === "string" && ([] as string[]).concat(r.value).map(norm).includes(norm(value)) };
    case "exact":
      return { correct: same(r.value, value) };
    case "pairs": {
      if (!Array.isArray(value) || value.length !== 2 || !value.every((v) => typeof v === "string")) return { correct: false };
      const given = [...value].sort();
      const i = r.pairs.findIndex((p) => same([...p].sort(), given));
      return i >= 0 ? { correct: true, pairIndex: i } : { correct: false };
    }
    case "circle": {
      const v = value as { x?: unknown; y?: unknown } | null;
      if (!v || typeof v.x !== "number" || typeof v.y !== "number" || !Number.isFinite(v.x) || !Number.isFinite(v.y)) {
        return { correct: false };
      }
      return { correct: Math.hypot(v.x - r.x, v.y - r.y) <= r.r };
    }
    default:
      return { correct: false };
  }
}

/** Brute-force limits per rule type: `tries` wrong in a row → `cooldownMs` lockout. null = no lockout. */
export const WRONG_LIMITS: Record<RuleKind, { tries: number; cooldownMs: number } | null> = {
  text: { tries: WRONG_TRIES_BEFORE_LOCK, cooldownMs: COOLDOWN_MS },
  exact: { tries: WRONG_TRIES_BEFORE_LOCK, cooldownMs: COOLDOWN_MS },
  circle: { tries: 8, cooldownMs: COOLDOWN_MS }, // clicking games need a few more misses
  pairs: null, // memory games need misses; guessing pairs gains little
};
