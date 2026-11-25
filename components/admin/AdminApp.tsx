"use client";
import "@/app/play.css";
import "@/app/admin/admin.css";
import { useCallback, useEffect, useMemo, useState } from "react";
import { EVENT } from "@/lib/config";
import { api, formatClock, HttpError, type Phase } from "@/lib/client/api";
import { useNow } from "@/components/play/hooks";
import { CircuitArt } from "@/components/play/Lobby";
import { GameTester } from "./GameTester";

type TeamRow = {
  rank: number;
  id: string;
  name: string;
  score: number;
  phase: Phase;
  completed: number;
  checkpoint: number;
  game: number;
  hintsUsed: number;
  violations: number;
  startedAt: number | null;
  deadline: number | null;
  extraMs: number;
  finishedAt: number | null;
  lastScoreAt: number | null;
  rejoinCode: string | null;
};

type Overview = {
  serverNow: number;
  registrationOpen: boolean;
  timerMs: number;
  totalSlots: number;
  log: { t: number; msg: string }[];
  teams: TeamRow[];
};

const POLL_MS = 5000;

type View = "control" | "projector" | "test";
const viewOf = (hash: string): View => (hash === "#projector" ? "projector" : hash === "#test" ? "test" : "control");

const PHASE_LABEL: Record<Phase, string> = {
  ready: "Not started",
  playing: "Playing",
  volunteer: "Needs piece",
  finished: "Finished",
  timeup: "Time up",
  eliminated: "Eliminated",
};

const ERR: Record<string, string> = {
  "wrong-password": "Wrong password.",
  "too-many-attempts": "Too many wrong tries. Wait 10 minutes.",
  "admin-not-configured": "ADMIN_KEY is not set on the server (Vercel → Settings → Environment Variables).",
  "awaiting-volunteer": "The team is on the volunteer screen. They must click Continue first.",
  finished: "The team has already finished.",
  "bad-minutes": "Enter minutes between -60 and 60.",
  "bad-delta": "Enter a whole number of points.",
  "no-team": "That team no longer exists.",
};

const errText = (e: unknown) => (e instanceof HttpError ? ERR[e.code] ?? `Error: ${e.code}` : "Network error. Try again.");
const clock = (t: number) => new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });

function timeLeft(t: TeamRow, now: number) {
  if (t.phase === "ready" || t.deadline == null) return { text: "—", cls: "" };
  if (t.phase === "finished") return { text: `done ${t.finishedAt && t.startedAt ? formatClock(t.finishedAt - t.startedAt) : ""}`, cls: "" };
  const left = t.deadline - now;
  if (left <= 0) return { text: "00:00", cls: "ad-time-danger" };
  return { text: formatClock(left), cls: left < 2 * 60_000 ? "ad-time-danger" : left < 10 * 60_000 ? "ad-time-warn" : "" };
}

/** Button that needs a second tap within 3 s, for anything hard to undo. */
function ConfirmButton({ children, confirm = "Tap again to confirm", onConfirm, className = "", disabled }: { children: React.ReactNode; confirm?: string; onConfirm: () => void; className?: string; disabled?: boolean }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const id = setTimeout(() => setArmed(false), 3000);
    return () => clearTimeout(id);
  }, [armed]);
  return (
    <button className={`ad-btn ${armed ? "is-armed" : className}`} disabled={disabled} onClick={() => (armed ? (setArmed(false), onConfirm()) : setArmed(true))}>
      {armed ? confirm : children}
    </button>
  );
}

function Login({ onDone }: { onDone: () => void }) {
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/api/admin/login", { password: pw });
      onDone();
    } catch (err) {
      setError(errText(err));
      setBusy(false);
    }
  }
  return (
    <div className="ad-login">
      <CircuitArt />
      <form onSubmit={submit} style={{ position: "relative" }}>
        <div className="fw-logo">Black<span>Box</span></div>
        <div className="bb-label" style={{ marginTop: 6 }}>Control desk</div>
        <input className="bb-input" type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Admin password" autoFocus />
        {error && <div className="bb-feedback is-error" style={{ marginTop: 0, marginBottom: 12 }}>{error}</div>}
        <button className="bb-btn bb-btn--gradient fw-btn-block" disabled={busy || !pw}>{busy ? "Checking…" : "Unlock"}</button>
      </form>
    </div>
  );
}

