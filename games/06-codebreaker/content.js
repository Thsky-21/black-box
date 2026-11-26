/**
 * 06-codebreaker — Puzzle Content & Mastermind Constants
 */

export const CONTENT = {
  subtitle:
    'Crack the 4-digit cryptographic vault PIN within 8 attempts using Mastermind positional feedback pegs.',
  badgeText: '🔐 MASTERMIND CIPHER — 8 ATTEMPTS TO DECODE 4-DIGIT PIN',
  rules: [
    { icon: '🎯', html: '<strong>Objective:</strong> Deduce the hidden <strong>4-digit PIN</strong> (digits 0–9).' },
    { icon: '🟢', html: '<strong>Green Peg:</strong> Correct digit in the <strong>exact</strong> position.' },
    { icon: '🟠', html: '<strong>Amber Peg:</strong> Correct digit in the <strong>wrong</strong> position.' },
    { icon: '🚨', html: '<strong>Lockout:</strong> Exhausting all 8 attempts triggers a 15-second buffer wipe before retry.' },
  ],
  maxAttempts: 8,
  codeLength: 4,
  lockoutMs: 15000,
  // XOR(42) masked ASCII codes of target digits used strictly to compute feedback pegs on failed guesses
  pinMask: [29, 25, 19, 24],
  maskKey: 42,
};
