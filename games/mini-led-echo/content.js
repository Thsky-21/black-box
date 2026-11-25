// LED Echo: what the board FLASHES. This is on screen anyway (the player has to memorise it).
// The expected INPUT for each level is different (see the level notes) and lives only in answers.js.

export const CONTENT = {
  subtitle: 'The signal board blinks a code. Echo it back on the LEDs. Simple, until the board starts playing tricks on you.',
  // Board layout, row by row (2 × 2). Order matters for the CSS grid.
  leds: [
    { id: 'red',    label: 'R' },
    { id: 'green',  label: 'G' },
    { id: 'blue',   label: 'B' },
    { id: 'yellow', label: 'Y' },
  ],
  levels: [
    {
      key: 'level-1',
      tag: 'LEVEL 1 · DIRECT LINE',
      note: 'Straight wire. What the board says, you say.',
      hidden: 'what you see is what you send',
      stepMs: 650,
      flash: ['red', 'blue', 'yellow', 'green', 'blue', 'red'],
    },
    {
      key: 'level-2',
      tag: 'LEVEL 2 · 🪞 MIRROR',
      note: 'Level 2 runs through a mirror pinned at the very centre of the board.',
      hidden: 'a point mirror sends every corner to the one farthest away',
      stepMs: 650,
      flash: ['green', 'red', 'yellow', 'yellow', 'blue', 'red', 'green', 'blue'],
    },
    {
      key: 'level-3',
      tag: 'LEVEL 3 · ⏪ ECHO',
      note: 'An echo: the last signal returns first.',
      hidden: 'first in, last out',
      stepMs: 450,
      flash: ['yellow', 'green', 'red', 'blue', 'blue', 'yellow', 'red', 'green', 'yellow', 'blue'],
    },
  ],
  replayWaitMs: 3000,   // every replay after the first one in a level
  wrongWaitMs: 5000,    // in-game lockout after a wrong entry
  jamWaitMs: 15000,     // matches the server: 5 wrong in a row on one key → 15 s (COOLDOWN_MS)
  jamAfter: 5,
};
