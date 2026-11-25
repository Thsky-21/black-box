// Puzzle data and box behaviour for The Heartbeat Box.
// The box behaviour is what players are meant to observe, so it may live in the client.
// The answer and hint texts are server-only (answers.js / hints.js, never imported here).

export const CONTENT = {
  subtitle: "This box has a pulse. Every time you press CLOCK, its four lights change. It looks random. It isn't.",
  rules: [
    ['⏱', 'Press <strong>CLOCK</strong> to give the box one heartbeat. Watch the four lights.'],
    ['🔁', '<strong>RESET</strong> puts the box back to its starting lights. It is free.'],
    ['🔋', 'The CLOCK battery holds <strong>20 presses</strong>, then needs <strong>30 s</strong> to recharge.'],
    ['🧠', 'Pressing your way to the answer would take far too long. <strong>Find the pattern.</strong>'],
    ['✅', 'Type one whole number and submit. A wrong answer only tells you "Not quite".'],
  ],
  question:
    'Start from <strong>RESET</strong> (<span class="bb-mono">0001</span>). Count every CLOCK press.<br>' +
    'On which press number do <strong>all four LEDs light up for the 100th time</strong>?',
  silkscreen: 'Q0 ← Q3 ⊕ Q2',
  labels: ['Q3', 'Q2', 'Q1', 'Q0'],
  resetState: 0b0001,
  battery: 20,
  rechargeMs: 30_000,
};

/** One clock pulse of the box. State is a 4-bit number, bit 3 = Q3 … bit 0 = Q0. */
export function step(s) {
  const q3 = (s >> 3) & 1;
  const q2 = (s >> 2) & 1;
  return ((s << 1) & 0b1110) | (q3 ^ q2);
}

/** [Q3, Q2, Q1, Q0] as 0/1. */
export function bits(s) {
  return [(s >> 3) & 1, (s >> 2) & 1, (s >> 1) & 1, s & 1];
}
