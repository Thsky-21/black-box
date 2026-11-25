// Puzzle data for Signal Decode. Only what is on screen lives here: the LED
// rows exactly as displayed (1 = lit), their labels, and which rows carry a
// bar over the label (active-low: shown inverted). The answer is in answers.js.

export const CONTENT = {
  subtitleBefore: 'Six rows of light are ',
  secretWord: 'transmitting',
  subtitleAfter: ' one word from a captured machine. Read the lights, recover the letters, and name the word.',
  rows: [
    { label: 'R4', bits: '01010000' },
    { label: 'R1', bits: '10110111', bar: true },
    { label: 'R6', bits: '01010010' },
    { label: 'R2', bits: '01001001' },
    { label: 'R5', bits: '10111100', bar: true },
    { label: 'R3', bits: '01000101' },
  ],
  hidden: {
    binary: 'i speak in only two: lit or dark. eight of me make one letter’s mark.',
    activeLow: 'a bar above a name means that row speaks backwards: lit is 0, dark is 1.',
    order: 'labels lie. the true order lies in meaning.',
  },
};

/** The ASCII table shown in the hidden modal: A=65 … Z=90 with 8-bit binary. */
export function asciiTable() {
  const out = [];
  for (let c = 65; c <= 90; c++) out.push({ ch: String.fromCharCode(c), dec: c, bin: c.toString(2).padStart(8, '0') });
  return out;
}
