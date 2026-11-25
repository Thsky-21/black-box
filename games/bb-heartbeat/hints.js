// Server-only at integration (moved to server/answers/bb-heartbeat.ts). Never import from index.js.
export const HINTS = [
  'It only *looks* random. Write down all four LEDs after every press. Does the box ever come back to 0001?',
  'The box repeats itself every 15 presses (it never shows 0000). If all-ON appears at press p, it appears again at p+15, p+30, …',
  'All four LEDs are ON for the first time after exactly 11 presses.',
];
