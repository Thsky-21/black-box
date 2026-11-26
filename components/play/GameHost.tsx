"use client";
import { useEffect, useRef, useState } from "react";
import { CHECKPOINTS, HINT_COSTS } from "@/lib/config";
import { SLOTS } from "@/lib/registry";
import type { Slot } from "@/lib/registry";
import { api, formatClock, HttpError, type PlayerState } from "@/lib/client/api";
import { useNow } from "./hooks";
import { loadGame, type GameCtx, type GameMeta, type HintResult } from "@/lib/client/games";

// Server replies that mean "your state changed under you": re-sync instead of showing an error.
const RESYNC = new Set(["time-up", "eliminated", "wrong-slot", "awaiting-volunteer", "finished", "not-started", "no-team"]);

type Props = {
  slot: Slot;
  /** sessionStorage key for ctx.progress (includes the start time, so an admin reset starts clean). */
  progressKey: string;
  onResync: () => void;
  /** New state from the server (used when the solving answer already carries it). */
  onState: (s: PlayerState) => void;
  onScore: (score: number) => void;
  toast: (text: string, kind?: "error") => void;
};

/** Mounts one plain-JS game with the ctx object from games/GEMINI.md §4. */
export function GameHost({ slot, progressKey, onResync, onState, onScore, toast }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [meta, setMeta] = useState<GameMeta | null>(null);
  const [failed, setFailed] = useState(false);
  const [lockUntil, setLockUntil] = useState(0);
  const cb = useRef({ onResync, onState, onScore, toast });
  useEffect(() => {
    cb.current = { onResync, onState, onScore, toast };
  });

  const { slot: index, gameId } = slot;

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const ctrl = new AbortController();
    let instance: { unmount?(): void } | void;
    let cancelled = false;
    let completed = false;
    let fallback = 0;
    let solvedState: PlayerState | null = null; // sent by the server with the solving answer

    const finish = () => {
      if (completed || cancelled) return;
      completed = true;
      window.clearTimeout(fallback);
      // The server already recorded the completion → phase is "volunteer" (the Solved box).
      if (solvedState) cb.current.onState(solvedState);
      else cb.current.onResync();
    };

    const onError = (e: unknown) => {
      if (e instanceof HttpError && RESYNC.has(e.code)) cb.current.onResync();
      else cb.current.toast("⚠ Connection problem. Please try again.", "error");
    };

    const ctx: GameCtx = {
      signal: ctrl.signal,
      hintCosts: HINT_COSTS,
      complete: finish,
      async checkAnswer(key, value) {
        try {
          const r = await api<{ correct: boolean; completed?: boolean; cooldownMs?: number; state?: PlayerState }>("/api/answer", { slot: index, key, value });
          if (r.cooldownMs && !cancelled) setLockUntil(Date.now() + r.cooldownMs);
          if (r.completed && !cancelled) {
            solvedState = r.state ?? null;
            // Games call ctx.complete() after their success animation (Final Transmission's
            // finale takes ~5 s); if one is much slower
            // or forgets, show the Solved box anyway.
            fallback = window.setTimeout(finish, 8000);
          }
          return r.correct === true;
        } catch (e) {
          onError(e);
          return false;
        }
      },
      async buyHint(): Promise<HintResult> {
        try {
          const r = await api<HintResult & { score?: number }>("/api/hint", { slot: index });
          if (typeof r.score === "number") cb.current.onScore(r.score);
          return { ok: r.ok, hint: r.hint, index: r.index, cost: r.cost, reason: r.reason };
        } catch (e) {
          onError(e);
          return { ok: false, reason: "no-hints-left" };
        }
      },
      progress: {
        get() {
          try {
            return JSON.parse(sessionStorage.getItem(progressKey) || "{}");
          } catch {
            return {};
          }
        },
        set(obj) {
          try {
            sessionStorage.setItem(progressKey, JSON.stringify(obj));
          } catch {
            /* storage full or blocked: progress just won't survive a refresh */
          }
        },
      },
    };

    loadGame(gameId)
      .then((mod) => {
        if (cancelled) return;
        setMeta(mod.meta);
        root.innerHTML = "";
        instance = mod.mount(root, ctx);
        // Warm up the next game's code now, so it appears instantly after "Continue".
        const next = SLOTS[index + 1];
        if (next) loadGame(next.gameId).catch(() => {});
      })
      .catch((err) => {
        console.error("[game] failed to load", gameId, err);
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      window.clearTimeout(fallback);
      ctrl.abort();
      try {
        instance?.unmount?.();
      } catch (err) {
        console.error("[game] unmount failed", gameId, err);
      }
      root.innerHTML = "";
      root.className = "fw-game-root";
    };
  }, [index, gameId, progressKey]);

  return (
    <>
      <div className="fw-game-head">
        <div className="bb-label">
          Checkpoint {slot.checkpoint} of {CHECKPOINTS} · Game {slot.game} of {slot.of}
          {slot.kind === "blackbox" && <span className="fw-bb-tag"> · Black Box</span>}
        </div>
        <h1 className="fw-h1">{meta?.title ?? " "}</h1>
      </div>
      {failed && (
        <div className="bb-feedback is-error fw-game-error">
          This game failed to load. Refresh the page; if it still fails, tell an organiser.
        </div>
      )}
      <div ref={rootRef} className="fw-game-root" />
      {lockUntil > 0 && <CooldownBanner until={lockUntil} />}
    </>
  );
}

/** Red countdown shown while the server has locked an answer after too many wrong tries. */
function CooldownBanner({ until }: { until: number }) {
  const now = useNow(200);
  const left = until - now;
  if (now === 0 || left <= 0) return null;
  return (
    <div className="bb-penalty is-show fw-cooldown" role="status" aria-live="polite">
      <div className="bb-penalty__title">⛔ Too many wrong answers</div>
      <div className="bb-penalty__count">{formatClock(left)}</div>
      <div className="fw-cooldown__text">This answer is locked. Think it through, then try again when the timer ends.</div>
    </div>
  );
}
