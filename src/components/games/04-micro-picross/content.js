/**
 * 04-micro-picross — Puzzle Content & Nonogram Clues
 *
 * 5x5 Nonogram revealing a retro 3.5" floppy disk icon.
 * Unique solution verified against row & column run-length clues.
 */

export const CONTENT = {
  subtitle:
    'Decode the corrupted sector header by reconstructing the 5×5 memory bitmap from its row and column run-length clues.',
  badgeText: '💾 BITMAP RECOVERY — CLICK PIXELS TO TOGGLE ACTIVE BITS',
  rules: [
    { icon: '🎯', html: '<strong>Objective:</strong> Fill the exact pixels that satisfy every row and column numeric clue.' },
    { icon: '🔢', html: '<strong>Clues:</strong> Numbers indicate consecutive filled blocks (e.g. <strong>1 2</strong> = 1 filled, gap, then 2 filled).' },
    { icon: '🖱️', html: '<strong>Controls:</strong> Left-click toggles a pixel <strong>Filled / Empty</strong>. Right-click (or Mark mode) places a helper <strong>×</strong>.' },
    { icon: '💾', html: '<strong>Decode:</strong> Complete the retro storage icon pattern to unlock the sector.' },
  ],
  gridSize: 5,
  rowClues: [
    [4],
    [1, 2],
    [5],
    [1, 1],
    [5],
  ],
  colClues: [
    [5],
    [1, 1, 1],
    [1, 1, 1],
    [3, 1],
    [4],
  ],
};
