/**
 * 14-sonar-ping — Puzzle Content & 13x13 Maze Layout
 *
 * Cell values:
 *   0 = open path
 *   1 = wall (hidden until pinged)
 *   2 = exit portal (hidden until pinged)
 */

export const CONTENT = {
  subtitle:
    'Navigate the pitch-black data labyrinth using echolocation. Emit Sonar Pings to briefly reveal walls and the green Exit within a 4-cell radius.',
  badgeText: '📡 BLIND ECHOLOCATION — WASD / ARROWS TO MOVE · SPACE / PING TO SCAN',
  rules: [
    { icon: '🧭', html: '<strong>Move:</strong> Use <strong>Arrow Keys</strong>, <strong>WASD</strong>, or the on-screen D-Pad to move the glowing teal node.' },
    { icon: '📡', html: '<strong>Sonar Ping:</strong> Press <strong>Spacebar</strong> or click <strong>PING</strong> to illuminate walls &amp; Exit within 4 cells for <strong>1.5s</strong>.' },
    { icon: '🧱', html: '<strong>Collision:</strong> Hitting a hidden wall bounces you back with a red alert flash.' },
    { icon: '🏆', html: '<strong>Efficiency:</strong> Reach the hidden green Exit using as few Pings as possible.' },
  ],
  start: { x: 1, y: 1 },
  pingRadius: 3.8,
  pingDurationMs: 1500,
  maze: [
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 1],
    [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1],
    [1, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1],
    [1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1],
    [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1],
    [1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1],
    [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1],
    [1, 0, 1, 1, 1, 1, 1, 0, 1, 0, 1, 0, 1],
    [1, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1],
    [1, 0, 1, 0, 1, 1, 1, 1, 1, 0, 1, 0, 1],
    [1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 2, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  ],
};
