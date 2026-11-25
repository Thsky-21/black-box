// Puzzle data for Logic Trace. Only what is drawn on screen lives here: the
// schematic (gate symbols, wires, junction dots, labels) and the on-screen copy.
// Nothing here says what the output is; the answers are in answers.js (server).

export const CONTENT = {
  subtitle: 'A sealed controller board came back from the field with only its schematic. Three inputs go in, one output comes out. Work out exactly what the board does, then write it down in its simplest form.',
  drawing: 'DWG BB-LT-07 · REV B',

  // Schematic, viewBox 0 0 640 360. Gate (x, y) = left edge, vertical centre.
  // Inputs sit at y-10 / y+10. `type` is only the symbol to draw.
  inputs: [
    { name: 'A', y: 60 },
    { name: 'B', y: 160 },
    { name: 'C', y: 262 },
  ],
  gates: [
    { id: 'G1', type: 'NAND', x: 130, y: 50 },
    { id: 'G2', type: 'OR',   x: 130, y: 150 },
    { id: 'G3', type: 'AND',  x: 290, y: 105 },
    { id: 'G4', type: 'NOR',  x: 290, y: 230 },
    { id: 'G5', type: 'OR',   x: 456, y: 160 },
    { id: 'G6', type: 'XOR',  x: 290, y: 312 },
  ],
  // Polylines as "x,y x,y …" (purple traces).
  wires: [
    // A: main line into G1 lower input, branch up to G1 upper input, branch down to G2 upper input
    '30,60 130,60',
    '110,60 110,40 130,40',
    '86,60 86,140 136,140',
    // B: into G2 lower input, branch down to G4 upper input, on down to G6 upper input
    '30,160 136,160',
    '66,160 66,302 296,302',
    '66,220 296,220',
    // C: into G4 lower input, branch down to G6 lower input
    '30,262 262,262 262,240 296,240',
    '206,262 206,322 296,322',
    // gate outputs
    '188,50 240,50 240,95 290,95',
    '185,150 250,150 250,115 290,115',
    '340,105 412,105 412,150 462,150',
    '353,230 430,230 430,170 462,170',
    '345,312 392,312',
    '511,160 578,160',
  ],
  // Junction dots: a dot means the wires are joined. Wires that cross without a dot are NOT joined.
  junctions: [[110, 60], [86, 60], [66, 160], [66, 220], [206, 262]],
  testPoint: { x: 398, y: 312, label: 'TP1' },
  output: { x: 588, y: 160, label: 'Y' },

  legend: [
    { type: 'AND',  rule: 'Output 1 only when every input is 1.' },
    { type: 'OR',   rule: 'Output 1 when at least one input is 1.' },
    { type: 'NAND', rule: 'AND, then flipped (the bubble means NOT).' },
    { type: 'NOR',  rule: 'OR, then flipped.' },
    { type: 'XOR',  rule: 'Output 1 when the inputs differ.' },
  ],

  hidden: {
    board: 'where two wires cross without a dot, they never touch. a gate that only feeds a test point feeds no one.',
    table: 'a gate fed twice by the same wire has only one opinion.',
    expr: 'not-A sitting beside (A or B) can only ever keep the B.',
  },
};
