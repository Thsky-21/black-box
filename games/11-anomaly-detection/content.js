/**
 * 11-anomaly-detection — Puzzle Content & Grid Configuration
 */

export const CONTENT = {
  subtitle:
    'Scan the 8×8 hexadecimal terminal matrix and isolate the single corrupted Anomaly node exhibiting subtle signal drift.',
  badgeText: '👁️ PACKET INSPECTOR — 3 FALSE CLICKS IN A ROW TRIGGER A 15s LOCK',
  rules: [
    { icon: '🎯', html: '<strong>Objective:</strong> Locate and click the <strong>single corrupted node</strong> hidden among 63 healthy nodes.' },
    { icon: '🔍', html: '<strong>Telemetry Clue:</strong> Look closely for subtle <strong>dimming and angular drift</strong> in one cell.' },
    { icon: '🚨', html: '<strong>Penalty:</strong> Clicking a healthy node flashes red. <strong>3 wrong clicks in a row</strong> lock the matrix for <strong>15 seconds</strong>.' },
    { icon: '✅', html: '<strong>Purge:</strong> Isolate the anomaly to clear the sector.' },
  ],
  gridSize: 8,
  anomalyIndex: 43, // Row 6, Column 4 (0-indexed: r=5, c=3)
  penaltyMs: 15000,
  maxWrongStreak: 3,
  nodeLabel: '0xAF',
};
