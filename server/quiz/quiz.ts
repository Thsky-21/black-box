import "server-only";
import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";
import { QUIZ, QUIZ_MS } from "@/lib/quiz-config";
import { ApiError, cookieBase } from "../http";
import { store } from "../store";
import { cleanTeamName } from "../teams";
import { QUESTION_BY_ID, QUESTIONS } from "./questions";

// Qualifier quiz. Fully separate from the Black Box game data: every key starts with "q:".
const K = {
  names: "q:names", //                       HASH nameLower → teamId
  team: (id: string) => `q:team:${id}`, //   HASH team fields (see QTeam)
  ans: (id: string) => `q:ans:${id}`, //     HASH questionId → chosen option index (original order)
  away: (id: string) => `q:away:${id}`, //   debounce: one violation (fullscreen exit / tab switch) per burst
  pinFail: (id: string) => `q:pinfail:${id}`,
};

export const QUIZ_COOKIE = "bb_quiz";
const COOKIE_MAX_AGE = 12 * 60 * 60;
const AWAY_DEBOUNCE_MS = 3000;
const PIN_FAIL_LIMIT = 6;
const PIN_FAIL_WINDOW_MS = 10 * 60 * 1000;

export type QTeam = {
  id: string;
  name: string;
  members: string;
  token: string;
  pin: string;
  createdAt: number;
  startedAt: number | null;
  extraMs: number;
  answered: number;
  submittedAt: number | null;
  auto: boolean;
  score: number | null;
  away: number;
  eliminated: boolean;
};

const num = (v: string | undefined) => (v == null || v === "" ? null : Number(v));

function parse(h: Record<string, string>): QTeam | null {
  if (!h.id) return null;
  return {
    id: h.id,
    name: h.name,
    members: h.members ?? "",
    token: h.token,
    pin: h.pin,
    createdAt: Number(h.createdAt),
    startedAt: num(h.startedAt),
    extraMs: num(h.extraMs) ?? 0,
    answered: num(h.answered) ?? 0,
    submittedAt: num(h.submittedAt),
    auto: h.auto === "1",
    score: num(h.score),
    away: num(h.away) ?? 0,
    eliminated: h.eliminated === "1",
  };
}

const getTeam = async (id: string) => parse(await store().hgetall(K.team(id)));
const deadlineOf = (t: QTeam) => (t.startedAt == null ? null : t.startedAt + QUIZ_MS + t.extraMs);

export type QPhase = "ready" | "playing" | "done";
const phaseOf = (t: QTeam): QPhase => (t.submittedAt != null ? "done" : t.startedAt == null ? "ready" : "playing");
const expired = (t: QTeam, now = Date.now()) =>
  t.startedAt != null && t.submittedAt == null && now > deadlineOf(t)! + QUIZ.graceMs;

// ── identity ──────────────────────────────────────────────────────────────────
const cookieValue = (t: Pick<QTeam, "id" | "token">) => `${t.id}.${t.token}`;

export function setQuizCookie(res: NextResponse, t: Pick<QTeam, "id" | "token">) {
  res.cookies.set(QUIZ_COOKIE, cookieValue(t), { ...cookieBase, maxAge: COOKIE_MAX_AGE });
}

async function teamFromCookie(cookie: string | undefined) {
  if (!cookie || cookie.length > 100) return null;
  const dot = cookie.indexOf(".");
  if (dot < 1) return null;
  const id = cookie.slice(0, dot);
  const secret = cookie.slice(dot + 1);
  if (!/^[0-9a-f]{1,32}$/.test(id)) return null;
  const t = await getTeam(id);
  if (!t || secret.length !== t.token.length) return null;
  return timingSafeEqual(Buffer.from(secret), Buffer.from(t.token)) ? t : null;
}

export const optionalQuizTeam = (req: NextRequest) => teamFromCookie(req.cookies.get(QUIZ_COOKIE)?.value);

/** The cookie's team; an expired run is finalised (auto-submitted) on the way. */
export async function requireQuizTeam(req: NextRequest) {
  const t = await optionalQuizTeam(req);
  if (!t) throw new ApiError(401, "no-team");
  return expired(t) ? finalize(t, true) : t;
}

function cleanMembers(raw: unknown) {
  if (raw == null) return "";
  if (typeof raw !== "string") throw new ApiError(400, "bad-members");
  const m = raw.normalize("NFC").replace(/\s+/g, " ").trim();
  if (m.length > 120) throw new ApiError(400, "bad-members");
  return m;
}

