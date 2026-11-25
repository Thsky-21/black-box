/**
 * 02-data-escape — Puzzle Content & Initial Block Layout
 *
 * 6x6 grid (x: 0..5, y: 0..5).
 * Row 3 (y = 2) leads to the right-side Exit Hatch (x = 5).
 * Minimum solution: 14 slides.
 */

export const CONTENT = {
  subtitle:
    'A corrupted data packet is trapped deep inside the memory buffer. Slide the surrounding memory segments along their axes to clear a path to the Row 3 Exit Hatch.',
  badgeText: '🚨 BUFFER LOCKDOWN — DRAG SEGMENTS TO CLEAR ROW 3 EXIT',
  rules: [
    { icon: '🎯', html: '<strong>Objective:</strong> Slide the red <strong>CORRUPTED PACKET</strong> out through the <strong>Row 3 Exit Hatch</strong>.' },
    { icon: '↔️', html: '<strong>Controls:</strong> Click and drag any block (or select &amp; use Arrow keys) along its locked axis.' },
    { icon: '🚧', html: '<strong>Collision:</strong> Segments cannot pass through walls or other blocks.' },
    { icon: '✅', html: '<strong>Escape:</strong> Reach the exit hatch on the right edge to verify extraction.' },
  ],
  gridSize: 6,
  exitRow: 2, // 0-indexed Row 3
  blocks: [
    { id: 'P0', x: 1, y: 2, length: 2, orientation: 'H', isTarget: true, label: 'CORRUPT' },
    { id: 'B1', x: 1, y: 4, length: 2, orientation: 'V', isTarget: false, label: 'MEM-01' },
    { id: 'B2', x: 0, y: 1, length: 3, orientation: 'V', isTarget: false, label: 'SYS-02' },
    { id: 'B3', x: 0, y: 4, length: 2, orientation: 'V', isTarget: false, label: 'IO-03' },
    { id: 'B4', x: 3, y: 1, length: 3, orientation: 'V', isTarget: false, label: 'BUS-04' },
    { id: 'B5', x: 5, y: 0, length: 3, orientation: 'V', isTarget: false, label: 'FW-05' },
    { id: 'B6', x: 4, y: 4, length: 2, orientation: 'H', isTarget: false, label: 'PKT-06' },
    { id: 'B7', x: 2, y: 5, length: 3, orientation: 'H', isTarget: false, label: 'BLK-07' },
    { id: 'B8', x: 2, y: 0, length: 2, orientation: 'H', isTarget: false, label: 'KEY-08' },
    { id: 'B9', x: 4, y: 0, length: 3, orientation: 'V', isTarget: false, label: 'MUX-09' },
  ],
};
