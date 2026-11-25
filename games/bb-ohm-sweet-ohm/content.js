// Ohm Sweet Ohm — puzzle data. This is only what the meter shows (the
// behaviour players are meant to observe); the answer lives on the server.

export const CONTENT = {
  terminals: ['A', 'B', 'C'],
  ohmOptions: [1, 2, 3, 4, 5, 6], // kΩ choices in the answer panel
  diodeCycle: ['none', 'in', 'out'], // in = terminal → centre, out = centre → terminal

  // Meter reading for RED on the first terminal → BLACK on the second, in kΩ.
  // null = OL (open loop). Same terminal on both probes reads 0.00 Ω.
  readings: {
    AB: 7,
    BA: 7,
    AC: 3,
    CA: null,
    BC: 6,
    CB: null,
  },
};
