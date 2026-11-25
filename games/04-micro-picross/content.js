/**
 * 04-micro-picross — Puzzle Content & Nonogram Clues
 *
 * 7x7 Nonogram revealing a corrupted "rogue process" sprite.
 * Unique solution, solvable by pure line logic (no guessing) in 5 rounds;
 * only 7 of 49 cells can be deduced on the first sweep.
 */

export const CONTENT = {
  subtitle:
    'A rogue process is hiding in video memory. Rebuild its 7×7 sprite bitmap from the row and column run-length clues.',
  badgeText: '👾 SPRITE RECOVERY — NO GUESSWORK NEEDED, ONLY LOGIC',
  rules: [
    { icon: '🎯', html: '<strong>Objective:</strong> Fill the exact pixels that satisfy every row and column numeric clue.' },
    { icon: '🔢', html: '<strong>Clues:</strong> Numbers indicate consecutive filled blocks (e.g. <strong>1 2</strong> = 1 filled, gap, then 2 filled).' },
    { icon: '🖱️', html: '<strong>Controls:</strong> Left-click toggles a pixel <strong>Filled / Empty</strong>. Right-click (or Mark mode) places a helper <strong>×</strong>.' },
    { icon: '🧠', html: '<strong>Tip:</strong> Start with the longest clues, mark cells that <strong>must</strong> stay empty with ×, then cross-check rows against columns.' },
    { icon: '✅', html: '<strong>Decode:</strong> The game checks itself the moment every row and column matches.' },
  ],
  gridSize: 7,
  rowClues: [
    [3],
    [5],
    [1, 1],
    [2, 2],
    [2, 2],
    [1, 1, 1],
    [2, 2],
  ],
  colClues: [
    [3],
    [1, 2, 1],
    [3, 1],
    [2, 1],
    [3, 1],
    [1, 2, 1],
    [3],
  ],
};
