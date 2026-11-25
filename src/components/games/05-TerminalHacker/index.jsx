'use client';

import React, { useState, useEffect, useRef } from 'react';

/**
 * 05 - Terminal Hacker Mini-Game
 * Contract:
 * - Props: level (1-5), onComplete ({ scoreEarned, timeTaken })
 * - Self-contained timer and state
 */
export default function TerminalHacker({ level = 1, onComplete }) {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [status, setStatus] = useState('in_progress');
  const hasCompletedRef = useRef(false);

  useEffect(() => {
    if (status !== 'in_progress') return;
    const startTime = Date.now() - elapsedMs;
    const interval = setInterval(() => {
      setElapsedMs(Date.now() - startTime);
    }, 100);
    return () => clearInterval(interval);
  }, [status]);

  const handleComplete = () => {
    if (hasCompletedRef.current) return;
    hasCompletedRef.current = true;
    setStatus('won');

    const seconds = Math.max(1, Math.round(elapsedMs / 1000));
    const baseScore = 1000 * level;
    const timeBonus = Math.max(0, 500 - seconds * 10);
    const scoreEarned = baseScore + timeBonus;

    if (typeof onComplete === 'function') {
      onComplete({ scoreEarned, timeTaken: seconds });
    }
  };

  return (
    <div className="relative w-full max-w-2xl mx-auto p-6 rounded-2xl bg-slate-950/80 border border-green-500/30 backdrop-blur-xl text-slate-100 shadow-[0_0_30px_rgba(34,197,94,0.15)]">
      <div className="flex items-center justify-between border-b border-green-500/20 pb-4 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-green-500/10 text-green-400 border border-green-500/30">
              MODULE 05
            </span>
            <span className="text-xs font-mono text-slate-400">DIFF LVL: {level}</span>
          </div>
          <h2 className="text-xl font-bold tracking-tight text-white mt-1">Terminal Hacker</h2>
        </div>
        <div className="text-right font-mono">
          <div className="text-xs text-slate-400">ELAPSED</div>
          <div className="text-lg text-green-300 font-semibold">{(elapsedMs / 1000).toFixed(1)}s</div>
        </div>
      </div>

      <div className="p-8 rounded-xl bg-slate-900/60 border border-dashed border-green-500/20 text-center my-6 flex flex-col items-center justify-center min-h-[220px]">
        <div className="w-12 h-12 rounded-full bg-green-500/10 border border-green-500/40 flex items-center justify-center text-green-300 mb-4 animate-pulse">
          &gt;_
        </div>
        <p className="text-slate-300 font-medium">Shell Decryption Prompt</p>
        <p className="text-xs text-slate-500 font-mono mt-1">
          Likeness matching threshold: {level + 3} letters | Memory dumps active
        </p>
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-green-500/20">
        <span className="text-xs font-mono text-slate-400">
          STATUS: <span className="text-green-400 uppercase">{status}</span>
        </span>
        <button
          type="button"
          onClick={handleComplete}
          disabled={status === 'won'}
          className="px-5 py-2 rounded-xl text-sm font-mono font-medium bg-green-500/10 hover:bg-green-500/20 text-green-300 border border-green-500/40 hover:border-green-300 transition-all shadow-[0_0_15px_rgba(34,197,94,0.2)] disabled:opacity-50"
        >
          {status === 'won' ? 'ROOT ACCESS GRANTED ✓' : 'TEST BYPASS PASSWORD'}
        </button>
      </div>
    </div>
  );
}
