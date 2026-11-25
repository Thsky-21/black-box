// Puzzle data for The Sealed Gates. Only box *behaviour* lives here (what the
// player is supposed to observe by probing); the solution string does not.

export const CONTENT = {
  subtitle: 'Four boxes. Welded shut. Each hides one logic gate. Your only tools: two switches and a light.',
  // LED output for inputs AB = 00, 01, 10, 11 (index = A*2 + B)
  boxes: [
    { name: 'ALPHA',   out: [1, 0, 0, 0] },
    { name: 'BRAVO',   out: [0, 1, 1, 0] },
    { name: 'CHARLIE', out: [1, 0, 1, 0] },
    { name: 'DELTA',   out: [1, 1, 1, 0] },
  ],
  palette: [
    { id: 'AND',  name: 'AND' },
    { id: 'OR',   name: 'OR' },
    { id: 'NAND', name: 'NAND' },
    { id: 'NOR',  name: 'NOR' },
    { id: 'XOR',  name: 'XOR' },
    { id: 'XNOR', name: 'XNOR' },
    { id: 'NOTA', name: 'NOT A', note: 'B not connected' },
    { id: 'NOTB', name: 'NOT B', note: 'A not connected' },
  ],
};

/** LED state of a box for the given switch positions (0/1). */
export function ledFor(box, a, b) {
  return box.out[(a ? 2 : 0) + (b ? 1 : 0)] === 1;
}
