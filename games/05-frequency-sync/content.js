/**
 * 05-frequency-sync — Puzzle Content & Oscilloscope Track Config
 *
 * Speeds are in percentage of track width per second (% / s).
 */

export const CONTENT = {
  subtitle:
    'Synchronize all three oscillating carrier channels by locking each Data Packet inside its center Sweet Spot bracket.',
  badgeText: '〰️ OSCILLOSCOPE REFLEX — CLICK "LOCK SIGNAL" OR PRESS SPACE',
  rules: [
    { icon: '🎯', html: '<strong>Objective:</strong> Freeze all <strong>3 Data Packets</strong> inside their glowing center Sweet Spot brackets.' },
    { icon: '⚡', html: '<strong>Progression:</strong> Channels lock sequentially from <strong>Top → Middle → Bottom</strong> as speed increases.' },
    { icon: '🚨', html: '<strong>Signal Drift:</strong> Missing the Sweet Spot flashes red and <strong>unlocks all channels</strong>.' },
    { icon: '⌨️', html: '<strong>Shortcut:</strong> Click <strong>LOCK SIGNAL</strong> or press <strong>Spacebar</strong> for precision timing.' },
  ],
  packetWidthPct: 7,
  tracks: [
    {
      id: 0,
      label: 'CH-01 · LOW BAND (MODERATE)',
      speed: 56,
      erratic: false,
      sweetSpotWidthPct: 22,
      initialCenterPct: 16,
      initialDir: 1,
      packetTone: 'teal',
    },
    {
      id: 1,
      label: 'CH-02 · MID BAND (FAST)',
      speed: 92,
      erratic: false,
      sweetSpotWidthPct: 18,
      initialCenterPct: 82,
      initialDir: -1,
      packetTone: 'purple',
    },
    {
      id: 2,
      label: 'CH-03 · HIGH BAND (ERRATIC)',
      speed: 118,
      erratic: true,
      erraticAmp: 0.48,
      erraticFreq: 5.4,
      sweetSpotWidthPct: 16,
      initialCenterPct: 28,
      initialDir: 1,
      packetTone: 'teal',
    },
  ],
};
