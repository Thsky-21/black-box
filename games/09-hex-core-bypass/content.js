/**
 * 09-hex-core-bypass — Puzzle Content & Honeycomb Cluster Definitions
 *
 * Edge indices (0..5 clockwise from upper-right):
 *   0 = Upper-Right, 1 = Right, 2 = Lower-Right,
 *   3 = Lower-Left, 4 = Left, 5 = Upper-Left
 *
 * Cluster layout indices:
 *   0 = Center, 1 = Upper-Left, 2 = Upper-Right,
 *   3 = Left, 4 = Right, 5 = Lower-Left, 6 = Lower-Right
 */

export const CONTENT = {
  subtitle:
    'Realign the 7-cell honeycomb circuit core. Rotate each hexagonal node 60° clockwise until every teal conduit links cleanly across shared edges with zero open ends.',
  badgeText: '⬡ HEX-CORE BYPASS — CLICK HEXAGONS TO ROTATE 60° CLOCKWISE',
  rules: [
    { icon: '🎯', html: '<strong>Objective:</strong> Connect every circuit wire across shared edges to form a <strong>closed 7-hex cluster</strong>.' },
    { icon: '🔄', html: '<strong>Rotate:</strong> Click any hexagon to spin it <strong>60° clockwise</strong>.' },
    { icon: '🚫', html: '<strong>No Loose Ends:</strong> Outer perimeter edges must stay empty — every wire must terminate on a neighbor wire.' },
    { icon: '⚡', html: '<strong>Bypass:</strong> When all 7 nodes lock into alignment, the core pulses active.' },
  ],
  // Adjacency pairs: [hexA, edgeA, hexB, edgeB]
  adjacencies: [
    [0, 5, 1, 2],
    [0, 0, 2, 3],
    [0, 4, 3, 1],
    [0, 1, 4, 4],
    [0, 3, 5, 0],
    [0, 2, 6, 5],
    [1, 1, 2, 4],
    [1, 3, 3, 0],
    [2, 2, 4, 5],
    [3, 2, 5, 5],
    [4, 3, 6, 0],
    [5, 1, 6, 4],
  ],
  tiles: [
    { id: 0, label: 'CORE', cx: 166, cy: 158, baseWires: [0, 2, 4, 5], initialAngle: 0 },
    { id: 1, label: 'H1', cx: 111, cy: 63, baseWires: [0, 4, 5], initialAngle: 60 },
    { id: 2, label: 'H2', cx: 221, cy: 63, baseWires: [0, 5], initialAngle: 120 },
    { id: 3, label: 'H3', cx: 56, cy: 158, baseWires: [0, 4], initialAngle: 240 },
    { id: 4, label: 'H4', cx: 276, cy: 158, baseWires: [4, 5], initialAngle: 180 },
    { id: 5, label: 'H5', cx: 111, cy: 253, baseWires: [0, 4, 5], initialAngle: 300 },
    { id: 6, label: 'H6', cx: 221, cy: 253, baseWires: [1, 3], initialAngle: 0 },
  ],
};
