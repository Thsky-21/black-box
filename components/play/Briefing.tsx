"use client";
import { useState } from "react";
import { CHECKPOINTS, COOLDOWN_MS, GAMES_PER_CHECKPOINT, WRONG_TRIES_BEFORE_LOCK, HINT_COSTS, MAX_VIOLATIONS, POINTS, TIMER_MS, TOTAL_SLOTS } from "@/lib/config";
import { api, HttpError, type PlayerState } from "@/lib/client/api";
import { enterFullscreen, useFullscreenSupported } from "./hooks";
import { Logo } from "./Header";

const MAX_POINTS = (TOTAL_SLOTS - CHECKPOINTS) * POINTS.mini + CHECKPOINTS * POINTS.blackbox;

export function Briefing({ st, onStarted }: { st: PlayerState; onStarted: (s: PlayerState) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fsSupported = useFullscreenSupported();
  const minutes = TIMER_MS / 60_000;

  async function start() {
    if (busy) return;
    setBusy(true);
    setError("");
    await enterFullscreen(); // must run inside the click for the browser to allow it
    try {
      onStarted(await api<PlayerState>("/api/start", {}));
    } catch (e) {
      setError(e instanceof HttpError && e.code === "eliminated" ? "This team has been eliminated." : "Can't reach the server. Try again.");
      setBusy(false);
    }
  }

  return (
    <>
      <header className="fw-header"><Logo /><div className="fw-team" style={{ display: "block" }}>Team <strong>{st.name}</strong></div></header>
      <main className="bb-main fw-brief">
        <div style={{ textAlign: "center" }}><div className="bb-label">Team {st.name} · Briefing</div></div>
        <h1 className="fw-h1">Probe the unknown</h1>
        <p className="bb-subtitle">Read this together before you start. Once your timer starts, it does not stop.</p>

        <div className="bb-stats">
          <div className="bb-stat"><div className="bb-stat__val">{CHECKPOINTS}</div><div className="bb-stat__lbl">Checkpoints</div></div>
          <div className="bb-stat"><div className="bb-stat__val">{TOTAL_SLOTS}</div><div className="bb-stat__lbl">Games</div></div>
          <div className="bb-stat"><div className="bb-stat__val">{minutes}:00</div><div className="bb-stat__lbl">Minutes</div></div>
          <div className="bb-stat"><div className="bb-stat__val">{MAX_POINTS}</div><div className="bb-stat__lbl">Max points</div></div>
        </div>

        <div className="bb-instructions">
          <div className="bb-rule"><span>🎯</span><span><strong>{CHECKPOINTS} checkpoints, played in order.</strong> Each has {GAMES_PER_CHECKPOINT - 1} mini games and ends with a <strong>Black Box game</strong>: a logic puzzle from electronics.</span></div>
          <div className="bb-rule"><span>🧠</span><span>Mini game = <strong>{POINTS.mini} pts</strong>, Black Box game = <strong>{POINTS.blackbox} pts</strong>. Stuck inside a Black Box? Buy up to 3 hints for <strong>{HINT_COSTS.join(", ")} pts</strong>. They come straight off your score.</span></div>
          <div className="bb-rule"><span>✅</span><span>After every game, <strong>raise your hand</strong>: a volunteer hands you a puzzle piece. Then click <strong>&ldquo;Got the piece — Continue&rdquo;</strong>.</span></div>
          <div className="bb-rule"><span>🚨</span><span><strong>Stay in fullscreen and on this tab.</strong> Leaving fullscreen or switching tabs/windows earns a warning. The {MAX_VIOLATIONS === 2 ? "second" : `${MAX_VIOLATIONS}th`} time, your team is <strong>eliminated</strong>.</span></div>
          <div className="bb-rule"><span>⏱</span><span><strong>{minutes} minutes</strong> on your own timer. Ties go to the team that reached the score first. {WRONG_TRIES_BEFORE_LOCK} wrong answers in a row lock that question for <strong>{COOLDOWN_MS / 1000} seconds</strong>, so don&apos;t guess blindly.</span></div>
        </div>

        <div className="bb-badge">⏱ The timer starts the moment you press Start.</div>

        <div className="fw-brief__start">
          <button className="bb-btn bb-btn--gradient" onClick={start} disabled={busy}>
            {busy ? "Starting…" : fsSupported ? "Enter fullscreen & Start ▶" : "Start ▶"}
          </button>
          {!fsSupported && <div className="fw-muted" style={{ fontSize: 13 }}>This browser can&apos;t go fullscreen. Please use Chrome or Edge on a laptop.</div>}
          {error && <div className="bb-feedback is-error">{error}</div>}
        </div>
      </main>
    </>
  );
}