function TeamModal({ team, now, onClose, act }: { team: TeamRow; now: number; onClose: () => void; act: (action: string, extra?: Record<string, unknown>) => Promise<Record<string, unknown> | null> }) {
  const [delta, setDelta] = useState("");
  const [code, setCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const left = timeLeft(team, now);

  async function run(action: string, extra?: Record<string, unknown>) {
    setBusy(true);
    const r = await act(action, { teamId: team.id, ...extra });
    setBusy(false);
    return r;
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const shownCode = code ?? team.rejoinCode;

  return (
    <div className="ad-modal-bg" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="ad-modal" role="dialog" aria-modal="true">
        <button className="ad-modal__x" onClick={onClose} aria-label="Close">×</button>
        <h2>{team.name}</h2>
        <span className={`ad-pill ${team.phase}`}>{PHASE_LABEL[team.phase]}</span>
        <div className="ad-kv">
          <div><b>#{team.rank}</b><span>Rank</span></div>
          <div><b>{team.score}</b><span>Points</span></div>
          <div><b className={left.cls}>{left.text}</b><span>Time left</span></div>
          <div><b>{team.completed}/15</b><span>Games done</span></div>
          <div><b>CP{team.checkpoint} · G{team.game}</b><span>Current</span></div>
          <div><b>{team.violations} · {team.hintsUsed}</b><span>Viol. · Hints</span></div>
        </div>

        {team.phase === "eliminated" && (
          <div className="ad-group">
            <button className="ad-btn is-green is-big" disabled={busy} onClick={() => run("reinstate")}>✅ Reinstate team (resets violations)</button>
          </div>
        )}

        <div className="ad-group">
          <div className="ad-group__lbl">Time {team.extraMs ? `(extra so far: ${Math.round(team.extraMs / 60_000)} min)` : ""}</div>
          <div className="ad-row">
            {[2, 5, 10].map((m) => (
              <button key={m} className="ad-btn is-amber" disabled={busy || team.startedAt == null} onClick={() => run("addTime", { minutes: m })}>+{m} min</button>
            ))}
            <ConfirmButton disabled={busy || team.startedAt == null} onConfirm={() => run("addTime", { minutes: -5 })}>−5 min</ConfirmButton>
          </div>
        </div>

        <div className="ad-group">
          <div className="ad-group__lbl">Score correction</div>
          <div className="ad-row">
            <input className="bb-input bb-mono" value={delta} onChange={(e) => setDelta(e.target.value.replace(/[^\d-]/g, ""))} placeholder="+/− pts" inputMode="numeric" />
            <ConfirmButton disabled={busy || !/^-?\d+$/.test(delta) || Number(delta) === 0} onConfirm={async () => { if (await run("adjustScore", { delta: Number(delta) })) setDelta(""); }}>
              Apply {/^-?\d+$/.test(delta) && Number(delta) !== 0 ? `${Number(delta) > 0 ? "+" : ""}${Number(delta)}` : ""}
            </ConfirmButton>
          </div>
        </div>

        <div className="ad-group">
          <div className="ad-group__lbl">Help the team</div>
          <div className="ad-row">
            <ConfirmButton className="is-amber" disabled={busy || team.phase === "finished" || team.phase === "volunteer"} onConfirm={() => run("skipGame")}>⏭ Skip current game (0 pts)</ConfirmButton>
            <button className="ad-btn" disabled={busy} onClick={async () => { const r = await run("rejoinCode"); if (r?.code) setCode(String(r.code)); }}>🔑 Rejoin code (new laptop)</button>
          </div>
          {shownCode && (
            <div className="ad-code">
              <b>{shownCode}</b>
              <small>On the new laptop: open the site → &ldquo;Rejoin with a code&rdquo; → team name + this code. Valid 10 minutes, one use.</small>
            </div>
          )}
        </div>

        <div className="ad-group" style={{ marginBottom: 0 }}>
          <div className="ad-group__lbl">Danger zone</div>
          <div className="ad-row">
            <ConfirmButton className="is-red" disabled={busy} onConfirm={() => run("resetTeam")}>↺ Reset to start</ConfirmButton>
            <ConfirmButton className="is-red" disabled={busy} onConfirm={async () => { if (await run("deleteTeam")) onClose(); }}>🗑 Delete team</ConfirmButton>
          </div>
        </div>
      </div>
    </div>
  );
}

function Projector({ data, now, onExit }: { data: Overview; now: number; onExit: () => void }) {
  const teams = data.teams;
  const perCol = teams.length <= 12 ? Math.max(teams.length, 1) : Math.ceil(teams.length / 2);
  const playing = teams.filter((t) => t.phase === "playing" || t.phase === "volunteer").length;
  return (
    <div className="pj">
      <CircuitArt />
      <div className="pj-exit">
        <button className="ad-btn" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})}>⛶ Fullscreen</button>
        <button className="ad-btn" onClick={onExit}>← Control desk</button>
      </div>
      <div className="pj-head">
        <div>
          <div className="fw-logo">Black<span>Box</span></div>
          <div className="pj-sub">{EVENT.festival} · Live leaderboard</div>
        </div>
        <div className="pj-clock">
          {new Date(now).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          <small>{teams.length} teams · {playing} playing</small>
        </div>
      </div>
      {teams.length === 0 ? (
        <div className="pj-empty">Waiting for teams to register…</div>
      ) : (
        <div className={`pj-grid ${teams.length > 12 ? "is-dense" : ""}`} style={{ gridTemplateRows: `repeat(${perCol}, auto)`, gridTemplateColumns: teams.length > 12 ? "1fr 1fr" : "1fr" }}>
          {teams.map((t) => {
            const pct = Math.round((t.completed / data.totalSlots) * 100);
            const medal = t.rank === 1 ? "🥇" : t.rank === 2 ? "🥈" : t.rank === 3 ? "🥉" : t.rank;
            const icon = t.phase === "finished" ? "✅" : t.phase === "eliminated" ? "🚫" : t.phase === "timeup" ? "⏰" : "";
            return (
              <div key={t.id} className={`pj-row ${t.rank <= 3 && t.score > 0 ? `is-top${t.rank}` : ""} ${t.phase === "eliminated" ? "is-out" : ""}`}>
                <div className="pj-rank">{medal}</div>
                <div className="pj-name">{t.name}{icon && <small>{icon}</small>}</div>
                <div className="pj-prog">
                  <div className="pj-bar"><div style={{ width: `${pct}%` }} /></div>
                  <small>{t.phase === "finished" ? "ALL 15 SOLVED" : `CP${t.checkpoint} · ${t.completed}/${data.totalSlots}`}</small>
                </div>
                <div className="pj-score">{t.score}</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function AdminApp() {
  const [auth, setAuth] = useState<"checking" | "no" | "yes">("checking");
  const [data, setData] = useState<Overview | null>(null);
  const [offset, setOffset] = useState(0);
  const [lastOk, setLastOk] = useState(0);
  const [view, setView] = useState<View>("control");
  const [openId, setOpenId] = useState<string | null>(null);
  const [filter, setFilter] = useState("");
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null);
  const now = useNow(1000);

  const load = useCallback(async () => {
    try {
      const d = await api<Overview>("/api/admin/overview");
      setData(d);
      setOffset(d.serverNow - Date.now());
      setLastOk(Date.now());
      setAuth("yes");
    } catch (e) {
      if (e instanceof HttpError && e.status === 401) setAuth("no");
      else if (e instanceof HttpError && e.code === "admin-not-configured") { setAuth("no"); setMsg({ text: errText(e), bad: true }); }
    }
  }, []);

  useEffect(() => {
    const first = setTimeout(() => void load(), 0);
    // No polling while testing a game (saves Redis commands; the overview isn't on screen).
    const id = setInterval(() => { if (location.hash !== "#test") void load(); }, POLL_MS);
    return () => { clearTimeout(first); clearInterval(id); };
  }, [load]);

  useEffect(() => {
    const apply = () => setView(viewOf(location.hash));
    const sync = () => {
      apply();
      if (location.hash !== "#test") void load();
    };
    apply();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [load]);

  useEffect(() => {
    if (!msg) return;
    const id = setTimeout(() => setMsg(null), 5000);
    return () => clearTimeout(id);
  }, [msg]);

  const act = useCallback(async (action: string, extra: Record<string, unknown> = {}) => {
    try {
      const r = await api<Record<string, unknown>>("/api/admin/action", { action, ...extra });
      setMsg({ text: "Done ✓" });
      void load();
      return r;
    } catch (e) {
      setMsg({ text: errText(e), bad: true });
      return null;
    }
  }, [load]);

  const serverNow = now + offset;
  const teams = useMemo(() => data?.teams ?? [], [data]);
  const shown = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return q ? teams.filter((t) => t.name.toLowerCase().includes(q)) : teams;
  }, [teams, filter]);
  const count = (p: Phase) => teams.filter((t) => t.phase === p).length;
  const eliminated = teams.filter((t) => t.phase === "eliminated");
  const queue = teams.filter((t) => t.phase === "volunteer");
  const openTeam = teams.find((t) => t.id === openId) ?? null;
  const stale = lastOk > 0 && now - lastOk > 15_000;

  if (auth === "checking") return <div className="fw-center"><div className="fw-spinner" /></div>;
  if (auth === "no") return <>{msg && <div className="fw-toast is-error">{msg.text}</div>}<Login onDone={() => void load()} /></>;
  if (!data) return null;

  const setHash = (h: string) => {
    history.replaceState(null, "", h || location.pathname);
    setView(viewOf(h));
    if (viewOf(h) !== "test") void load(); // polling pauses while testing: refresh at once so the desk isn't shown as "CONNECTION LOST"
  };

  if (view === "projector") return <Projector data={data} now={serverNow} onExit={() => setHash("")} />;
  if (view === "test") return <GameTester onExit={() => setHash("")} />;

  return (
    <div className="ad">
      <div className="ad-top">
        <span className="fw-logo">Black<span>Box</span></span>
        <span className="ad-top__tag">Control desk</span>
        <span className={`ad-live ${stale ? "is-stale" : ""}`}><span className="ad-live__dot" />{stale ? "CONNECTION LOST" : `LIVE · ${clock(serverNow)}`}</span>
        <span className="ad-top__spacer" />
        <ConfirmButton className={data.registrationOpen ? "is-green" : "is-red"} confirm={data.registrationOpen ? "Tap to close registration" : "Tap to open registration"} onConfirm={() => act("setRegistration", { open: !data.registrationOpen })}>
          {data.registrationOpen ? "● Registration open" : "● Registration closed"}
        </ConfirmButton>
        <button className="ad-btn" onClick={() => setHash("#projector")}>📺 Projector view</button>
        <button className="ad-btn" onClick={() => setHash("#test")}>🎮 Test a game</button>
        <a className="ad-btn" href="/api/admin/export">⬇ Export CSV</a>
        <button className="ad-btn" onClick={async () => { await api("/api/admin/logout", {}).catch(() => {}); setAuth("no"); }}>Log out</button>
      </div>

      <div className="ad-main">
        <div>
          <div className="ad-stats">
            {([["Teams", teams.length], ["Not started", count("ready")], ["Playing", count("playing")], ["Need piece", count("volunteer")], ["Finished", count("finished")], ["Time up", count("timeup")], ["Eliminated", count("eliminated")]] as const).map(([l, v]) => (
              <div className="ad-stat" key={l}><div className="ad-stat__val">{v}</div><div className="ad-stat__lbl">{l}</div></div>
            ))}
          </div>

          {eliminated.length > 0 && (
            <div className="ad-alert is-red">
              <div className="ad-alert__title">🚫 Eliminated ({eliminated.length}). Check with the team before reinstating.</div>
              <div className="ad-alert__items">
                {eliminated.map((t) => (
                  <span className="ad-qitem" key={t.id}>{t.name} <small>{t.violations} viol.</small>
                    <button className="ad-btn is-green" onClick={() => act("reinstate", { teamId: t.id })}>Reinstate</button>
                  </span>
                ))}
              </div>
            </div>
          )}

          {queue.length > 0 && (
            <div className="ad-alert is-teal">
              <div className="ad-alert__title">🙋 Waiting for a puzzle piece ({queue.length})</div>
              <div className="ad-alert__items">
                {queue.map((t) => (
                  <span className="ad-qitem" key={t.id} style={{ paddingRight: 12 }}>{t.name} <small>piece {t.completed}{t.game === 1 && t.completed % 5 === 0 ? ` · CP${t.checkpoint - 1} done` : ""}</small></span>
                ))}
              </div>
            </div>
          )}

          <div className="ad-toolbar">
            <input className="bb-input" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Search team…" />
          </div>

          <div className="ad-table-wrap">
            <table className="ad-table">
              <thead>
                <tr><th>#</th><th>Team</th><th className="is-num">Pts</th><th>Status</th><th>Progress</th><th className="is-num">Time left</th><th className="is-num">Hints</th><th className="is-num">Viol.</th><th /></tr>
              </thead>
              <tbody>
                {shown.map((t) => {
                  const left = timeLeft(t, serverNow);
                  return (
                    <tr key={t.id} onClick={() => setOpenId(t.id)}>
                      <td className="ad-rank">{t.rank}</td>
                      <td className="ad-name">{t.name}</td>
                      <td className="is-num">{t.score}</td>
                      <td><span className={`ad-pill ${t.phase}`}>{PHASE_LABEL[t.phase]}</span></td>
                      <td>
                        <div className="ad-prog">
                          <div className="ad-prog__bar"><div className="ad-prog__fill" style={{ width: `${(t.completed / data.totalSlots) * 100}%` }} /></div>
                          <small>{t.phase === "finished" ? "15/15" : `CP${t.checkpoint}·G${t.game}`}</small>
                        </div>
                      </td>
                      <td className={`is-num ${left.cls}`}>{left.text}</td>
                      <td className="is-num">{t.hintsUsed}</td>
                      <td className={`is-num ${t.violations ? `ad-viol-${Math.min(t.violations, 2)}` : ""}`}>{t.violations}</td>
                      <td><button className="ad-btn" onClick={(e) => { e.stopPropagation(); setOpenId(t.id); }}>Manage</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {shown.length === 0 && <div className="ad-empty">{teams.length ? "No team matches that search." : "No teams registered yet."}</div>}
          </div>
        </div>

        <div className="ad-side">
          <div className="ad-panel">
            <h3>Activity</h3>
            <div className="ad-log">
              {data.log.length === 0 && <div className="fw-muted">Nothing yet.</div>}
              {data.log.map((l, i) => (
                <div key={`${l.t}-${i}`} className={/solved checkpoint \d game 5|reinstated/.test(l.msg) ? "is-good" : /ELIMINATED|deleted|reset "/.test(l.msg) ? "is-bad" : ""}>
                  <time>{clock(l.t)}</time>{l.msg}
                </div>
              ))}
            </div>
          </div>
          <div className="ad-panel">
            <h3>Quick guide</h3>
            <ul className="ad-help">
              <li><strong>Click a team</strong> to manage it: extra time, score fix, skip a broken game, rejoin code, reset.</li>
              <li><strong>Laptop died?</strong> Manage → Rejoin code. The team opens the site on the new laptop → &ldquo;Rejoin with a code&rdquo;.</li>
              <li><strong>Red buttons</strong> need a second tap within 3 seconds.</li>
              <li><strong>Projector:</strong> open this page on the projector laptop → Projector view → ⛶ Fullscreen.</li>
              <li>If this page says <strong>CONNECTION LOST</strong>, use the Upstash dashboard and the paper log.</li>
            </ul>
          </div>
        </div>
      </div>

      {openTeam && <TeamModal team={openTeam} now={serverNow} onClose={() => setOpenId(null)} act={act} />}
      {msg && <div className={`fw-toast ${msg.bad ? "is-error" : ""}`}>{msg.text}</div>}
    </div>
  );
}
