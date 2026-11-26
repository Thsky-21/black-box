"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, formatClock, HttpError } from "@/lib/client/api";
import { EVENT } from "@/lib/config";
import { QUIZ } from "@/lib/quiz-config";
import { enterFullscreen, useFullscreenSupported, useIsFullscreen, useNow } from "@/components/play/hooks";

type PaperQs = { id: string; text: string; options: { i: number; text: string }[] }[];

type QState = {
  name: string;
  members: string;
  pin: string;
  phase: "ready" | "playing" | "done";
  serverNow: number;
  total: number;
  durationMin: number;
  startedAt?: number;
  deadline?: number;
  questions?: PaperQs;
  answers?: Record<string, number>;
  answered?: number;
  submittedAt?: number;
  auto?: boolean;
  away?: number;
  maxViolations?: number;
  eliminated?: boolean;
};

const ERRORS: Record<string, string> = {
  "name-taken": "That team name is already registered. Pick another, or rejoin with your PIN.",
  "bad-name-length": "Team name must be 2 to 24 characters.",
  "bad-name-chars": "Use letters, numbers, spaces and . _ & ' ! - only.",
  "bad-name": "Enter a team name.",
  "bad-members": "Keep the member list under 120 characters.",
  "bad-rejoin": "Team name and PIN don't match.",
  "too-many-attempts": "Too many wrong PINs. Ask an organiser.",
  "time-up": "Time is up. Your saved answers have been submitted.",
};
const errText = (e: unknown) =>
  e instanceof HttpError ? ERRORS[e.code] ?? "Something went wrong. Try again." : "No connection. Check the Wi-Fi and try again.";

const LETTERS = ["A", "B", "C", "D"];

export default function QuizApp() {
  const [st, setSt] = useState<QState | null>(null);
  const [mode, setMode] = useState<"loading" | "lobby" | "quiz" | "offline">("loading");
  const [offset, setOffset] = useState(0);

  const apply = useCallback((s: QState) => {
    setOffset(s.serverNow - Date.now());
    setSt(s);
    setMode("quiz");
  }, []);

  const refresh = useCallback(async () => {
    try {
      apply(await api<QState>("/api/quiz/team"));
    } catch (e) {
      if (e instanceof HttpError && e.status === 401) setMode("lobby");
      else setMode((m) => (m === "loading" ? "offline" : m));
    }
  }, [apply]);

  useEffect(() => {
    let alive = true;
    api<QState>("/api/quiz/team")
      .then((s) => alive && apply(s))
      .catch((e) => alive && setMode(e instanceof HttpError && e.status === 401 ? "lobby" : "offline"));
    return () => {
      alive = false;
    };
  }, [apply]);

  // Re-sync now and then while writing (picks up extra time from the organisers).
  const phase = st?.phase;
  useEffect(() => {
    if (phase !== "playing") return;
    const id = setInterval(() => void refresh(), 30_000);
    return () => clearInterval(id);
  }, [phase, refresh]);

  if (mode === "loading") return <div className="qz-center qz-muted">Loading…</div>;
  if (mode === "offline")
    return (
      <div className="qz-center">
        <p className="qz-muted">Can&apos;t reach the server.</p>
        <button className="qz-btn" onClick={() => location.reload()}>Try again</button>
      </div>
    );
  if (mode === "lobby" || !st) return <Lobby onIn={apply} />;
  if (st.phase === "ready") return <Ready st={st} onStart={apply} />;
  if (st.phase === "playing") return <Paper key={st.startedAt} st={st} offset={offset} onDone={apply} onSync={refresh} />;
  return <Done st={st} />;
}

// ── lobby ─────────────────────────────────────────────────────────────────────
function Masthead() {
  return (
    <header className="qz-mast">
      <div className="qz-eyebrow">{EVENT.festival} · {EVENT.organiser}</div>
      <h1 className="qz-display">
        The <em>Qualifier</em>
      </h1>
      <p className="qz-lede">Twenty questions stand between your team and the Black Box. Answer what you can; the best scores go through.</p>
    </header>
  );
}

