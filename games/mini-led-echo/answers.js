// Moved to server/answers/mini-led-echo.ts at integration. Never import from index.js/content.js.
// level-1: the flashed sequence as-is.
// level-2: point-mirrored through the board centre (diagonal opposite): red↔yellow, green↔blue.
// level-3: the flashed sequence in reverse order.
export const ANSWERS = {
  'level-1': { type: 'exact', value: ['red', 'blue', 'yellow', 'green', 'blue', 'red'] },
  'level-2': { type: 'exact', value: ['blue', 'yellow', 'red', 'red', 'green', 'yellow', 'blue', 'green'] },
  'level-3': { type: 'exact', value: ['blue', 'yellow', 'green', 'red', 'yellow', 'blue', 'blue', 'red', 'green', 'yellow'] },
};
