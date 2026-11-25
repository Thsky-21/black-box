// Signal simulation for Final Transmission. Pure functions, no DOM: index.js and the
// verification script (node) both use this file.

export const SAMPLES = 2048;        // samples per period (power of two)
export const MAX_HARMONICS = 60;
export const RAIL = 12;             // op-amp rails, ±12 V
const FILTERS = ['none', 'lpf', 'hpf'];

/** Decode the scrambled module table from content.js into [{ g, filter, fc }]. */
export function decodeModules(blob) {
  const bin = atob(blob);
  let s = '';
  for (let i = 0; i < bin.length; i++) s += String.fromCharCode(bin.charCodeAt(i) ^ ((0x5a + i * 7) & 255));
  return JSON.parse(s).map(([g, f, fc]) => ({ g, filter: FILTERS[f], fc }));
}

/** Complex transfer function H(f) = G · F(f) as { re, im }. */
export function transfer(mod, f) {
  if (mod.filter === 'none') return { re: mod.g, im: 0 };
  const x = f / mod.fc;
  const d = 1 + x * x;
  if (mod.filter === 'lpf') return { re: mod.g / d, im: (-mod.g * x) / d };   // 1 / (1 + jx)
  return { re: (mod.g * x * x) / d, im: (mod.g * x) / d };                     // jx / (1 + jx)
}

/** Fourier sine-series terms [n, b_n] of a ±1 waveform (at most MAX_HARMONICS terms). */
export function harmonics(wave) {
  const out = [];
  if (wave === 'sine') return [[1, 1]];
  for (let i = 0; out.length < MAX_HARMONICS; i++) {
    if (wave === 'square') { const n = 2 * i + 1; out.push([n, 4 / (Math.PI * n)]); }
    else if (wave === 'triangle') { const n = 2 * i + 1; out.push([n, ((i % 2 ? -1 : 1) * 8) / (Math.PI * Math.PI * n * n)]); }
    else { const n = i + 1; out.push([n, ((n % 2 ? 1 : -1) * 2) / (Math.PI * n)]); }   // rising ramp
  }
  return out;
}

/** Sine/cosine lookup tables for one period. Build once per mount. */
export function makeTables() {
  const S = new Float64Array(SAMPLES);
  const C = new Float64Array(SAMPLES);
  for (let k = 0; k < SAMPLES; k++) { S[k] = Math.sin((2 * Math.PI * k) / SAMPLES); C[k] = Math.cos((2 * Math.PI * k) / SAMPLES); }
  return { S, C };
}

function span(arr) {
  let lo = Infinity, hi = -Infinity;
  for (let k = 0; k < arr.length; k++) { const v = arr[k]; if (v < lo) lo = v; if (v > hi) hi = v; }
  return hi - lo;
}

/**
 * One period of CH1 (input) and CH2 (module output, null when nothing is patched in).
 * Vpp values are measured from the samples (max − min), like a real scope.
 */
export function simulate({ wave, freq, vpp, mod }, tables) {
  const { S, C } = tables;
  const N = SAMPLES, mask = N - 1;
  const terms = harmonics(wave);
  const a = vpp / 2;
  const ch1 = new Float64Array(N);
  const ch2 = mod ? new Float64Array(N) : null;
  for (const [n, b] of terms) {
    const amp = a * b;
    const h = mod ? transfer(mod, n * freq) : null;
    const hr = h ? amp * h.re : 0, hi = h ? amp * h.im : 0;
    for (let k = 0; k < N; k++) {
      const idx = (n * k) & mask;
      ch1[k] += amp * S[idx];
      if (ch2) ch2[k] += hr * S[idx] + hi * C[idx];
    }
  }
  let clipped = false;
  if (ch2) {
    for (let k = 0; k < N; k++) {
      if (ch2[k] > RAIL) { ch2[k] = RAIL; clipped = true; }
      else if (ch2[k] < -RAIL) { ch2[k] = -RAIL; clipped = true; }
    }
  }
  return { ch1, ch2, ch1Vpp: span(ch1), ch2Vpp: ch2 ? span(ch2) : null, clipped };
}
