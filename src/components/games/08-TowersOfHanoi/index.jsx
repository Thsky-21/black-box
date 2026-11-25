'use client';

import React, { useState, useEffect, useRef } from 'react';

/**
 * 08 - Towers Of Hanoi Mini-Game
 * Contract:
 * - Props: level (1-5), onComplete ({ scoreEarned, timeTaken })
 * - Self-contained timer and state
 */
export default function TowersOfHanoi({ level = 1, onComplete }) {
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
    <div className="relative w-full max-w-2xl mx-auto p-6 rounded-2xl bg-slate-950/80 border border-teal-500/30 backdrop-blur-xl text-slate-100 shadow-[0_0_30px_rgba(20,184,166,0.15)]">
      <div className="flex items-center justify-between border-b border-teal-500/20 pb-4 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-teal-500/10 text-teal-400 border border-teal-500/30">
              MODULE 08
            </span>
            <span className="text-xs font-mono text-slate-400">DIFF LVL: {level}</span>
          </div>
          <h2 className="text-xl font-bold tracking-tight text-white mt-1">Towers Of Hanoi</h2>
        </div>
        <div className="text-right font-mono">
          <div className="text-xs text-slate-400">ELAPSED</div>
          <div className="text-lg text-teal-300 font-semibold">{(elapsedMs / 1000).toFixed(1)}s</div>
        </div>
      </div>

      <div className="p-8 rounded-xl bg-slate-900/60 border border-dashed border-teal-500/20 text-center my-6 flex flex-col items-center justify-center min-h-[220px]">
        <div className="w-12 h-12 rounded-full bg-teal-500/10 border border-teal-500/40 flex items-center justify-center text-teal-300 mb-4 animate-pulse">
          🗼
        </div>
        <p className="text-slate-300 font-medium">Recursive Stack Migration</p>
        <p className="text-xs text-slate-500 font-mono mt-1">
          Disk stack count: {level + 2} disks | Minimum moves: {Math.pow(2, level + 2) - 1}
        </p>
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-teal-500/20">
        <span className="text-xs font-mono text-slate-400">
          STATUS: <span className="text-teal-400 uppercase">{status}</span>
        </span>
        <button
          type="button"
          onClick={handleComplete}
          disabled={status === 'won'}
          className="px-5 py-2 rounded-xl text-sm font-mono font-medium bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 border border-teal-500/40 hover:border-teal-300 transition-all shadow-[0_0_15px_rgba(20,184,166,0.2)] disabled:opacity-50"
        >
          {status === 'won' ? 'STACK TRANSFERRED ✓' : 'TEST SOLVE STACK'}
        </button>
      </div>
    </div>
  );
}
