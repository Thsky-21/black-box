/**
 * 10-crypto-waveform — Puzzle Content & Oscilloscope Parameters
 */

export const CONTENT = {
  subtitle:
    'Calibrate the Amplitude, Frequency, and Phase sliders until the glowing teal Telemetry Wave completely eclipses the dashed amber Target Wave.',
  badgeText: '〰️ SIGNAL CALIBRATION — MATCH AMPLITUDE, FREQUENCY & PHASE',
  rules: [
    { icon: '🎯', html: '<strong>Objective:</strong> Align the glowing <strong>teal Telemetry Wave</strong> directly over the dashed <strong>amber Target Wave</strong>.' },
    { icon: '🎚️', html: '<strong>Controls:</strong> Adjust <strong>Amplitude</strong> (height), <strong>Frequency</strong> (cycles), and <strong>Phase</strong> (shift).' },
    { icon: '📈', html: '<strong>Live Match:</strong> Watch the canvas wave and Signal Overlap readout update in real time.' },
    { icon: '✅', html: '<strong>Lock:</strong> Release a slider on exact alignment to verify calibration.' },
  ],
  canvas: {
    width: 720,
    height: 260,
  },
  sliders: {
    amp: { label: 'Amplitude', unit: 'px', min: 10, max: 100, step: 5, initial: 35 },
    freq: { label: 'Frequency', unit: 'Hz', min: 1, max: 6, step: 0.5, initial: 1.5 },
    phase: { label: 'Phase', unit: '°', min: 0, max: 345, step: 15, initial: 0 },
  },
  // Lightly offset-encoded target wave parameters for rendering the static reference trace
  // (Real validation is always delegated to ctx.checkAnswer('waveform_calibration', ...))
  targetRef: {
    a: 70 ^ 23,
    f: 3.5 * 2,
    p: 120 ^ 23,
    k: 23,
  },
};
