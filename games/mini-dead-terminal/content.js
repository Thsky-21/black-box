// Puzzle data for The Dead Terminal. Everything here is printed on screen
// anyway (the dumps ARE the puzzle). The password itself is not stored here;
// the server judges it (answers.js → server/answers/mini-dead-terminal.ts).

export const CONTENT = {
  subtitle: 'An archive machine from the lab basement. Its operator logged out in a hurry decades ago, and it has been locked ever since. The old processor cores inside still answer if you know how to ask.',

  badge: '⚠️ Read every line. This terminal knows more than it lists.',

  rules: [
    ['🎯', 'Type commands into the terminal (or click the chips) to <strong>probe</strong> its processor cores. Start with <strong>help</strong>.'],
    ['🧩', 'Each probe dumps a log hiding a <strong>password fragment</strong> in square brackets. Careful: <strong>not every bracket is a fragment</strong>.'],
    ['🔢', 'Fragments don\'t arrive in order. Work out <strong>where each one belongs</strong>.'],
    ['🔐', 'Type <strong>unlock &lt;password&gt;</strong> at any time. A password field also opens after 5 probes.'],
    ['🚨', '<strong>3 wrong passwords</strong> in a row lock the terminal for a short while.'],
    ['⌨️', '<strong>↑ / ↓</strong> recall earlier commands.'],
  ],

  title: 'DEADTERM v0.9 — ARCHIVE NODE 7',
  prompt: 'guest@deadterm:~$',

  // Typed out on first load (box is drawn around `bannerBox`).
  bannerBox: [
    'DEADTERM v0.9  ·  ARCHIVE NODE 7',
    'STATUS: LOCKED  ·  operator session expired',
  ],
  bannerLines: [
    'Six fragments guard the key. Each one knows its place.',
    'A fragment that fails its check is lying.',
    "Type 'help' to list known commands.",
  ],

  hiddenHint: 'help forgets the oldest core. the oldest core still answers to its number.',

  // Probes listed in `help` (order of the chips).
  listed: ['z80', '6502', '8086', '68000', 'sparc'],
  hidden: '4004',
  aliases: {
    z80: 'z80', 'zilog': 'z80',
    '6502': '6502', 'mos6502': '6502',
    '8086': '8086', 'i8086': '8086',
    '68000': '68000', '68k': '68000', 'm68k': '68000',
    sparc: 'sparc',
    '4004': '4004', 'i4004': '4004', 'intel4004': '4004',
  },

  // Log dumps. Kind: 'hd' = header, 'dim' = comment, '' = normal.
  dumps: {
    z80: [
      ['hd', '> attaching probe to Z80 @ 4.00 MHz ...'],
      ['', 'bus check ......................... [OK]'],
      ['', 'registers  AF=01B0 BC=0013 DE=00D8 HL=014D'],
      ['', 'interrupt mode .................... [2]'],
      ['', 'refresh counter R=7F'],
      ['', 'mem 0x0000-0x3FFF  ROM ............ [RO]'],
      ['', 'mem 0x4000-0xFFFF  RAM  sum=0xA41C'],
      ['', 'keyseg  seg 2/6  frag=[A]  crc=FAIL  (bit-rot @ 0x51E2)'],
      ['', 'stack pointer drift ............... [WARN]'],
      ['', 'keyseg  seg 4/6  frag=[F]  crc=PASS'],
      ['', 'halt line released'],
      ['dim', 'probe detached.'],
    ],
    '6502': [
      ['hd', '> attaching probe to 6502 @ 1.02 MHz ...'],
      ['', 'reset vector $FFFC -> $E000 ....... [OK]'],
      ['', 'A=00 X=FF Y=3C  P=nv-bdIzc'],
      ['', 'zero page scan: 256 bytes, 3 hot'],
      ['', 'decimal mode flag ................. [D]'],
      ['', 'keyseg  seg 2/6  frag=[U]  crc=PASS'],
      ['', 'page-crossing penalty: +1 cycle'],
      ['', 'keyseg  seg 5/6  frag=[I]  crc=FAIL  (sector unreadable)'],
      ['', 'IRQ line .......................... [HIGH]'],
      ['', 'NMI count: 0'],
      ['', 'stack page $0100 nominal'],
      ['dim', 'probe detached.'],
    ],
    '8086': [
      ['hd', '> attaching probe to 8086 @ 4.77 MHz ...'],
      ['', 'segments CS=F000 DS=0040 SS=0030 ES=B800'],
      ['', 'prefetch queue 6 bytes ............ [OK]'],
      ['', 'A20 gate .......................... [OFF]'],
      ['', 'boot drive [C] not found, falling back to [A]'],
      ['', 'keyseg  seg 1/6  frag=[M]  crc=FAIL'],
      ['', 'int 10h video mode ................ [3]'],
      ['', 'keyseg  seg 6/6  frag=[R]  crc=PASS'],
      ['', 'math coprocessor 8087 ............. [ABSENT]'],
      ['dim', 'probe detached.'],
    ],
    '68000': [
      ['hd', '> attaching probe to 68000 @ 8.00 MHz ...'],
      ['', 'supervisor mode ................... [S]'],
      ['', 'D0-D7 cleared, A7=00FFFFFE'],
      ['', 'vector table 0x000-0x3FF .......... [OK]'],
      ['', 'keyseg  seg 3/6  frag=[F]  crc=PASS'],
      ['', 'address error traps ............... [2]'],
      ['dim', '# note: core 4004 was unlinked from the help index.'],
      ['dim', '#       it still answers if you call it by number.'],
      ['', 'keyseg  seg 4/6  frag=[U]  crc=FAIL  (parity mismatch)'],
      ['', 'bus arbitration ................... [OK]'],
      ['dim', 'probe detached.'],
    ],
    sparc: [
      ['hd', '> attaching probe to SPARC @ 25 MHz ...'],
      ['', 'register windows 8 x 24 ........... [OK]'],
      ['', 'window overflow trap .............. [WARN]'],
      ['', 'keyseg  seg 6/6  frag=[O]  crc=FAIL'],
      ['', 'byte order: big-endian'],
      ['', 'keyseg  seg 5/6  frag=[E]  crc=PASS'],
      ['', 'FPU queue ......................... [Q]'],
      ['', 'branch delay slot executed'],
      ['', 'cache line 32 bytes ............... [ON]'],
      ['dim', 'probe detached.'],
    ],
    '4004': [
      ['hd', '> attaching probe to 4004 @ 740 kHz ...'],
      ['', 'ancient core responding ........... [YES]'],
      ['', '4-bit accumulator ................. [0xF]'],
      ['', '46 instructions, 2300 transistors'],
      ['', 'ROM 4001 .......................... [OK]'],
      ['', 'keyseg  seg 3/6  frag=[A]  crc=FAIL'],
      ['', 'keyseg  seg 1/6  frag=[B]  crc=PASS'],
      ['dim', '# "I was the first of them. Put the pieces in their places and say the word."'],
      ['dim', 'probe detached.'],
    ],
  },

  help: [
    ['hd', 'KNOWN COMMANDS'],
    ['', '  probes : z80  6502  8086  68000  sparc'],
    ['', '  tools  : ls  cat <file>  whoami  history  clear'],
    ['', '  access : unlock <password>'],
    ['dim', '  (probe chips are now below the terminal)'],
  ],

  ls: [
    ['', 'drwx  cores/'],
    ['', '-rw-  README.txt'],
    ['', '-rw-  .last_session'],
    ['', 'cores/:  z80.core  6502.core  8086.core  68000.core  sparc.core  4004.core*'],
    ['dim', '* unindexed'],
  ],

  files: {
    'readme.txt': [
      ['', 'ARCHIVE NODE 7 — operator notes'],
      ['', '  - the key is split into numbered segments.'],
      ['', '  - a bracket is not a key. a segment is.'],
      ['', '  - checksums do not lie. corrupted segments do.'],
    ],
    '.last_session': [
      ['', 'user: root   logout: 1987-03-14 23:58'],
      ['', 'last probe before logout: 4004'],
    ],
  },

  whoami: [
    ['', 'guest  (uid 1007)  clearance: NONE'],
    ['dim', 'last operator: root. they left in a hurry.'],
  ],

  history: [
    ['dim', '-- previous session (root, 1987-03-14) --'],
    ['', '    1  help'],
    ['', '    2  z80'],
    ['', '    3  unlock ******'],
    ['', '    4  4004'],
    ['', '    5  logout'],
  ],

  sudo: [
    ['err', 'guest is not in the sudoers file. This incident will be reported.'],
    ['dim', '(to nobody. everyone left in 1987.)'],
  ],

  errors: [
    'bash: {c}: command not found',
    'ERR 0x1F: opcode "{c}" not recognised',
    'segfault at 0x0000DEAD (core dumped... it was already dead)',
    '{c}? the archive does not remember that.',
    'parity error on input line. signal lost.',
    'stack overflow while parsing "{c}" (recovering...)',
  ],
};
