# mini-morse-riddles — The Riddle Wire

**What it is:** six riddle cards. Each has a 4-line poem about an everyday electronic device and a glowing Morse "signal" as a second clue. Each card has its own input and Submit; a solved card turns green. Win = all six named. Modelled on reference CP7, with our own content.

**Kind:** mini (50 pts). Any checkpoint; suggested checkpoint 2 or 3.

**Answer keys** (all `text`, arrays = synonyms/plurals):
| key | Morse decodes to | answer |
|---|---|---|
| `riddle-1` | ANTENNA (full word) | ANTENNA / ANTENNAS / ANTENNAE / AERIAL |
| `riddle-2` | MIC (shorthand) | MICROPHONE / MICROPHONES / MIC / MIKE |
| `riddle-3` | FRIDGE (pointer, not the answer) | MAGNET / MAGNETS / BAR MAGNET / ELECTROMAGNET |
| `riddle-4` | SENSOR (full word) | SENSOR / SENSORS |
| `riddle-5` | SPKR (shorthand) | SPEAKER / SPEAKERS / LOUDSPEAKER |
| `riddle-6` | BATON (pointer: relay race) | RELAY / RELAYS |

**`ctx.progress` stores:** `{ solved: [riddle numbers], typed: {n: text shown in the solved input}, streak: {n: wrong-in-a-row}, locks: {n: lock-until ms} }`.

**Penalties/timers:** 5 wrong in a row on one card jams that card for 15 s (mirrors the server's text cooldown). Other cards stay playable.

**Hidden hints:**
- The amber badge "⚡ The page is listening. Look closer." is clickable and opens the Morse key.
- Card 3 has a `bb-hidden-hint` line (hover/select): "not every signal spells its answer. some only point the way."
- After 3 wrong on a card, an amber nudge says the page may have a key for the dots and dashes.

**Requests for Akash:** register `mini-morse-riddles` in `server/games.ts` (answers in `server/answers/mini-morse-riddles.ts`), in `lib/registry.ts`, and in the client game map.