export async function registerQuizTeam(rawName: unknown, rawMembers: unknown) {
  const name = cleanTeamName(rawName);
  const members = cleanMembers(rawMembers);
  const s = store();
  const id = randomBytes(6).toString("hex");
  if (!(await s.hsetnx(K.names, name.toLowerCase(), id))) throw new ApiError(409, "name-taken");
  const token = randomBytes(24).toString("base64url");
  const pin = String(randomInt(1000, 10000));
  await s.hset(K.team(id), { id, name, members, token, pin, createdAt: Date.now(), answered: 0, extraMs: 0, away: 0 });
  return (await getTeam(id))!;
}

/** Same team on another browser: team name + the 4-digit PIN shown on their screen. */
export async function rejoinQuizTeam(rawName: unknown, rawPin: unknown) {
  const name = cleanTeamName(rawName);
  const pin = typeof rawPin === "string" ? rawPin.trim() : "";
  const s = store();
  const id = await s.hget(K.names, name.toLowerCase());
  const t = id ? await getTeam(id) : null;
  if (!t) throw new ApiError(403, "bad-rejoin");
  if (Number(await s.get(K.pinFail(t.id))) >= PIN_FAIL_LIMIT) throw new ApiError(429, "too-many-attempts");
  const ok = pin.length === t.pin.length && timingSafeEqual(Buffer.from(pin), Buffer.from(t.pin));
  if (!ok) {
    const n = await s.incr(K.pinFail(t.id));
    if (n === 1) await s.pexpire(K.pinFail(t.id), PIN_FAIL_WINDOW_MS);
    throw new ApiError(403, "bad-rejoin");
  }
  await s.del(K.pinFail(t.id));
  return t; // the old browser stays signed in too (lenient by design)
}

