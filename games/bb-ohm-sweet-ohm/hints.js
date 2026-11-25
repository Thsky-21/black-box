// Moved to server/answers/bb-ohm-sweet-ohm.ts at integration. Never import from index.js or content.js.
export const HINTS = [
  'Probe every pair of terminals in BOTH directions; swap the probes. If a reading changes when you swap, something inside cares about direction.',
  'Every reading goes through exactly two arms: A→B = arm A + arm B. You have three working readings and three unknowns. Add all three, halve it, and you get A+B+C.',
  'Arm C is 1 kΩ, and the diode is on arm C.',
];
