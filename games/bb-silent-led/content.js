// The Silent LED — puzzle data and the bridge simulation.
// Only observable behaviour lives here: the node voltage on the sealed side is
// a measured constant, never the hidden resistor itself. The answer is on the server.

export const CONTENT = {
  supply: 10, // volts across the bridge
  ledThreshold: 1.8, // volts before the LED starts to glow
  ledFullSpan: 1.5, // extra volts above the threshold for full brightness
  vB: 5.594713656, // node B voltage (right arm), fixed by the sealed part
  dials: [1000, 100, 10, 1], // R3 decade knobs, left to right
  resistors: {
    R1: { ohms: 1000, bands: ['brown', 'black', 'red', 'gold'] },
    R2: { ohms: 3300, bands: ['orange', 'orange', 'red', 'gold'] },
  },
};

/** Node A voltage for a given R3 (ohms). */
export function nodeA(r3) {
  const r1 = CONTENT.resistors.R1.ohms;
  return (CONTENT.supply * r3) / (r1 + r3);
}

/** V_A − V_B, or 0 when the bridge is dead (power off or a resistor pulled out). */
export function bridgeDelta(r3, live) {
  return live ? nodeA(r3) - CONTENT.vB : 0;
}

/** Meter text for a voltage: 3 decimals, truncated toward zero, never "-0.000". */
export function formatVolts(v) {
  const milli = Math.trunc(v * 1000 + (v > 0 ? 1e-9 : v < 0 ? -1e-9 : 0));
  if (milli === 0) return '0.000';
  return (milli < 0 ? '-' : '') + (Math.abs(milli) / 1000).toFixed(3);
}

/** LED state for a bridge voltage: { color: 'red' | 'green' | null, level: 0..1 }. */
export function ledState(dv) {
  const a = Math.abs(dv);
  if (a < CONTENT.ledThreshold) return { color: null, level: 0 };
  return { color: dv > 0 ? 'red' : 'green', level: Math.min(1, (a - CONTENT.ledThreshold) / CONTENT.ledFullSpan) };
}
