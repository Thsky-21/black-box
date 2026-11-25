// Puzzle data for Anagram Overload. Only what is on screen lives here: each
// word's category tag, its letters (already scrambled; the game reshuffles
// them again on first load), the delayed hint, the first letter (revealed
// late as help) and a hidden whisper line. The answers are in answers.js.
//
// The last word carries ONE decoy letter that is not part of the answer.

export const CONTENT = {
  subtitle: 'A power surge scrambled the labels on four parts of the lab. Rebuild each name from its letters before the next surge hits.',
  hintAfterMs: 25_000,
  firstLetterAfterMs: 60_000,
  words: [
    {
      n: 1,
      category: 'Fundamentals',
      letters: 'TICRUIC',
      hint: 'The complete loop a current needs. Break it anywhere and everything goes dark.',
      first: 'C',
      whisper: 'no loop, no flow.',
    },
    {
      n: 2,
      category: 'Passive component',
      letters: 'RTONUDIC',
      hint: 'A coil of wire that fights every change in current, storing energy in its magnetic field.',
      first: 'I',
      whisper: 'its unit is the henry, and it is not a capacitor.',
    },
    {
      n: 3,
      category: 'Signals & timing',
      letters: 'LCROSATILO',
      hint: 'It swings back and forth all by itself. A quartz one keeps your watch and your processor on time.',
      first: 'O',
      whisper: 'two Ls stand side by side in the middle.',
    },
    {
      n: 4,
      category: 'Digital logic',
      letters: 'EXPLARMULITE',
      decoy: true,
      hint: 'Many inputs share one output wire, and a few select lines decide whose turn it is to speak.',
      first: 'M',
      whisper: 'a stowaway rides in this word: the very first letter of the alphabet.',
    },
  ],
};
