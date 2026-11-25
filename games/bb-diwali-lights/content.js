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
    '':     { RED: 3, WHITE: 3, GREEN: 2, BLUE: 1, YELLOW: 1 },
    RED:    { RED: 0, WHITE: 0, GREEN: 0, BLUE: 0, YELLOW: 0 },
    WHITE:  { RED: 0, WHITE: 0, GREEN: 0, BLUE: 0, YELLOW: 0 },
    GREEN:  { RED: 2, WHITE: 2, GREEN: 0, BLUE: 2, YELLOW: 2 },
    BLUE:   { RED: 3, WHITE: 3, GREEN: 3, BLUE: 0, YELLOW: 0 },
    YELLOW: { RED: 3, WHITE: 3, GREEN: 3, BLUE: 0, YELLOW: 0 },
  },
};

/**
 * Canonical answer string from the 5 sockets (index 0 = socket 1).
 * Sockets 1 and 5 (main wire) are sorted, socket 2 alone, sockets 3 and 4 (same branch) sorted.
 */
export function wiringValue(place) {
  const pair = (a, b) => [a, b].sort().join(',');
  return `${pair(place[0], place[4])}|${place[1]}|${pair(place[2], place[3])}`;
}
