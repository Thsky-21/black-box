"use client";
import { useState } from "react";
import { CHECKPOINTS, EVENT, TEAM_NAME_MAX, TIMER_MS, TOTAL_SLOTS } from "@/lib/config";
import { api, HttpError, type PlayerState } from "@/lib/client/api";

const ERRORS: Record<string, string> = {
  "name-taken": "That team name is already taken. Pick another one. (Moved laptops? Use a rejoin code below.)",
  "registration-closed": "Registration is closed. Raise your hand for a volunteer.",
  "bad-name-length": "Team names must be 2 to 24 characters.",
  "bad-name-chars": "Use letters, numbers, spaces and . _ - & ' ! only.",
  "bad-name": "Enter a team name.",
  "bad-rejoin": "That name and code don't match, or the code has expired. Ask a volunteer for a new code.",
};

export function CircuitArt() {
  // Decorative circuit traces (purple) and an output node (teal), like the reference's line art.
  return (
    <svg className="fw-circuit" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <g fill="none" stroke="#7c5cfc" strokeWidth="1.5">
        <path d="M0 120 H220 L260 160 H420" />
        <path d="M0 260 H140 L180 220 H330 L370 260 H520" />
        <path d="M1200 140 H980 L940 180 H800" />
        <path d="M1200 300 H1050 L1010 340 H880 L840 300 H760" />
        <path d="M0 620 H180 L220 580 H400" />
        <path d="M1200 640 H1000 L960 680 H820" />
        <path d="M300 800 V700 L340 660 V560" />
        <path d="M900 0 V90 L860 130 V220" />
        <rect x="420" y="140" width="56" height="40" rx="6" />
        <rect x="744" y="280" width="56" height="40" rx="6" />
      </g>
      <g fill="#7c5cfc">
        <circle cx="420" cy="160" r="4" /><circle cx="520" cy="260" r="4" /><circle cx="800" cy="180" r="4" />
        <circle cx="400" cy="580" r="4" /><circle cx="340" cy="560" r="4" /><circle cx="860" cy="220" r="4" />
      </g>
      <g fill="none" stroke="#00d4aa" strokeWidth="1.5">
        <path d="M820 680 H760" /><circle cx="752" cy="680" r="8" />
      </g>
    </svg>
  );
}

export function Lobby({ onJoined }: { onJoined: (s: PlayerState) => void }) {
  const [mode, setMode] = useState<"new" | "rejoin">("new");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const s =
        mode === "new"
          ? await api<PlayerState>("/api/team", { name })
          : await api<PlayerState>("/api/team/rejoin", { name, code });
      onJoined(s);
    } catch (err) {
      setError(err instanceof HttpError ? ERRORS[err.code] ?? "Something went wrong. Try again." : "Can't reach the server. Check the Wi-Fi and try again.");
      setBusy(false);
    }
  }

  return (
    <div className="fw-lobby">
      <CircuitArt />
      <div className="fw-hero">
        <div className="fw-hero__fest">{EVENT.festival}</div>
        <div className="fw-hero__title">Black<span>Box</span></div>
        <div className="fw-hero__tagline">{EVENT.tagline}</div>
        <p className="fw-hero__motto">&ldquo;{EVENT.motto}&rdquo;</p>
        <div className="fw-hero__org">{EVENT.organiser}</div>
      </div>

      <form className="fw-lobby-card" onSubmit={submit}>
        {mode === "new" ? (
          <>
            <h2>Register your team</h2>
            <p className="fw-muted">One laptop per team. Pick a name for the leaderboard; you can&apos;t change it later.</p>
            <label className="fw-field">
              <span>Team name</span>
              <input className="bb-input" value={name} onChange={(e) => setName(e.target.value)} maxLength={TEAM_NAME_MAX} placeholder="e.g. Logic Lords" autoComplete="off" spellCheck={false} autoFocus />
            </label>
          </>
        ) : (
          <>
            <h2>Rejoin on this laptop</h2>
            <p className="fw-muted">Your team keeps its score and progress. A volunteer gives you a 6-digit code from the control desk.</p>
            <label className="fw-field">
              <span>Team name</span>
              <input className="bb-input" value={name} onChange={(e) => setName(e.target.value)} maxLength={TEAM_NAME_MAX} autoComplete="off" spellCheck={false} autoFocus />
            </label>
            <label className="fw-field">
              <span>Rejoin code</span>
              <input className="bb-input bb-mono" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} inputMode="numeric" maxLength={6} placeholder="••••••" autoComplete="off" />
            </label>
          </>
        )}
        {error && <div className="bb-feedback is-error" style={{ marginTop: 0, marginBottom: 14 }}>{error}</div>}
        <button className="bb-btn bb-btn--gradient fw-btn-block" disabled={busy || name.trim().length < 2 || (mode === "rejoin" && code.length !== 6)}>
          {busy ? "Connecting…" : mode === "new" ? "Enter the Black Box →" : "Rejoin →"}
        </button>
        <div className="fw-lobby-foot">
          <button type="button" className="fw-link" onClick={() => { setMode(mode === "new" ? "rejoin" : "new"); setError(""); }}>
            {mode === "new" ? "Moved to a different laptop? Rejoin with a code" : "← Register a new team instead"}
          </button>
        </div>
      </form>

      <div className="fw-chips">
        <span className="fw-chip">{CHECKPOINTS} checkpoints</span>
        <span className="fw-chip">{TOTAL_SLOTS} games</span>
        <span className="fw-chip">{TIMER_MS / 60_000} minutes</span>
        <span className="fw-chip is-teal">Teams of 2–4</span>
        <span className="fw-chip is-teal">No electronics experience needed</span>
      </div>
    </div>
  );
}
