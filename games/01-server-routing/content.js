/**
 * 01-server-routing — Puzzle Content & Grid Layout
 *
 * Tile types:
 *  - 'M': Mainframe power source (locked, base ports [0, 0, 1, 0] = Bottom)
 *  - 'C': Client endpoint (locked, base ports [1, 0, 0, 0] = Top at rot=0)
 *  - 'I': Straight wire (base ports [1, 0, 1, 0] = Top & Bottom at rot=0)
 *  - 'L': 90-degree corner wire (base ports [1, 1, 0, 0] = Top & Right at rot=0)
 *  - 'T': T-junction wire (base ports [1, 1, 0, 1] = Top, Right, Left at rot=0)
 */

export const CONTENT = {
  subtitle:
    'Power is flowing from the Mainframe, but the circuit pathways are scrambled. Rotate the conduit tiles to deliver an unbroken signal to all three Clients.',
  badgeText: '⚡ SIGNAL ROUTING — CLICK TILES TO ROTATE 90° CLOCKWISE',
  rules: [
    { icon: '🎯', html: '<strong>Objective:</strong> Route live power from the <strong>MAINFRAME</strong> to <strong>C1</strong>, <strong>C2</strong>, and <strong>C3</strong>.' },
    { icon: '🔄', html: '<strong>Rotate:</strong> Click any wire tile to turn it <strong>90° clockwise</strong>. Terminal nodes are hardware-locked.' },
    { icon: '⚡', html: '<strong>Live Telemetry:</strong> Powered wires glow <strong>teal</strong> when connected to the Mainframe.' },
    { icon: '✅', html: '<strong>Verify:</strong> Connect all 3 Clients to unlock the uplink verification.' },
  ],
  gridSize: 5,
  // Base port masks at rot = 0 in clockwise order: [Top, Right, Bottom, Left]
  basePorts: {
    M: [0, 0, 1, 0],
    C: [1, 0, 0, 0],
    I: [1, 0, 1, 0],
    L: [1, 1, 0, 0],
    T: [1, 1, 0, 1],
  },
  // 5x5 board definition (25 tiles, row-major)
  tiles: [
    // Row 0
    { type: 'M', initialRot: 0, locked: true, label: 'MAIN' },
    { type: 'L', initialRot: 3, locked: false },
    { type: 'T', initialRot: 0, locked: false },
    { type: 'I', initialRot: 0, locked: false },
    { type: 'L', initialRot: 0, locked: false },

    // Row 1
    { type: 'L', initialRot: 0, locked: false },
    { type: 'L', initialRot: 1, locked: false },
    { type: 'I', initialRot: 1, locked: false },
    { type: 'L', initialRot: 3, locked: false },
    { type: 'L', initialRot: 1, locked: false },

    // Row 2
    { type: 'L', initialRot: 3, locked: false },
    { type: 'I', initialRot: 0, locked: false },
    { type: 'L', initialRot: 1, locked: false },
    { type: 'L', initialRot: 2, locked: false },
    { type: 'L', initialRot: 0, locked: false },

    // Row 3
    { type: 'L', initialRot: 2, locked: false },
    { type: 'T', initialRot: 0, locked: false },
    { type: 'L', initialRot: 0, locked: false },
    { type: 'C', initialRot: 2, locked: true, label: 'C3', clientIndex: 3 },
    { type: 'I', initialRot: 1, locked: false },

    // Row 4
    { type: 'C', initialRot: 1, locked: true, label: 'C2', clientIndex: 2 },
    { type: 'L', initialRot: 1, locked: false },
    { type: 'L', initialRot: 2, locked: false },
    { type: 'L', initialRot: 1, locked: false },
    { type: 'C', initialRot: 0, locked: true, label: 'C1', clientIndex: 1 },
  ],
};
