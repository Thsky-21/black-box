"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api, formatClock, HttpError } from "@/lib/client/api";
import { useNow } from "@/components/play/hooks";

type Row = {
  id: string;
  rank: number | null;
  name: string;
  members: string;
  pin: string;
  status: "registered" | "writing" | "submitted" | "timeout" | "eliminated";
  answered: number;
  score: number | null;
  timeMs: number | null;
  startedAt: number | null;
  deadline: number | null;
  away: number;
};
type Overview = { teams: Row[]; total: number; maxScore: number; serverNow: number };

const ERR: Record<string, string> = {
  "wrong-password": "Wrong password.",
  "too-many-attempts": "Too many attempts. Wait 10 minutes.",
  "admin-not-configured": "ADMIN_KEY is not set on the server.",
};
const errText = (e: unknown) => (e instanceof HttpError ? ERR[e.code] ?? `Error: ${e.code}` : "Network error. Try again.");

const STATUS: Record<Row["status"], string> = {
  registered: "Not started",
  writing: "Writing",
  submitted: "Submitted",
  timeout: "Time up",
  eliminated: "Eliminated",
};

export default function QuizAdmin() {
  const [data, setData] = useState<Overview | null>(null);
  const [mode, setMode] = useState<"loading" | "login" | "desk">("loading");
  const [lost, setLost] = useState(false);
  const [offset, setOffset] = useState(0);
  const [q, setQ] = useState("");

  const load = useCallback(async () => {
    try {
      const d = await api<Overview>("/api/quiz/admin/overview");
      setOffset(d.serverNow - Date.now());
      setData(d);
      setMode("desk");
      setLost(false);
    } catch (e) {
      if (e instanceof HttpError && e.status === 401) setMode("login");
      else setLost(true);
    }
  }, []);

  useEffect(() => {
    let alive = true;
    api<Overview>("/api/quiz/admin/overview")
      .then((d) => {
        if (!alive) return;
        setOffset(d.serverNow - Date.now());
        setData(d);
        setMode("desk");
      })
      .catch((e) => alive && (e instanceof HttpError && e.status === 401 ? setMode("login") : setLost(true)));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (mode !== "desk") return;
    const id = setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, 5000);
    return () => clearInterval(id);
  }, [mode, load]);

  const now = useNow(1000);
  const rows = useMemo(() => {
    const t = data?.teams ?? [];
    const needle = q.trim().toLowerCase();
    return needle ? t.filter((r) => r.name.toLowerCase().includes(needle) || r.members.toLowerCase().includes(needle)) : t;
  }, [data, q]);

  if (mode === "loading") return <div className="qz-center qz-muted">Loading…</div>;
  if (mode === "login") return <Login onDone={() => void load()} />;
  if (!data) return null;

  const count = (s: Row["status"][]) => data.teams.filter((t) => s.includes(t.status)).length;
  const serverNow = now ? now + offset : data.serverNow;

  return (
    <main className="qz-desk">
      <header className="qz-desk-head">
        <div>
          <div className="qz-eyebrow">Results desk {lost && <span className="qz-lost">· connection lost, retrying</span>}</div>
          <h1 className="qz-display qz-display--sm">The Qualifier</h1>
        </div>
        <div className="qz-desk-actions">
          <a className="qz-btn qz-btn--ghost" href="/api/quiz/admin/export">Export CSV</a>
        </div>
      </header>

      <div className="qz-stats">
        <Stat label="Teams" value={data.teams.length} />
        <Stat label="Not started" value={count(["registered"])} />
        <Stat label="Writing" value={count(["writing"])} />
        <Stat label="Finished" value={count(["submitted", "timeout"])} />
      </div>

      <div className="qz-toolbar">
        <input className="qz-search" placeholder="Search team or member…" value={q} onChange={(e) => setQ(e.target.value)} />
        <span className="qz-muted qz-small">Ranked by score, then time taken. Refreshes every 5 s.</span>
      </div>

      <div className="qz-table-wrap">
        <table className="qz-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Team</th>
              <th>Status</th>
              <th className="r">Score</th>
              <th className="r">Answered</th>
              <th className="r">Time</th>
              <th className="r" title="Fullscreen exits / tab switches (the 4th eliminates)">Warn</th>
              <th className="r" title="For signing in on another laptop">PIN</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((t) => {
              const left = t.status === "writing" && t.deadline ? t.deadline - serverNow : null;
              return (
                <tr key={t.id} className={t.rank != null && t.rank <= 3 ? "top" : ""}>
                  <td className="qz-mono">{t.rank ?? "–"}</td>
                  <td>
                    <div className="qz-team">{t.name}</div>
                    {t.members && <div className="qz-muted qz-small">{t.members}</div>}
                  </td>
                  <td><span className={`qz-pill ${t.status}`}>{STATUS[t.status]}</span></td>
                  <td className="r qz-mono qz-score">{t.score == null ? "–" : `${t.score}`}<span className="qz-muted">/{data.maxScore}</span></td>
                  <td className="r qz-mono">{t.answered}/{data.total}</td>
                  <td className="r qz-mono">
                    {t.timeMs != null ? formatClock(t.timeMs) : left != null ? <span className={left < 120_000 ? "qz-warn" : "qz-muted"}>{formatClock(left)} left</span> : "–"}
                  </td>
                  <td className={`r qz-mono${t.away >= 3 ? " qz-warn" : ""}`}>{t.away || ""}</td>
                  <td className="r qz-mono qz-muted">{t.pin}</td>
                </tr>
              );
            })}
            {!rows.length && (
              <tr>
                <td colSpan={8} className="qz-empty">{data.teams.length ? "No team matches." : "No teams yet. Share the /quiz link."}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

    </main>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="qz-stat">
      <span className="qz-stat-v qz-mono">{value}</span>
      <span className="qz-eyebrow">{label}</span>
    </div>
  );
}

function Login({ onDone }: { onDone: () => void }) {
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      await api("/api/admin/login", { password: pw });
      onDone();
    } catch (e2) {
      setErr(errText(e2));
      setBusy(false);
    }
  };
  return (
    <main className="qz-narrow">
      <div className="qz-eyebrow">Results desk</div>
      <h1 className="qz-display qz-display--sm">The Qualifier</h1>
      <form className="qz-form" onSubmit={submit}>
        <label className="qz-field">
          <span>Admin password</span>
          <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus />
        </label>
        {err && <p className="qz-error" role="alert">{err}</p>}
        <button className="qz-btn qz-btn--wide" disabled={busy || !pw}>{busy ? "Checking…" : "Unlock"}</button>
      </form>
    </main>
  );
}
