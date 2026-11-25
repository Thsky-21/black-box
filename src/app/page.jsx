"use client";

import React, { useState, useEffect, useRef } from 'react';

// Shared BlackBox design tokens & utility classes, plus scoped game stylesheets
import '../../games/_shared/theme.css';
import '../components/games/01-server-routing/game.css';
import '../components/games/02-data-escape/game.css';
import '../components/games/03-laser-bounce/game.css';
import '../components/games/04-micro-picross/game.css';

const GAMES = [
  { id: '01-server-routing', code: 'CP 01', label: 'Server Routing', est: '5 min' },
  { id: '02-data-escape', code: 'CP 02', label: 'Data Escape', est: '8 min' },
  { id: '03-laser-bounce', code: 'CP 03', label: 'Laser Bounce', est: '10 min' },
  { id: '04-micro-picross', code: 'CP 04', label: 'Micro Picross', est: '10 min' },
];

export default function Home() {
  const [currentGameId, setCurrentGameId] = useState(GAMES[0].id);
  const [gameMeta, setGameMeta] = useState(null);
  const [clearedIds, setClearedIds] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [resetCounter, setResetCounter] = useState(0);
  const prevResetRef = useRef(0);
  const gameContainerRef = useRef(null);

  useEffect(() => {
    const container = gameContainerRef.current;
    if (!container) return;

    const abortController = new AbortController();
    let isMounted = true;
    let unmountFn = null;

    setLoadError('');
    container.className = 'w-full';
    container.innerHTML = '';

    const storageKey = `eie-progress:${currentGameId}`;
    if (prevResetRef.current !== resetCounter) {
      prevResetRef.current = resetCounter;
      try {
        sessionStorage.removeItem(storageKey);
      } catch {
        // Ignore storage errors
      }
    }
    const ctx = {
      signal: abortController.signal,
      checkAnswer: async (key, value) => {
        const ansMod = await import(`../components/games/${currentGameId}/answers.js`);
        const ANSWERS = ansMod.ANSWERS || (ansMod.default && ansMod.default.ANSWERS) || {};
        const norm = (v) => String(v).trim().toUpperCase();
        const expected = ANSWERS[key];
        if (Array.isArray(expected)) {
          return expected.map(norm).includes(norm(value));
        }
        return norm(expected) === norm(value);
      },
      complete: () => {
        if (!isMounted) return;

        setClearedIds((prev) =>
          prev.includes(currentGameId) ? prev : [...prev, currentGameId]
        );

        alert(`Game ${currentGameId} Cleared!`);

        const currentIndex = GAMES.findIndex((g) => g.id === currentGameId);
        if (currentIndex !== -1 && currentIndex < GAMES.length - 1) {
          setCurrentGameId(GAMES[currentIndex + 1].id);
        }
      },
      progress: {
        get: () => {
          try {
            const raw = sessionStorage.getItem(storageKey);
            return raw ? JSON.parse(raw) : {};
          } catch {
            return {};
          }
        },
        set: (obj) => {
          try {
            sessionStorage.setItem(storageKey, JSON.stringify(obj));
          } catch {
            // Ignore storage errors
          }
        },
      },
    };

    import(`../components/games/${currentGameId}/index.js`)
      .then((module) => {
        if (!isMounted || abortController.signal.aborted || !gameContainerRef.current) {
          return;
        }

        const metaObj = module.meta || (module.default && module.default.meta) || null;
        setGameMeta(metaObj);

        // Safely extract the mount function whether it's a named export or wrapped in .default
        const mountFn = module.mount || (module.default && module.default.mount);

        if (typeof mountFn === 'function') {
          // Pass the ref and ctx to the extracted function
          const instance = mountFn(gameContainerRef.current, ctx);
          if (instance && typeof instance.unmount === 'function') {
            unmountFn = instance.unmount;
          }
        } else {
          console.error('Mount function not found. Module contents:', module);
          setLoadError(`Mount function not found in module "${currentGameId}".`);
        }
      })
      .catch((err) => {
        console.error('Failed to load game module:', err);
        if (isMounted) {
          setLoadError(err?.message || `Failed to load game module "${currentGameId}".`);
        }
      });

    return () => {
      isMounted = false;
      abortController.abort();
      if (typeof unmountFn === 'function') {
        unmountFn();
      }
      if (container) {
        container.innerHTML = '';
        container.className = 'w-full';
      }
    };
  }, [currentGameId, resetCounter]);

  const activeGame = GAMES.find((g) => g.id === currentGameId) || GAMES[0];

  return (
    <div className="min-h-screen flex flex-col bg-[#0a0a0f] text-slate-200">
      {/* Top Header Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between p-4 bg-[#13131a] border-b border-[#2a2a3a]">
        <div className="flex items-center gap-3">
          <span className="h-2.5 w-2.5 rounded-full bg-teal-400 shadow-[0_0_10px_#00d4aa]" />
          <span className="font-bold text-lg tracking-tight text-white">
            Black<span className="text-[#7c5cfc]">Box</span>
            <span className="text-[#6e6e8a] mx-2">·</span>
            <span className="text-teal-400 font-mono text-xs sm:text-sm tracking-widest uppercase">
              EIE Techfest
            </span>
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden md:inline-block font-mono text-xs text-[#a68dff] px-2.5 py-1 rounded bg-[#1a1a24] border border-[#2a2a3a]">
            {clearedIds.length} / {GAMES.length} CLEARED
          </span>

          <select
            aria-label="Select game module"
            value={currentGameId}
            onChange={(e) => setCurrentGameId(e.target.value)}
            className="bg-[#1a1a24] border border-[#2a2a3a] text-teal-400 px-3 py-1 rounded font-mono text-sm focus:outline-none focus:border-[#7c5cfc] cursor-pointer"
          >
            {GAMES.map((g) => (
              <option key={g.id} value={g.id}>
                {g.code}: {g.label} {clearedIds.includes(g.id) ? '✓' : ''}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setResetCounter(prev => prev + 1)}
            className="bg-[#1a1a24] border border-[#2a2a3a] text-teal-400 px-3 py-1 rounded font-mono text-sm hover:border-[#7c5cfc] hover:text-white transition-colors cursor-pointer"
          >
            Reset
          </button>
        </div>
      </header>

      {/* Centered Main Game Stage */}
      <main className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-[880px] rounded-2xl border border-[#2a2a3a] bg-[#13131a]/80 backdrop-blur-xl p-6 sm:p-8 shadow-[0_24px_60px_rgba(0,0,0,0.5)]">
          <div className="text-center mb-6">
            <div className="font-mono text-[11px] font-semibold tracking-[2px] uppercase text-[#a68dff]">
              {activeGame.code} · {gameMeta?.id || currentGameId}
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-white mt-1">
              {gameMeta?.title || activeGame.label}
            </h1>
          </div>

          {loadError ? (
            <div className="mb-4 p-4 rounded-xl border border-[#ff4757]/40 bg-[#ff4757]/10 text-[#ff6b78] font-mono text-sm text-center">
              {loadError}
            </div>
          ) : null}

          <div ref={gameContainerRef} className="w-full" />
        </div>
      </main>
    </div>
  );
}
