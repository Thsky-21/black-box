/**
 * 03-laser-bounce — Puzzle Content & Grid Layout
 *
 * 7x7 optical grid (r: 0..6, c: 0..6).
 * Mirror rotations (0..3 clockwise):
 *  - rot 0: '/' facing NW (reflects Right->Up, Down->Left)
 *  - rot 1: '\' facing NE (reflects Down->Right, Left->Up)
 *  - rot 2: '/' facing SE (reflects Left->Down, Up->Right)
 *  - rot 3: '\' facing SW (reflects Up->Left, Right->Down)
 */

export const CONTENT = {
  subtitle:
    'Align the optical array to route the Laser Emitter beam around the firewall blocks and strike the Data Receiver inside the core.',
  badgeText: '🔦 OPTICS ARRAY — CLICK MIRRORS TO ROTATE · DRAG INVENTORY MIRRORS TO GRID',
  rules: [
    { icon: '🎯', html: '<strong>Objective:</strong> Bounce the glowing laser beam into the <strong>DATA RECEIVER</strong>.' },
    { icon: '🪞', html: '<strong>Mirrors:</strong> Only the bright <strong>teal edge</strong> reflects (90°). The dark backing absorbs the beam.' },
    { icon: '🔄', html: '<strong>Rotate &amp; Place:</strong> Click grid mirrors to rotate <strong>90° CW</strong>. Drag (or click) inventory mirrors onto empty cells.' },
    { icon: '🧱', html: '<strong>Shielding:</strong> Solid firewall blocks absorb beams and cannot hold mirrors.' },
  ],
  gridSize: 7,
  // Directions: 0=Up, 1=Right, 2=Down, 3=Left
  emitter: { r: 0, c: 0, dir: 1 },
  receiver: { r: 3, c: 3 },
  obstacles: [
    { r: 0, c: 6 },
    { r: 1, c: 1 },
    { r: 1, c: 2 },
    { r: 1, c: 3 },
    { r: 1, c: 4 },
    { r: 2, c: 4 },
    { r: 3, c: 2 },
    { r: 3, c: 4 },
    { r: 4, c: 3 },
    { r: 4, c: 4 },
    { r: 6, c: 5 },
  ],
  // Pre-placed rotatable mirrors (position locked, click to rotate)
  // (Made harder on 2026-11-25: the corner mount P1 at (0,5) was removed and became a 4th
  // inventory mirror, so the route is no longer given away. Still exactly one solution.)
  prePlacedMirrors: [
    { id: 'P2', r: 5, c: 1, initialRot: 3 },
  ],
  // Draggable mirrors starting in user inventory
  inventoryMirrors: [
    { id: 'M1', initialRot: 0 },
    { id: 'M2', initialRot: 0 },
    { id: 'M3', initialRot: 0 },
    { id: 'M4', initialRot: 0 },
  ],
};
