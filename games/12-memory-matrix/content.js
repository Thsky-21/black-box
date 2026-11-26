/**
 * 12-memory-matrix — Puzzle Content & Cyberpunk Symbol Pairs
 *
 * 8 unique pairs -> 16 cards in a 4x4 Data Sector grid.
 */

export const CONTENT = {
  subtitle:
    'Decrypt the 4×4 Memory Matrix by uncovering matching pairs of cyberpunk sector symbols. Avoid 3 consecutive mismatches or the matrix will scramble remaining sectors.',
  badgeText: '🧩 ENCRYPTED PAIRS — 3 CONSECUTIVE MISMATCHES SCRAMBLE UNMATCHED SECTORS',
  rules: [
    { icon: '🎯', html: '<strong>Objective:</strong> Match all <strong>8 encrypted symbol pairs</strong> across the 4×4 matrix.' },
    { icon: '🟦', html: '<strong>Matched Pair:</strong> Valid pairs lock face-up in glowing <strong>teal</strong>.' },
    { icon: '🔀', html: '<strong>Scramble Twist:</strong> Making <strong>3 consecutive mismatches</strong> scrambles all remaining facedown cards.' },
    { icon: '✅', html: '<strong>Decrypt:</strong> Lock every sector to complete the matrix.' },
  ],
  gridSize: 4,
  scrambleThreshold: 3,
  mismatchDelayMs: 1200, // both cards stay readable after the .45 s flip
  pairs: [
    { id: 'volt', glyph: '⚡', tag: 'VOLT' },
    { id: 'hash', glyph: '⌘', tag: 'HASH' },
    { id: 'node', glyph: '⬡', tag: 'NODE' },
    { id: 'gate', glyph: '◈', tag: 'GATE' },
    { id: 'ping', glyph: '⌖', tag: 'PING' },
    { id: 'sync', glyph: '⌬', tag: 'SYNC' },
    { id: 'core', glyph: '✦', tag: 'CORE' },
    { id: 'lock', glyph: '⬢', tag: 'KEY' },
  ],
};
