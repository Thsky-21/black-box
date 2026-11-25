// Moved to server/answers/bb-silent-led.ts at integration. Never import from index.js or content.js.
export const HINTS = [
  'A dark LED is not the same as balanced: an LED needs about 1.8 V before it glows. Put the meter on DC V across the middle and aim for exactly 0.000 V.',
  'At balance R1/R3 = R2/Rx, so Rx = R2 × R3 ÷ R1. Read R1 and R2 from their colour bands, or pull them out and measure them in Ω.',
  'The bridge balances at R3 = 1270 Ω.',
];