// ── question order: shuffled per team, stable across refreshes ───────────────
function rng(seed: string) {
  let a = createHash("sha256").update(seed).digest().readUInt32LE(0);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(arr: T[], rand: () => number) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** What the browser may see: text and options only. Option `i` is its original index. */
function paperFor(t: QTeam) {
  const rand = rng(`quiz:${t.id}`);
  return shuffled(QUESTIONS, rand).map((q) => ({
    id: q.id,
    text: q.text,
    options: shuffled(q.options.map((text, i) => ({ i, text })), rand),
  }));
}

// ── state ─────────────────────────────────────────────────────────────────────
export async function quizState(t: QTeam) {
  const now = Date.now();
  const phase = phaseOf(t);
  const base = {
    name: t.name,
    members: t.members,
    pin: t.pin,
    phase,
    serverNow: now,
    total: QUESTIONS.length,
    durationMin: QUIZ.durationMin,
  };
  if (phase === "ready") return base;
  if (phase === "done") return { ...base, answered: t.answered, submittedAt: t.submittedAt, auto: t.auto, eliminated: t.eliminated };
  const raw = await store().hgetall(K.ans(t.id));
  const answers: Record<string, number> = {};
  for (const [q, o] of Object.entries(raw)) answers[q] = Number(o);
  return { ...base, startedAt: t.startedAt, deadline: deadlineOf(t), questions: paperFor(t), answers, away: t.away, maxViolations: QUIZ.maxViolations };
}

export async function startQuiz(t: QTeam) {
  if (t.startedAt != null) return t;
  await store().hsetnx(K.team(t.id), "startedAt", Date.now());
  return (await getTeam(t.id))!;
}

function assertPlaying(t: QTeam) {
  if (t.startedAt == null) throw new ApiError(409, "not-started");
  if (t.submittedAt != null) throw new ApiError(409, "submitted");
  if (Date.now() > deadlineOf(t)! + QUIZ.graceMs) throw new ApiError(403, "time-up");
}

/** Saves (or changes) one choice. Answers stay editable until the team submits. */
export async function saveAnswer(t: QTeam, rawQ: unknown, rawO: unknown) {
  assertPlaying(t);
  const q = typeof rawQ === "string" ? QUESTION_BY_ID.get(rawQ) : undefined;
  if (!q) throw new ApiError(400, "bad-question");
  if (typeof rawO !== "number" || !Number.isInteger(rawO) || rawO < 0 || rawO >= q.options.length) {
    throw new ApiError(400, "bad-option");
  }
  const s = store();
  if (await s.hsetnx(K.ans(t.id), q.id, rawO)) await s.hincrby(K.team(t.id), "answered", 1);
  else await s.hset(K.ans(t.id), { [q.id]: rawO });
  return { ok: true };
}

/** Scores the saved answers and locks the paper. Idempotent: only the first call scores. */
async function finalize(t: QTeam, auto: boolean) {
  const s = store();
  const deadline = deadlineOf(t)!;
  const at = Math.max(t.startedAt!, Math.min(Date.now(), deadline));
  if (await s.hsetnx(K.team(t.id), "submittedAt", at)) {
    const raw = await s.hgetall(K.ans(t.id));
    let correct = 0;
    for (const [qid, o] of Object.entries(raw)) if (QUESTION_BY_ID.get(qid)?.answer === Number(o)) correct++;
    await s.hset(K.team(t.id), {
      score: correct * QUIZ.pointsPerCorrect,
      correct,
      answered: Object.keys(raw).length,
      auto: auto ? "1" : "0",
    });
  }
  return (await getTeam(t.id))!;
}

export async function submitQuiz(t: QTeam) {
  if (t.submittedAt != null) return t;
  if (t.startedAt == null) throw new ApiError(409, "not-started");
  return finalize(t, Date.now() > deadlineOf(t)!);
}

/**
 * A violation while the paper is open: leaving fullscreen or switching tab/window
 * (one burst of events counts once). Warnings up to maxViolations - 1; the
 * maxViolations-th eliminates the team: its paper is locked and scored as it stands.
 */
export async function reportAway(t: QTeam) {
  if (phaseOf(t) !== "playing") return { away: t.away, eliminated: t.eliminated, counted: false };
  const fresh = await store().set(K.away(t.id), "1", { nx: true, px: AWAY_DEBOUNCE_MS });
  if (!fresh) return { away: t.away, eliminated: false, counted: false };
  const away = await store().hincrby(K.team(t.id), "away", 1);
  if (away >= QUIZ.maxViolations) {
    await store().hset(K.team(t.id), { eliminated: "1" });
    await finalize(t, false);
    return { away, eliminated: true, counted: true };
  }
  return { away, eliminated: false, counted: true };
}

// ── admin ─────────────────────────────────────────────────────────────────────
async function listTeams() {
  const s = store();
  const ids = Object.values(await s.hgetall(K.names));
  const teams = (await s.hgetallMany(ids.map(K.team))).map(parse).filter((t): t is QTeam => !!t);
  const now = Date.now();
  return Promise.all(teams.map((t) => (expired(t, now) ? finalize(t, true) : t)));
}

const timeTaken = (t: QTeam) => (t.submittedAt != null && t.startedAt != null ? t.submittedAt - t.startedAt : null);

export async function quizOverview() {
  const now = Date.now();
  const teams = (await listTeams()).map((t) => ({
    id: t.id,
    name: t.name,
    members: t.members,
    pin: t.pin,
    status: t.eliminated ? "eliminated" : t.submittedAt != null ? (t.auto ? "timeout" : "submitted") : t.startedAt != null ? "writing" : "registered",
    answered: t.answered,
    score: t.score,
    timeMs: timeTaken(t),
    startedAt: t.startedAt,
    deadline: deadlineOf(t),
    away: t.away,
    createdAt: t.createdAt,
  }));
  // Finished papers first: score ↓, then quicker ↑. Then papers in progress, then teams not started, then eliminated (unranked).
  const group = (s: string) => (s === "submitted" || s === "timeout" ? 0 : s === "writing" ? 1 : s === "registered" ? 2 : 3);
  teams.sort(
    (a, b) =>
      group(a.status) - group(b.status) ||
      (b.score ?? -1) - (a.score ?? -1) ||
      (a.timeMs ?? Infinity) - (b.timeMs ?? Infinity) ||
      b.answered - a.answered ||
      a.createdAt - b.createdAt,
  );
  let rank = 0;
  const ranked = teams.map((t) => ({ ...t, rank: group(t.status) === 0 ? ++rank : null }));
  return { teams: ranked, total: QUESTIONS.length, maxScore: QUESTIONS.length * QUIZ.pointsPerCorrect, serverNow: now };
}

export async function quizCsv() {
  const { teams } = await quizOverview();
  // Quote everything, and neutralise spreadsheet formulas in team names.
  const esc = (v: unknown) => {
    const x = String(v ?? "");
    return `"${(/^[=+\-@]/.test(x) ? "'" + x : x).replace(/"/g, '""')}"`;
  };
  const fmt = (ms: number | null) => (ms == null ? "" : `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, "0")}`);
  const rows = [["rank", "team", "members", "status", "score", "answered", "time_taken", "violations"]];
  for (const t of teams) rows.push([t.rank ?? "", t.name, t.members, t.status, t.score ?? "", t.answered, fmt(t.timeMs), t.away].map(String));
  return "﻿" + rows.map((r) => r.map(esc).join(",")).join("\r\n");
}
