/**
 * 13-gravity-node — Puzzle Content & 2D Orbital Physics Configuration
 */

export const CONTENT = {
  subtitle:
    'Position the 3 Gravity Wells in deep data-space to bend the trajectory of the Data Packet around the Firewall and into the green Receiver.',
  badgeText: '🕳️ ORBITAL SLINGSHOT — DRAG GRAVITY WELLS THEN FIRE PACKET',
  rules: [
    { icon: '🎯', html: '<strong>Objective:</strong> Curve the glowing packet from the bottom <strong>Emitter</strong> into the top <strong>Receiver</strong>.' },
    { icon: '🕳️', html: '<strong>Gravity Wells:</strong> Drag the 3 purple black holes while idle to sculpt the gravitational field.' },
    { icon: '🧱', html: '<strong>Hazards:</strong> Avoid the red <strong>Firewall</strong>, black hole cores, and canvas boundaries.' },
    { icon: '🚀', html: '<strong>Launch:</strong> Click <strong>FIRE PACKET</strong> to test your trajectory.' },
  ],
  canvas: {
    width: 600,
    height: 460,
  },
  emitter: {
    x: 300,
    y: 425,
    radius: 12,
  },
  receiver: {
    x: 300,
    y: 42,
    radius: 26,
  },
  firewall: {
    x: 225,
    y: 215,
    width: 150,
    height: 20,
  },
  physics: {
    gravity: 4200000,
    softening: 55,
    launchVx: 0,
    launchVy: -150,
    packetRadius: 6,
    wellCoreRadius: 15,
    wellDragRadius: 28,
    fixedStep: 1 / 60,
  },
  initialWells: [
    { id: 'w1', label: 'W1', x: 105, y: 340 },
    { id: 'w2', label: 'W2', x: 495, y: 230 },
    { id: 'w3', label: 'W3', x: 105, y: 105 },
  ],
};
