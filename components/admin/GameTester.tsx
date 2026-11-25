"use client";
import { useEffect, useRef, useState } from "react";
import { CHECKPOINTS, GAMES_PER_CHECKPOINT, HINT_COSTS } from "@/lib/config";
import { SLOTS, type Slot } from "@/lib/registry";
import { api } from "@/lib/client/api";
import { loadGame, type GameCtx, type HintResult } from "@/lib/client/games";

// Admin "Test a game" sandbox: plays any game with a throwaway ctx. Answers are judged by
// /api/admin/test (no team, no score, no timer, no anti-cheat). Hints are free here.

/** Game picker, grouped by checkpoint. Titles come from each game's meta. */
export function GameTester({ onExit }: { onExit: () => void }) {
  const [slot, setSlot] = useState<Slot | null>(null);
  const [titles, setTitles] = useState<Record<string, string>>({});

  useEffect(() => {
    let live = true;
    for (const id of new Set(SLOTS.map((s) => s.gameId))) {
      loadGame(id)
        .then((m) => live && setTitles((t) => ({ ...t, [id]: m.meta.title })))
        .catch(() => live && setTitles((t) => ({ ...t, [id]: "⚠ failed to load" })));
    }
    return () => { live = false; };
  }, []);

  if (slot) return <Sandbox slot={slot} title={titles[slot.gameId]} onBack={() => setSlot(null)} onExit={onExit} />;

  return (
    <div className="ad">
      <div className="ad-top">
        <span className="fw-logo">Black<span>Box</span></span>
        <span className="ad-top__tag">Test a game</span>
        <span className="ad-top__spacer" />
        <button className="ad-btn" onClick={onExit}>← Control desk</button>
      </div>
      <div className="gt-main">
        <p className="gt-intro">Play any game exactly as teams see it. Nothing here touches teams, scores or the leaderboard. Hints are free.</p>
        {Array.from({ length: CHECKPOINTS }, (_, c) => (
          <section className="gt-cp" key={c}>
            <div className="bb-label">Checkpoint {c + 1}</div>
            <div className="gt-grid">
              {SLOTS.filter((s) => s.checkpoint === c + 1).map((s) => (
                <button key={s.slot} className={`gt-card ${s.kind === "blackbox" ? "is-bb" : ""}`} onClick={() => setSlot(s)}>
                  <span className="gt-card__pos">Game {s.game}{s.kind === "blackbox" ? " · Black Box" : ""}</span>
                  <span className="gt-card__title">{titles[s.gameId] ?? "…"}</span>
                  <span className="gt-card__id">{s.gameId}</span>
                </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

function Sandbox({ slot, title, onBack, onExit }: { slot: Slot; title?: string; onBack: () => void; onExit: () => void }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState(0); // bump to restart the game from scratch
  const [solved, setSolved] = useState(false);
  const [failed, setFailed] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const { gameId } = slot;

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const ctrl = new AbortController();
    let instance: { unmount?(): void } | void;
    let cancelled = false;
    let hintsUsed = 0;
    let saved: unknown = {};
    const say = (t: string) => !cancelled && setNote(t);

    const ctx: GameCtx = {
      signal: ctrl.signal,
      hintCosts: HINT_COSTS,
      complete: () => {
        if (cancelled) return;
        setSolved(true);
        window.scrollTo({ top: 0, behavior: "smooth" }); // the "Solved" banner sits above the game
      },
      async checkAnswer(key, value) {
        try {
          const r = await api<{ correct: boolean }>("/api/admin/test", { action: "check", gameId, key, value });
          say(`checkAnswer("${key}") → ${r.correct ? "correct ✓" : "wrong ✗"}`);
          return r.correct === true;
        } catch (e) {
          say(`checkAnswer("${key}") failed: ${e instanceof Error ? e.message : "network error"}`);
          return false;
        }
      },
      async buyHint(): Promise<HintResult> {
        try {
          const r = await api<HintResult>("/api/admin/test", { action: "hint", gameId, index: hintsUsed });
          if (r.ok) hintsUsed++;
          return r;
        } catch {
          return { ok: false, reason: "no-hints-left" };
        }
      },
      progress: {
        get: () => JSON.parse(JSON.stringify(saved ?? {})),
        set: (obj) => { saved = obj; },
      },
    };

    loadGame(gameId)
      .then((mod) => {
        if (cancelled) return;
        root.innerHTML = "";
        instance = mod.mount(root, ctx);
      })
      .catch((err) => {
        console.error("[test] failed to load", gameId, err);
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      ctrl.abort();
      try { instance?.unmount?.(); } catch (err) { console.error("[test] unmount failed", gameId, err); }
      root.innerHTML = "";
      root.className = "fw-game-root";
    };
  }, [gameId, run]);

  const restart = () => { setSolved(false); setFailed(false); setNote(null); setRun((n) => n + 1); };

  return (
    <div className="ad gt-play">
      <div className="ad-top">
        <span className="fw-logo">Black<span>Box</span></span>
        <span className="ad-top__tag gt-tag">TEST MODE · not scored</span>
        <span className="ad-top__spacer" />
        <button className="ad-btn" onClick={restart}>↻ Restart game</button>
        <button className="ad-btn" onClick={onBack}>☰ All games</button>
        <button className="ad-btn" onClick={onExit}>← Control desk</button>
      </div>
      <main className="bb-main">
        <div className="fw-game-head">
          <div className="bb-label">
            Checkpoint {slot.checkpoint} of {CHECKPOINTS} · Game {slot.game} of {GAMES_PER_CHECKPOINT}
            {slot.kind === "blackbox" && <span className="fw-bb-tag"> · Black Box</span>}
          </div>
          <h1 className="fw-h1">{title ?? " "}</h1>
        </div>
        {failed && <div className="bb-feedback is-error fw-game-error">This game failed to load. Check the browser console.</div>}
        {solved && (
          <div className="gt-solved" role="status">
            <strong>✅ Solved: the game called ctx.complete()</strong>
            <span>Teams would now see the &ldquo;Solved&rdquo; box with Continue.</span>
            <button className="ad-btn is-green" onClick={restart}>↻ Play again</button>
          </div>
        )}
        <div ref={rootRef} className="fw-game-root" key={run} />
      </main>
      {note && <div className="gt-note">{note}</div>}
    </div>
  );
}
