// Puzzle data for Final Transmission. No answers or hints here (they live in answers.js / hints.js).

export const CONTENT = {
  modules: [
    { key: 'alpha', name: 'ALPHA', serial: 'FT-01A' },
    { key: 'beta', name: 'BETA', serial: 'FT-02B' },
    { key: 'gamma', name: 'GAMMA', serial: 'FT-03G' },
  ],

  waves: [
    { id: 'sine', label: 'SINE' },
    { id: 'square', label: 'SQUARE' },
    { id: 'triangle', label: 'TRIANGLE' },
    { id: 'ramp', label: 'RAMP' },
  ],

  freqs: [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000],
  amps: [0.5, 1, 2, 5, 10],
  cutoffs: [100, 200, 500, 1000, 2000, 5000, 10000],

  defaults: { wave: 'sine', freq: 1000, amp: 1 },

  // Sealed module behaviour, lightly scrambled (decoded in sim.js). A deterrent only:
  // the server judges the answers, never this file.
  sealed: 'ATpbQ0dRtbuiqf2L9ZiJ7/j96u/W3anXWSQhOy4JHG5n',

  // Stroke font for the XY finale. Each glyph is a list of polylines on a 4 x 6 grid (y down).
  glyphs: {
    B: [[[0, 6], [0, 0], [3, 0], [4, 1], [4, 2], [3, 3], [0, 3]], [[3, 3], [4, 4], [4, 5], [3, 6], [0, 6]]],
    L: [[[0, 0], [0, 6], [4, 6]]],
    A: [[[0, 6], [0, 2], [2, 0], [4, 2], [4, 6]], [[0, 3.6], [4, 3.6]]],
    C: [[[4, 1], [3, 0], [1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5]]],
    K: [[[0, 0], [0, 6]], [[4, 0], [0, 3.6]], [[1.3, 2.5], [4, 6]]],
    O: [[[1, 0], [3, 0], [4, 1], [4, 5], [3, 6], [1, 6], [0, 5], [0, 1], [1, 0]]],
    X: [[[0, 0], [4, 6]], [[4, 0], [0, 6]]],
  },
  finaleText: 'BLACK BOX',
};
