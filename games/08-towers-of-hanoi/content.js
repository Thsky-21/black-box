/**
 * 08-towers-of-hanoi — Puzzle Content & Initial Rack State
 *
 * Peg arrays store disk IDs top-to-bottom (index 0 = top disk, 1 = smallest, 5 = largest).
 * Optimal solution for 5 blocks: 31 moves.
 */

export const CONTENT = {
  subtitle:
    'Migrate the 5 tiered data volumes from Rack A to Rack C. Transfer one top block at a time without ever stacking a larger volume atop a smaller one.',
  badgeText: '🗼 DATA MIGRATION — MOVE ALL 5 BLOCKS TO RACK C',
  rules: [
    { icon: '🎯', html: '<strong>Objective:</strong> Relocate the entire 5-block stack onto <strong>RACK C (DEST)</strong> in the exact same order.' },
    { icon: '🖱️', html: '<strong>Controls:</strong> Click a rack to lift its top block, then click a destination rack to drop it.' },
    { icon: '🚧', html: '<strong>Hierarchy Rule:</strong> A larger data block can <strong>NEVER</strong> be placed on top of a smaller block.' },
    { icon: '⚡', html: '<strong>Buffer:</strong> Use <strong>RACK B (BUFFER)</strong> as temporary staging.' },
  ],
  initialPegs: [[1, 2, 3, 4, 5], [], []],
  rackNames: ['RACK A · SRC', 'RACK B · BUF', 'RACK C · DEST'],
  diskMeta: {
    1: { label: 'BLK-1 · 128MB', widthPct: 32 },
    2: { label: 'BLK-2 · 256MB', widthPct: 47 },
    3: { label: 'BLK-3 · 512MB', widthPct: 62 },
    4: { label: 'BLK-4 · 1024MB', widthPct: 77 },
    5: { label: 'BLK-5 · 2048MB', widthPct: 92 },
  },
  optimalMoves: 31,
};
