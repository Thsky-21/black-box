"use client";
import { useEffect } from "react";
import { CHECKPOINT_SIZES, SLOTS } from "@/lib/registry";
import { formatClock, type PlayerState } from "@/lib/client/api";
import { useNow } from "./hooks";

export function Logo() {
  return <span className="fw-logo">Black<span>Box</span></span>;
}

function Timer({ deadline, offset, frozenAt, onExpire }: { deadline: number; offset: number; frozenAt: number | null; onExpire: () => void }) {
  const now = useNow(250);
  const left = deadline - (frozenAt ?? now + offset);
  const expired = frozenAt == null && left <= 0;

  useEffect(() => {
    if (!expired) return;
    onExpire();
    const id = setInterval(onExpire, 3000); // keep asking until the server agrees
    return () => clearInterval(id);
  }, [expired, onExpire]);

  const cls = left <= 2 * 60_000 ? "is-danger" : left <= 10 * 60_000 ? "is-warn" : "";
  return <div className={`fw-timer ${cls}`} aria-label="Time left">⏱ {formatClock(left)}</div>;
}

export function Header({ st, offset, onExpire }: { st: PlayerState; offset: number; onExpire: () => void }) {
  const frozen = st.phase === "timeup" ? st.deadline : st.phase === "eliminated" ? st.serverNow : null;
  return (
    <header className="fw-header">
      <Logo />
      <div className="fw-header__right">
        <div className="fw-team">Team <strong>{st.name}</strong></div>
        <div className="fw-score" aria-label="Score">{st.score} pts</div>
        <div className="fw-pills" aria-label={`${st.completed} of ${st.totalSlots} games done`}>
          {CHECKPOINT_SIZES.map((_, c) => (
            <div className="fw-pill-group" key={c}>
              {SLOTS.filter((s) => s.checkpoint === c + 1).map((s) => {
                const i = s.slot;
                const state = i < st.completed ? "is-done" : i === st.completed && st.phase === "playing" ? "is-active" : "";
                return <div key={i} className={`fw-pill ${state} ${s.kind === "blackbox" ? "is-bb" : ""}`} />;
              })}
            </div>
          ))}
        </div>
        {st.deadline != null && <Timer deadline={st.deadline} offset={offset} frozenAt={frozen} onExpire={onExpire} />}
      </div>
    </header>
  );
}