function Lobby({ onIn }: { onIn: (s: QState) => void }) {
  const [tab, setTab] = useState<"new" | "rejoin">("new");
  const [name, setName] = useState("");
  const [members, setMembers] = useState("");
  const [pin, setPin] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      onIn(
        tab === "new"
          ? await api<QState>("/api/quiz/team", { name, members })
          : await api<QState>("/api/quiz/rejoin", { name, pin }),
      );
    } catch (e2) {
      setErr(errText(e2));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="qz-narrow">
      <Masthead />
      <div className="qz-tabs" role="tablist">
        <button role="tab" aria-selected={tab === "new"} className={tab === "new" ? "on" : ""} onClick={() => { setTab("new"); setErr(""); }}>
          New team
        </button>
        <button role="tab" aria-selected={tab === "rejoin"} className={tab === "rejoin" ? "on" : ""} onClick={() => { setTab("rejoin"); setErr(""); }}>
          Already registered
        </button>
      </div>
      <form className="qz-form" onSubmit={submit}>
        <label className="qz-field">
          <span>Team name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={24} autoComplete="off" autoFocus required />
        </label>
        {tab === "new" ? (
          <label className="qz-field">
            <span>Members <i>(optional)</i></span>
            <input value={members} onChange={(e) => setMembers(e.target.value)} maxLength={120} placeholder="Asha, Rahul, Meera" autoComplete="off" />
          </label>
        ) : (
          <label className="qz-field">
            <span>Team PIN</span>
            <input value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} inputMode="numeric" maxLength={4} className="qz-mono" required />
          </label>
        )}
        {err && <p className="qz-error" role="alert">{err}</p>}
        <button className="qz-btn qz-btn--wide" disabled={busy}>
          {busy ? "One moment…" : tab === "new" ? "Register team" : "Continue"}
        </button>
      </form>
    </main>
  );
}

// ── before starting ───────────────────────────────────────────────────────────
function Ready({ st, onStart }: { st: QState; onStart: (s: QState) => void }) {
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const start = async () => {
    setBusy(true);
    setErr("");
    await enterFullscreen(); // needs this click's user gesture, so it comes first
    try {
      onStart(await api<QState>("/api/quiz/start", {}));
    } catch (e) {
      setErr(errText(e));
      setBusy(false);
    }
  };
  return (
    <main className="qz-narrow">
      <div className="qz-eyebrow">Registered</div>
      <h1 className="qz-display qz-display--sm">{st.name}</h1>
      {st.members && <p className="qz-muted qz-members">{st.members}</p>}

      <div className="qz-pin">
        <div>
          <div className="qz-eyebrow">Team PIN</div>
          <p className="qz-muted">Note it down. Switching laptops? Choose &ldquo;Already registered&rdquo; and enter your team name and this PIN.</p>
        </div>
        <span className="qz-pin-num">{st.pin}</span>
      </div>

      <ol className="qz-rules">
        <li><span><b>{st.total} questions</b>, four options each, one correct.</span></li>
        <li><span><b>{st.durationMin} minutes</b> from the moment you press Start. The clock keeps running if you close the tab.</span></li>
        <li><span><b>{QUIZ.pointsPerCorrect === 1 ? "1 point" : `${QUIZ.pointsPerCorrect} points`}</b> per correct answer. No negative marking, so answer everything.</span></li>
        <li><span>Answers save as you pick them. You can change any answer until you submit.</span></li>
        <li><span>When time runs out, whatever you&apos;ve picked is submitted automatically.</span></li>
        <li><span>Ties go to the team that finished faster.</span></li>
        <li><span><b>Stay in fullscreen and on this tab.</b> Leaving fullscreen or switching tabs/windows earns a warning. After {QUIZ.maxViolations - 1} warnings, the next time your team is <b>eliminated</b>.</span></li>
      </ol>

      {err && <p className="qz-error" role="alert">{err}</p>}
      <button className="qz-btn qz-btn--wide" onClick={start} disabled={busy}>
        {busy ? "Starting…" : "Enter fullscreen & start the clock"}
      </button>
    </main>
  );
}

