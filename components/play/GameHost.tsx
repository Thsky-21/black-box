"use client";
import { useEffect, useRef, useState } from "react";
import { CHECKPOINTS, GAMES_PER_CHECKPOINT, HINT_COSTS } from "@/lib/config";
import type { Slot } from "@/lib/registry";
import { api, HttpError } from "@/lib/client/api";
import { loadGame, type GameCtx, type GameMeta, type HintResult } from "@/lib/client/games";

// Server replies that mean "your state changed under you": re-sync instead of showing an error.
const RESYNC = new Set(["time-up", "eliminated", "wrong-slot", "awaiting-volunteer", "finished", "not-started", "no-team"]);

type Props = {
  slot: Slot;
  /** sessionStorage key for ctx.progress (includes the start time, so an admin reset starts clean). */
  progressKey: string;
  onResync: () => void;
  onScore: (score: number) => void;
  toast: (text: string, kind?: "error") => void;
};

/** Mounts one plain-JS game with the ctx object from games/GEMINI.md §4. */
export function GameHost({ slot, progressKey, onResync, onScore, toast }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [meta, setMeta] = useState<GameMeta | null>(null);
  const [failed, setFailed] = useState(false);
  const cb = useRef({ onResync, onScore, toast });
  useEffect(() => {
    cb.current = { onResync, onScore, toast };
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

    const finish = () => {
      if (completed || cancelled) return;
      completed = true;
      window.clearTimeout(fallback);
      cb.current.onResync(); // server already recorded the completion → phase becomes "volunteer"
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
          const r = await api<{ correct: boolean; completed?: boolean; cooldownMs?: number }>("/api/answer", { slot: index, key, value });
          if (r.cooldownMs) cb.current.toast(`⏳ Too many wrong tries. This answer is locked for ${Math.ceil(r.cooldownMs / 1000)}s.`);
          // If a game forgets ctx.complete(), move on anyway once the server says it is done.
          if (r.completed && !cancelled) fallback = window.setTimeout(finish, 3000);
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
          Checkpoint {slot.checkpoint} of {CHECKPOINTS} · Game {slot.game} of {GAMES_PER_CHECKPOINT}
          {slot.kind === "blackbox" && <span className="fw-bb-tag"> · Black Box</span>}
        </div>
        <h1 className="fw-h1">{meta?.title ?? " "}</h1>
      </div>
      {failed && (
        <div className="bb-feedback is-error fw-game-error">
          This game failed to load. Raise your hand and a volunteer will help.
        </div>
      )}
      <div ref={rootRef} className="fw-game-root" />
    </>
  );
}
