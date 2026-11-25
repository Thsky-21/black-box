"use client";
import "@/app/play.css";
import { useCallback, useEffect, useState } from "react";
import { api, HttpError, type PlayerState } from "@/lib/client/api";
import { Briefing } from "./Briefing";
import { GameHost } from "./GameHost";
import { Header } from "./Header";
import { useFullscreenSupported, useIsFullscreen } from "./hooks";
import { Lobby } from "./Lobby";
import { EliminatedOverlay, Finish, FullscreenGate, TimeUpOverlay, SolvedOverlay } from "./Overlays";

type Mode = "loading" | "lobby" | "game" | "offline";
type Toast = { text: string; kind?: "error"; id: number };

// How often to re-sync with the server per phase (picks up admin actions: reinstate, extra time…).
const POLL_MS: Partial<Record<PlayerState["phase"], number>> = {
  playing: 30_000,
  volunteer: 30_000,
  timeup: 5_000,
  eliminated: 5_000,
};

/**
 * Player state machine: lobby → briefing → (game ⇄ "Solved" box)×15 → finish,
 * or time-up / eliminated. The server is the source of truth; this only renders it.
 */
export default function PlayApp() {
  const [st, setSt] = useState<PlayerState | null>(null);
  const [mode, setMode] = useState<Mode>("loading");
  const [offset, setOffset] = useState(0); // serverNow − Date.now(), so the timer ignores a wrong laptop clock
  const [toast, setToast] = useState<Toast | null>(null);
  const [warning, setWarning] = useState(0);

  const apply = useCallback((s: PlayerState) => {
    setOffset(s.serverNow - Date.now());
    setSt(s);
    setMode("game");
  }, []);

  const refresh = useCallback(async () => {
    try {
      apply(await api<PlayerState>("/api/state"));
    } catch (e) {
      if (e instanceof HttpError && e.status === 401) {
        setSt(null);
        setMode("lobby");
      } else {
        setMode((m) => (m === "loading" ? "offline" : m)); // keep playing through short network blips
      }
    }
  }, [apply]);

  const showToast = useCallback((text: string, kind?: "error") => setToast({ text, kind, id: Date.now() }), []);

  useEffect(() => {
    let alive = true;
    api<PlayerState>("/api/state")
      .then((s) => alive && apply(s))
      .catch((e) => alive && setMode(e instanceof HttpError && e.status === 401 ? "lobby" : "offline"));
    return () => {
      alive = false;
    };
  }, [apply]);

  const phase = st?.phase;

  useEffect(() => {
    const ms = phase ? POLL_MS[phase] : undefined;
    if (!ms) return;
    const id = setInterval(() => void refresh(), ms);
    return () => clearInterval(id);
  }, [phase, refresh]);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(id);
  }, [toast]);

  // ── anti-cheat (deterrent; supervision in the room is the real defence). Only while a game is on screen.
  const isFs = useIsFullscreen();
  const fsSupported = useFullscreenSupported();
  const playing = phase === "playing";

  useEffect(() => {
    if (!playing) return;
    let alive = true;
    const report = async (kind: "fullscreen" | "blur") => {
      try {
        const r = await api<{ violations: number; eliminated: boolean; counted: boolean }>("/api/violation", { kind });
        if (!alive) return;
        if (r.eliminated) void refresh();
        else if (r.counted) setWarning(r.violations);
      } catch {
        /* offline: nothing to count */
      }
    };
    const onFs = () => { if (!document.fullscreenElement) void report("fullscreen"); };
    const onVisibility = () => { if (document.visibilityState === "hidden") void report("blur"); };
    const onBlur = () => void report("blur");
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;
      if (k === "f12" || (mod && e.shiftKey && ["i", "j", "c"].includes(k)) || (mod && k === "u")) e.preventDefault();
    };
    const onContext = (e: MouseEvent) => e.preventDefault();

    document.addEventListener("fullscreenchange", onFs);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    window.addEventListener("keydown", onKey, true);
    document.addEventListener("contextmenu", onContext);
    return () => {
      alive = false;
      document.removeEventListener("fullscreenchange", onFs);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("keydown", onKey, true);
      document.removeEventListener("contextmenu", onContext);
    };
  }, [playing, refresh]);

  const onScore = useCallback((score: number) => setSt((s) => (s ? { ...s, score } : s)), []);

  let screen: React.ReactNode;
  if (mode === "loading") {
    screen = <div className="fw-center"><div className="fw-spinner" /><div className="fw-muted">Connecting to the Black Box…</div></div>;
  } else if (mode === "offline") {
    screen = (
      <div className="fw-center">
        <div style={{ fontSize: 48 }}>📡</div>
        <h1 className="fw-h1">Can&apos;t reach the server</h1>
        <p className="fw-muted">Check the Wi-Fi connection, then try again.</p>
        <button className="bb-btn bb-btn--primary" onClick={() => { setMode("loading"); void refresh(); }}>Try again</button>
      </div>
    );
  } else if (mode === "lobby" || !st) {
    screen = <Lobby onJoined={apply} />;
  } else if (st.phase === "ready") {
    screen = <Briefing st={st} onStarted={apply} />;
  } else if (st.phase === "finished") {
    screen = <Finish st={st} />;
  } else {
    const needFs = fsSupported && !isFs;
    screen = (
      <>
        <Header st={st} offset={offset} onExpire={refresh} />
        <main className="bb-main">
          {st.phase === "playing" && st.current && (
            <GameHost
              key={st.current.slot}
              slot={st.current}
              progressKey={`bb:p:${st.startedAt}:${st.current.slot}`}
              onResync={refresh}
              onState={apply}
              onScore={onScore}
              toast={showToast}
            />
          )}
        </main>
        {st.phase === "volunteer" && <SolvedOverlay st={st} onContinued={apply} onResync={refresh} />}
        {st.phase === "timeup" && <TimeUpOverlay st={st} />}
        {st.phase === "eliminated" && <EliminatedOverlay st={st} />}
        {st.phase === "playing" && (needFs || warning > 0) && (
          <FullscreenGate warning={warning} max={st.maxViolations} needFs={needFs} onDismiss={() => setWarning(0)} />
        )}
      </>
    );
  }

  return (
    <>
      {screen}
      {toast && <div key={toast.id} className={`fw-toast ${toast.kind === "error" ? "is-error" : ""}`} role="status">{toast.text}</div>}
    </>
  );
}
