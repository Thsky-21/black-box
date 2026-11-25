'use client';

import React from 'react';

export default function GlassCard({ children, className = '', glowColor = 'cyan' }) {
  const glowStyles = {
    cyan: 'border-cyan-500/30 hover:border-cyan-400/50 shadow-[0_0_20px_rgba(6,182,212,0.15)]',
    emerald: 'border-emerald-500/30 hover:border-emerald-400/50 shadow-[0_0_20px_rgba(16,185,129,0.15)]',
    purple: 'border-purple-500/30 hover:border-purple-400/50 shadow-[0_0_20px_rgba(168,85,247,0.15)]',
    amber: 'border-amber-500/30 hover:border-amber-400/50 shadow-[0_0_20px_rgba(245,158,11,0.15)]',
    rose: 'border-rose-500/30 hover:border-rose-400/50 shadow-[0_0_20px_rgba(244,63,94,0.15)]',
  };

  return (
    <div
      className={`relative backdrop-blur-xl bg-slate-950/70 border rounded-2xl p-6 transition-all duration-300 ${
        glowStyles[glowColor] || glowStyles.cyan
      } ${className}`}
    >
      <div className="absolute inset-0 rounded-2xl bg-gradient-to-b from-white/[0.04] to-transparent pointer-events-none" />
      {children}
    </div>
  );
}