// ── the paper ─────────────────────────────────────────────────────────────────
function Paper({ st, offset, onDone, onSync }: { st: QState; offset: number; onDone: (s: QState) => void; onSync: () => void }) {
  const questions = st.questions ?? [];
  const [picked, setPicked] = useState<Record<string, number>>(() => ({ ...(st.answers ?? {}) }));
  const [failed, setFailed] = useState<Record<string, boolean>>({});
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [away, setAway] = useState(st.away ?? 0);
  const [warnOpen, setWarnOpen] = useState(false);
  const submitting = useRef(false);
  const isFs = useIsFullscreen();
  const fsSupported = useFullscreenSupported();
  const maxV = st.maxViolations ?? QUIZ.maxViolations;

  const now = useNow(250);
  const left = now ? st.deadline! - (now + offset) : QUIZ.durationMin * 60_000;
  const answered = questions.filter((q) => picked[q.id] != null).length;

  const submit = useCallback(async () => {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setErr("");
    try {
      onDone(await api<QState>("/api/quiz/submit", {}));
    } catch (e) {
      if (e instanceof HttpError && e.status === 409) onSync();
      else setErr(errText(e));
      submitting.current = false;
      setBusy(false);
    }
  }, [onDone, onSync]);

  // Out of time: submit what is saved (the server also does this on its own).
  const timeUp = now > 0 && left <= 0;
  useEffect(() => {
    if (!timeUp || submitting.current) return;
    submitting.current = true;
    api<QState>("/api/quiz/submit", {})
      .then(onDone)
      .catch(() => {
        submitting.current = false;
        onSync();
      });
  }, [timeUp, onDone, onSync]);

  // Anti-cheat: leaving fullscreen or switching tab/window is a violation (the server
  // counts one per burst). Warnings until the last one, which eliminates the team.
  useEffect(() => {
    let alive = true;
    const report = async () => {
      try {
        const r = await api<{ away: number; eliminated: boolean; counted: boolean }>("/api/quiz/away", {});
        if (!alive) return;
        if (r.eliminated) return void onSync();
        if (r.counted) {
          setAway(r.away);
          setWarnOpen(true);
        }
      } catch {
        /* offline: nothing to count */
      }
    };
    const onFs = () => { if (!document.fullscreenElement) void report(); };
    const onVis = () => { if (document.visibilityState === "hidden") void report(); };
    const onBlur = () => void report();
    document.addEventListener("fullscreenchange", onFs);
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("blur", onBlur);
    return () => {
      alive = false;
      document.removeEventListener("fullscreenchange", onFs);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("blur", onBlur);
    };
  }, [onSync]);

  const choose = async (qid: string, o: number) => {
    const prev = picked[qid];
    setPicked((p) => ({ ...p, [qid]: o }));
    setFailed((f) => ({ ...f, [qid]: false }));
    setConfirming(false);
    try {
      await api("/api/quiz/answer", { q: qid, o });
    } catch (e) {
      if (e instanceof HttpError && (e.code === "time-up" || e.code === "submitted")) return void onSync();
      setFailed((f) => ({ ...f, [qid]: true }));
      setPicked((p) => {
        const n = { ...p };
        if (prev == null) delete n[qid];
        else n[qid] = prev;
        return n;
      });
    }
  };

  const jump = (id: string) => document.getElementById(`q-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  const clock = formatClock(left);
  const urgent = left <= 2 * 60_000;

  return (
    <>
      <header className="qz-bar">
        <div className="qz-bar-in">
          <div className="qz-bar-title">
            <span className="qz-serif">The Qualifier</span>
            <span className="qz-muted">{st.name}</span>
          </div>
          <div className="qz-bar-right">
            <span className="qz-muted qz-mono qz-count">{answered}/{questions.length}</span>
            <span className={`qz-clock qz-mono${urgent ? " urgent" : ""}`} aria-label="Time left">{clock}</span>
          </div>
        </div>
        <div className="qz-progress"><i style={{ width: `${(answered / Math.max(1, questions.length)) * 100}%` }} /></div>
      </header>

      <main className="qz-wide">
        <nav className="qz-index" aria-label="Questions">
          {questions.map((q, n) => (
            <button key={q.id} onClick={() => jump(q.id)} className={picked[q.id] != null ? "done" : ""}>
              {n + 1}
            </button>
          ))}
        </nav>

        {away > 0 && (
          <p className="qz-note qz-note--warn">Warnings: {away} of {maxV - 1}. One more after the last warning and your team is eliminated.</p>
        )}

        <ol className="qz-questions">
          {questions.map((q, n) => (
            <li key={q.id} id={`q-${q.id}`} className="qz-q">
              <div className="qz-q-num qz-mono">{String(n + 1).padStart(2, "0")}</div>
              <div className="qz-q-body">
                <p className="qz-q-text">{q.text}</p>
                <div className="qz-options" role="radiogroup" aria-label={`Question ${n + 1}`}>
                  {q.options.map((o, k) => {
                    const on = picked[q.id] === o.i;
                    return (
                      <button
                        key={o.i}
                        role="radio"
                        aria-checked={on}
                        className={`qz-opt${on ? " on" : ""}`}
                        onClick={() => void choose(q.id, o.i)}
                      >
                        <span className="qz-opt-key">{LETTERS[k]}</span>
                        <span>{o.text}</span>
                      </button>
                    );
                  })}
                </div>
                {failed[q.id] && <p className="qz-error">Couldn&apos;t save that choice. Tap it again.</p>}
              </div>
            </li>
          ))}
        </ol>

        <section className="qz-submit">
          <p className="qz-serif qz-submit-h">
            {answered === questions.length ? "All answered." : `${questions.length - answered} left unanswered.`}
          </p>
          <p className="qz-muted">
            {confirming
              ? "Submitting locks your answers for good. Sure?"
              : `You still have ${clock}. Submit when your team is happy with every answer.`}
          </p>
          {err && <p className="qz-error" role="alert">{err}</p>}
          <div className="qz-submit-row">
            {confirming && (
              <button className="qz-btn qz-btn--ghost" onClick={() => setConfirming(false)} disabled={busy}>
                Keep checking
              </button>
            )}
            <button className="qz-btn" onClick={() => (confirming ? void submit() : setConfirming(true))} disabled={busy}>
              {busy ? "Submitting…" : confirming ? "Yes, submit" : "Submit answers"}
            </button>
          </div>
        </section>
      </main>
      {((fsSupported && !isFs) || warnOpen) && (
        <div className="qz-overlay" role="alertdialog" aria-modal="true">
          <div className="qz-overlay-card">
            {warnOpen ? (
              <>
                <div className="qz-eyebrow qz-warn">Warning {away} of {maxV - 1}</div>
                <h2 className="qz-display qz-display--sm">Stay in fullscreen, on this tab.</h2>
                <p className="qz-muted">
                  You left fullscreen or switched to another tab or window.{" "}
                  {away >= maxV - 1
                    ? "That was your last warning: the next time, your team is eliminated."
                    : `${maxV - 1 - away} warning${maxV - 1 - away === 1 ? "" : "s"} left. After that, your team is eliminated.`}
                </p>
              </>
            ) : (
              <>
                <div className="qz-eyebrow">Paused</div>
                <h2 className="qz-display qz-display--sm">Back to fullscreen</h2>
                <p className="qz-muted">The paper stays hidden outside fullscreen. The clock keeps running.</p>
              </>
            )}
            <button
              className="qz-btn qz-btn--wide"
              onClick={async () => {
                if (fsSupported) await enterFullscreen();
                setWarnOpen(false);
              }}
            >
              {fsSupported && !isFs ? "Return to fullscreen" : "Continue"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

// ── after ─────────────────────────────────────────────────────────────────────
function Done({ st }: { st: QState }) {
  useEffect(() => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }, []);
  if (st.eliminated)
    return (
      <main className="qz-narrow qz-done">
        <div className="qz-eyebrow qz-warn">Eliminated</div>
        <h1 className="qz-display">
          Paper <em>closed</em>.
        </h1>
        <p className="qz-lede">
          {st.name}, your team left fullscreen or switched tabs too many times, so your paper was locked
          {st.answered != null ? ` (${st.answered} of ${st.total} answered)` : ""}. Please speak to an organiser.
        </p>
      </main>
    );
  return (
    <main className="qz-narrow qz-done">
      <div className="qz-eyebrow">{st.auto ? "Time's up" : "Submitted"}</div>
      <h1 className="qz-display">
        That&apos;s a <em>wrap</em>.
      </h1>
      <p className="qz-lede">
        {st.name}, your answers are locked in{st.answered != null ? ` (${st.answered} of ${st.total} answered)` : ""}.
        The organisers will announce which teams go through to the Black Box.
      </p>
      <p className="qz-muted qz-small">You can close this tab.</p>
    </main>
  );
}
