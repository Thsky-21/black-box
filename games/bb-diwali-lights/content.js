// Puzzle data for The Diwali Lights Box. Only the box's *behaviour* lives here
// (what players are meant to observe by unscrewing bulbs); the answer does not.

export const CONTENT = {
  subtitle: "Five bulbs, one battery, and wiring hidden under a sealed lid. Some bulbs are bosses. Some are best friends. Unscrew them and find out who's connected to whom.",
  // Shown in this order on the box (not the wiring order).
  bulbs: [
    { id: 'RED',    name: 'Red',    color: '#ff4757' },
    { id: 'GREEN',  name: 'Green',  color: '#2ecc71' },
    { id: 'BLUE',   name: 'Blue',   color: '#4da3ff' },
    { id: 'YELLOW', name: 'Yellow', color: '#f5c542' },
    { id: 'WHITE',  name: 'White',  color: '#f4f4ff' },
  ],
  // Glow level of every bulb (0 off, 1 dim, 2 medium, 3 bright), keyed by the
  // bulb that is unscrewed ('' = none). Real relative powers for identical bulbs.
  glow: {
    '':     { YELLOW: 3, BLUE: 2, RED: 1, GREEN: 1, WHITE: 1 },
    YELLOW: { YELLOW: 0, BLUE: 0, RED: 0, GREEN: 0, WHITE: 0 },
    BLUE:   { YELLOW: 2, BLUE: 0, RED: 2, GREEN: 1, WHITE: 1 },
    RED:    { YELLOW: 2, BLUE: 2, RED: 0, GREEN: 0, WHITE: 0 },
    GREEN:  { YELLOW: 3, BLUE: 2, RED: 1, GREEN: 0, WHITE: 1 },
    WHITE:  { YELLOW: 3, BLUE: 2, RED: 1, GREEN: 1, WHITE: 0 },
  },
};

/**
 * Canonical answer string from the 5 sockets (index 0 = socket 1).
 * Socket 1 (main wire), socket 2 (top branch), socket 3 (bottom branch, before the split),
 * then sockets 4 and 5 (the two parallel sub-branches, interchangeable, so sorted).
 */
export function wiringValue(place) {
  const pair = (a, b) => [a, b].sort().join(',');
  return `${place[0]}|${place[1]}|${place[2]}|${pair(place[3], place[4])}`;
}
