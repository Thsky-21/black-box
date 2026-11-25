"use client";
import { useState } from "react";
import { CHECKPOINTS, GAMES_PER_CHECKPOINT } from "@/lib/config";
import { SLOTS } from "@/lib/registry";
import { api, formatClock, type PlayerState } from "@/lib/client/api";
import { enterFullscreen } from "./hooks";
import { CircuitArt } from "./Lobby";

function Stats({ items }: { items: [string, string | number][] }) {
  return (
    <div className="bb-stats">
      {items.map(([lbl, val]) => (
        <div className="bb-stat" key={lbl}><div className="bb-stat__val">{val}</div><div className="bb-stat__lbl">{lbl}</div></div>
      ))}
    </div>
  );
}

/** "Raise your hand" after each solved game. The next game stays locked server-side until Continue. */
export function VolunteerOverlay({ st, onContinued, onResync }: { st: PlayerState; onContinued: (s: PlayerState) => void; onResync: () => void }) {
  const [busy, setBusy] = useState(false);
  const done = SLOTS[st.acked];
  const cpEnd = done.game === GAMES_PER_CHECKPOINT;
  const last = st.acked === st.totalSlots - 1;

  async function next() {
    if (busy) return;
    setBusy(true);
    try {
      onContinued(await api<PlayerState>("/api/continue", { slot: st.acked }));
    } catch {
      onResync();
      setBusy(false);
    }
  }

  return (
    <div className="fw-overlay" role="dialog" aria-modal="true">
      <div className="fw-overlay__inner">
        <div className="fw-overlay__emoji is-bounce">🙋</div>
        <h2 className="fw-overlay__title is-green">Solved!</h2>
        {cpEnd && (
          <div className="fw-cp-banner">
            🏁 Checkpoint {done.checkpoint} of {CHECKPOINTS} complete!
            <small>{last ? "That was the final Black Box game." : `Checkpoint ${done.checkpoint + 1} starts next.`}</small>
          </div>
        )}
        <p className="fw-overlay__text">
          <strong>Raise your hand.</strong> A volunteer will bring your puzzle piece. Click continue once you have it.
        </p>
        <div className="fw-piece">PIECE {st.acked + 1} / {st.totalSlots} · {st.score} PTS</div>
        <div>
          <button className="bb-btn bb-btn--green" onClick={next} disabled={busy}>
            {busy ? "…" : "Got the piece — Continue"}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Shown while playing when fullscreen was lost (warning or after a refresh). */
export function FullscreenGate({ warning, max, needFs, onDismiss }: { warning: number; max: number; needFs: boolean; onDismiss: () => void }) {
  async function resume() {
    if (needFs) await enterFullscreen();
    onDismiss();
  }
  return (
    <div className="fw-overlay" role="alertdialog" aria-modal="true">
      <div className="fw-overlay__inner">
        {warning > 0 ? (
          <>
            <div className="fw-overlay__emoji is-pulse">⚠️</div>
            <h2 className="fw-overlay__title is-amber">Warning!</h2>
            <div className="fw-warn-count">VIOLATION {warning} OF {max}</div>
            <p className="fw-overlay__text">
              Leaving fullscreen or switching to another tab or window is not allowed.{" "}
              <strong>{max - warning === 1 ? "One more and your team is eliminated." : `${max - warning} more and your team is eliminated.`}</strong>
            </p>
          </>
        ) : (
          <>
            <div className="fw-overlay__emoji">🖥️</div>
            <h2 className="fw-overlay__title is-purple">Back to fullscreen</h2>
            <p className="fw-overlay__text">The Black Box runs in fullscreen. Your timer is still running.</p>
          </>
        )}
        <button className="bb-btn bb-btn--primary" onClick={resume}>
          {needFs ? "Return to fullscreen" : "I understand — continue"}
        </button>
      </div>
    </div>
  );
}

export function TimeUpOverlay({ st }: { st: PlayerState }) {
  return (
    <div className="fw-overlay" role="dialog" aria-modal="true">
      <div className="fw-overlay__inner">
        <div className="fw-overlay__emoji is-pulse">⏰</div>
        <h2 className="fw-overlay__title is-amber">Time&apos;s up!</h2>
        <p className="fw-overlay__text">Your timer has run out. Stay seated: the final standings will appear on the projector.</p>
        <Stats items={[["Score", st.score], ["Games solved", `${st.completed}/${st.totalSlots}`]]} />
      </div>
    </div>
  );
}

export function EliminatedOverlay({ st }: { st: PlayerState }) {
  return (
    <div className="fw-overlay" role="alertdialog" aria-modal="true">
      <div className="fw-overlay__inner">
        <div className="fw-overlay__emoji is-pulse">🚫</div>
        <h2 className="fw-overlay__title is-red">Eliminated</h2>
        <p className="fw-overlay__text">
          Your team left fullscreen or switched away from this tab <strong>{st.violations} times</strong>. If it was an accident,
          raise your hand: only an organiser can reinstate you. This screen updates by itself.
        </p>
        <Stats items={[["Score", st.score], ["Games solved", `${st.completed}/${st.totalSlots}`]]} />
      </div>
    </div>
  );
}

export function Finish({ st }: { st: PlayerState }) {
  const took = st.finishedAt && st.startedAt ? formatClock(st.finishedAt - st.startedAt) : "—";
  return (
    <div className="fw-finish">
      <CircuitArt />
      <div style={{ position: "relative", maxWidth: 640 }}>
        <div className="fw-finish__emoji">🎉</div>
        <div className="bb-label">Team {st.name}</div>
        <h1 className="fw-finish__title">Black Box cracked!</h1>
        <p className="bb-subtitle" style={{ marginBottom: 0 }}>
          You worked out what was inside all {st.totalSlots} games. Hand your puzzle pieces to a volunteer and watch the
          projector for the final standings.
        </p>
        <Stats items={[["Final score", st.score], ["Time taken", took], ["Games solved", `${st.completed}/${st.totalSlots}`]]} />
      </div>
    </div>
  );
}
