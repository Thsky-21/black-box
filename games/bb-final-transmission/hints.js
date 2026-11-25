// Moved to server/answers/bb-final-transmission.ts at integration. Never import from index.js or content.js.
export const HINTS = [
  "Use the RAMP wave: if the output's slope is flipped, the module is inverting. Gain = output Vpp ÷ input Vpp. Don't trust it when the scope says CLIPPED.",
  'Sweep the frequency. Output dies at high frequency → low-pass. Dies at low frequency → high-pass. Never changes → no filter. The cutoff is where gain falls to 0.707 × its maximum.',
  'ALPHA is non-inverting with gain 3. BETA is a high-pass. GAMMA is NOT a wire.',
];
