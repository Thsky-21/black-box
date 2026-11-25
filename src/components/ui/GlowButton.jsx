'use client';

import React from 'react';

export default function GlowButton({
  children,
  onClick,
  disabled = false,
  variant = 'cyan',
  className = '',
  type = 'button',
}) {
  const variants = {
    cyan: 'bg-cyan-500/10 text-cyan-300 border-cyan-500/40 hover:bg-cyan-500/20 hover:border-cyan-400 hover:shadow-[0_0_25px_rgba(6,182,212,0.4)]',
    emerald: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/20 hover:border-emerald-400 hover:shadow-[0_0_25px_rgba(16,185,129,0.4)]',
    purple: 'bg-purple-500/10 text-purple-300 border-purple-500/40 hover:bg-purple-500/20 hover:border-purple-400 hover:shadow-[0_0_25px_rgba(168,85,247,0.4)]',
    rose: 'bg-rose-500/10 text-rose-300 border-rose-500/40 hover:bg-rose-500/20 hover:border-rose-400 hover:shadow-[0_0_25px_rgba(244,63,94,0.4)]',
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`px-5 py-2.5 rounded-xl font-mono text-sm tracking-wide font-medium border backdrop-blur-md transition-all duration-200 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none ${
        variants[variant] || variants.cyan
      } ${className}`}
    >
      {children}
    </button>
  );
}
