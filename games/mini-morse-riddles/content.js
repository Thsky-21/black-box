// Puzzle data for The Riddle Wire. Only what the player sees on screen lives here
// (poems, Morse signals, the Morse key). The accepted answers are in answers.js,
// which is server-only.

export const CONTENT = {
  badge: '⚡ The page is listening. Look closer.',
  subtitle: 'Six everyday devices are hiding in these verses. Each card also crackles with a short signal of dots and dashes. Name the device to silence its card.',
  riddles: [
    {
      n: 1,
      lines: [
        "I'm a rod on your rooftop, your car and your phone,",
        'I listen to skies in a voiceless tone.',
        'The waves that fly past you are something I see,',
        "So the radio's music can travel to thee.",
      ],
      morse: '.- -. - . -. -. .-',
    },
    {
      n: 2,
      lines: [
        'The singer will hold me up close to her face,',
        'I hear every whisper that drifts through the space.',
        'Your voice reaches me as a tremble of air,',
        'I send it on down as a current from there.',
      ],
      morse: '-- .. -.-.',
    },
    {
      n: 3,
      lines: [
        'I pin up your notes and your photos with ease,',
        'I gather the paperclips spilled on your knees.',
        'One end of me North and the other one South:',
        "Flip one of us over and we'll push ourselves out.",
      ],
      morse: '..-. .-. .. -.. --. .',
      hidden: 'not every signal spells its answer. some only point the way.',
    },
    {
      n: 4,
      lines: [
        'I feel the heat rising, I notice the light,',
        'I catch someone moving at three in the night.',
        "I never do anything, I only tell;",
        'The chip makes the choice when I ring it a bell.',
      ],
      morse: '... . -. ... --- .-.',
    },
    {
      n: 5,
      lines: [
        'A paper cone shivers, it never stands still,',
        'It pushes the air with a rhythm and thrill.',
        'Feed me a signal, a weak little thrum,',
        "And I'll turn it to music, to bass and to drum.",
      ],
      morse: '... .--. -.- .-.',
    },
    {
      n: 6,
      lines: [
        'A whisper of current is all that I need',
        'To let a much heavier circuit proceed.',
        'You hear me go click when I pass on the cue,',
        'Like runners who hand something over to you.',
      ],
      morse: '-... .- - --- -.',
    },
  ],
  // International Morse code, shown in the hidden key modal.
  morseKey: {
    A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..',
    J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.',
    S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
  },
};
