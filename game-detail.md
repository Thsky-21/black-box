# Mini games: details and solutions

> **Contains every answer. Keep this file private; never show it on a player screen.**
> Last updated 2026-11-25. Covers the five mini games built so far. The three Black Box games are described in `games/BLACKBOX_GAMES_DESIGN.md`.

Each mini game is worth **50 points**. Each is modelled on a game from the reference site (`BLACKBOX_ROUND2_REFERENCE.md`) but uses our own content, plus extra twists so teams spend more time on it. Every answer is checked on the server (`server/answers/<id>.ts`); the browser never decides whether an answer is right.

## Overview

| # | Game id | Title | Based on (reference) | Est. time | Checkpoint slot | Answer |
|---|---|---|---|---|---|---|
| 1 | `mini-circuit-match` | Circuit ↔ Real World | CP1 memory match | ~5 min | CP1 · Game 1 | 9 card pairs |
| 2 | `mini-led-echo` | LED Echo | CP4 LED sequence | ~4 min | CP1 · Game 2 | 3 colour sequences |
| 3 | `mini-morse-riddles` | The Riddle Wire | CP7 Morse riddles | ~5 min | CP1 · Game 3 | 6 device names |
| 4 | `mini-signal-decode` | Signal Decode | CP8 binary LEDs | ~5 min | CP1 · Game 4 | **CIPHER** |
| 5 | `mini-dead-terminal` | The Dead Terminal | CP5 forbidden terminal | ~5 min | CP2 · Game 1 | **BUFFER** |

The slot order is set in `lib/registry.ts`. CP1 is these four, then `bb-sealed-gates`. CP2 starts with `mini-dead-terminal`. The 7 other mini-game slots still use the `demo-mini` placeholder (answer `BLACKBOX`).

**Penalties everywhere:** besides each game's own penalties, the server rejects text and sequence answers for **15 s after 5 wrong in a row** on the same answer key. During that time every check fails, even a correct one. Card pairs have no server lockout.

---

## 1. Circuit ↔ Real World (`mini-circuit-match`)

**What it is:** a memory game with 18 cards (9 pairs). Purple **⚡ CIRCUIT** cards describe an electronic behaviour. Teal **🌐 SYSTEM** cards name an everyday device that works that way. Each turn the team flips one purple card and one teal card, and the server says whether they pair.

**How it plays**
1. Cards deal in face-up. A "👀 Study the cards!" banner counts down 3-2-1, and the team gets **4 seconds** to memorise the board.
2. The cards flip face-down, fly to the centre and shuffle. **All face-down cards look the same**, so teams must also remember which colour sits where. (The reference shows the colour on the back; we don't.)
3. A matched pair stays face-up with a green glow. A wrong pair pulses red and flips back.
4. Stat chips: Matched / Wrong streak / Remaining. Win = all 9 pairs.

**Tricks that cost time**
- **Look-alike cards:** two 🚗 car cards, three "turns off later" behaviours, three sensor behaviours and two light-sequence behaviours. Teams have to read each card closely.
- **3 wrong pairs in a row → 15 s cooldown, and every unmatched card is reshuffled** to a new position, so what the team memorised is lost. The instructions only say "The board doesn't like guessers".
- Two cards of the same colour → amber warning and both flip back (no penalty, but it wastes time).
- The 4-second preview happens **only once**. A refresh does not show the cards again.

**Hidden hint:** a line under the board, visible only on hover or text selection: "two teal cards ride in the same car · only one of them fades away · the other one listens for walls" (tells the two car cards apart).

**Solution**

| Circuit card | Matching system |
|---|---|
| A countdown runs; at zero the LED goes OFF and a buzzer beeps 3 times | Microwave oven reheating your lunch |
| LED ON while input is HIGH; when the input drops it dims slowly | A car's cabin light after you shut the door |
| Each pulse restarts a 60 s timer; OFF only after 60 s with no pulse | Office corridor light that goes off a minute after the last person passes |
| Hold the button: one pulse, a short pause, then rapid pulses | Holding down a letter key on a keyboard |
| LED blinks every 40 s; a tone sounds non-stop past a limit | Smoke alarm on a hostel ceiling |
| ON below 40, OFF above 60, keeps its state in between | Geyser (water heater) thermostat |
| Beeps come faster as the distance shrinks | A car's reversing (parking) sensor |
| Three LEDs light one at a time, fixed order, different lengths of time | Traffic signal at a busy junction |
| Many identical LEDs light one after another at equal speed | Diwali serial lights on a balcony |

**Answer key:** `pair`, type `pairs`. Card ids are scrambled (`k1`…`k18`), so the ids reveal nothing.

---

## 2. LED Echo (`mini-led-echo`)

**What it is:** a "Simon"-style memory game. A 2×2 board of glossy LEDs (red and green on top, blue and yellow below) flashes a sequence, and the team taps it back. The board submits automatically when the last step is entered.

**How it plays**
- 3 levels: **6, 8 and 10 steps** (650 ms per flash, 450 ms on level 3).
- Buttons are locked while the sequence plays, and until it has been watched once in that level.
- Small dots show how many presses have been entered. A **Clear** button restarts the current entry.

**Tricks that cost time**
- **Level 2 "runs through a mirror pinned at the very centre of the board".** Each flash must be answered with the **diagonally opposite** LED: red↔yellow, green↔blue.
- **Level 3 "is an echo: the last signal returns first".** The sequence must be entered **backwards**.
- The first playback in each level is free. **Every replay costs a 3 s wait.**
- Wrong entry → the panel shakes, then a **5 s lockout**. 5 wrong in a row on one level → 15 s "signal jammed" lockout.

**Hidden hints:** a line under the dots, visible only on hover or text selection. Level 1: "what you see is what you send". Level 2: "a point mirror sends every corner to the one farthest away". Level 3: "first in, last out".

**Solution**

| Level | Board flashes | Team must press |
|---|---|---|
| 1 | red, blue, yellow, green, blue, red | the same: red, blue, yellow, green, blue, red |
| 2 (mirror) | green, red, yellow, yellow, blue, red, green, blue | blue, yellow, red, red, green, yellow, blue, green |
| 3 (reverse) | yellow, green, red, blue, blue, yellow, red, green, yellow, blue | blue, yellow, green, red, yellow, blue, blue, red, green, yellow |

**Answer keys:** `level-1`, `level-2`, `level-3`, type `exact` (the array of colours pressed).

---

## 3. The Riddle Wire (`mini-morse-riddles`)

**What it is:** six riddle cards. Each has a 4-line poem about an everyday device and a glowing Morse-code "signal" as a second clue. Each card has its own answer box; a solved card turns green. Win = all six named.

**Tricks that cost time**
- **The Morse clue is not always the answer.** Sometimes it is the full word, sometimes a short form (MIC, SPKR), and sometimes a word that only **points** to the answer (FRIDGE → magnet, BATON → relay race).
- **The Morse key is hidden.** The amber badge "⚡ The page is listening. Look closer." is clickable and opens it. Nothing on the page says so.
- 5 wrong in a row on one card jams **that card** for 15 s; the other cards stay playable.

**Hidden hints**
- The amber badge opens the Morse key (see above).
- Card 3 has a line visible only on hover or text selection: "not every signal spells its answer. some only point the way."
- After 3 wrong answers on a card, an amber nudge says the page may hold a key for the dots and dashes.

**Solution**

| Card | Poem is about | Morse spells | Accepted answers |
|---|---|---|---|
| 1 | rooftop / car / phone rod that catches waves | ANTENNA | ANTENNA, ANTENNAS, ANTENNAE, AERIAL |
| 2 | held close to a singer's face | MIC | MICROPHONE, MICROPHONES, MIC, MIKE |
| 3 | pins notes, has a North and South end | FRIDGE (a pointer) | MAGNET, MAGNETS, BAR MAGNET, ELECTROMAGNET |
| 4 | notices heat, light and movement, only tells | SENSOR | SENSOR, SENSORS |
| 5 | a shivering paper cone that turns a signal into music | SPKR | SPEAKER, SPEAKERS, LOUDSPEAKER |
| 6 | small current switches a big one | BATON (relay race) | RELAY, RELAYS |

**Answer keys:** `riddle-1` … `riddle-6`, text. Answers are not case-sensitive and extra spaces are ignored.

---

## 4. Signal Decode (`mini-signal-decode`)

**What it is:** a glass panel with **6 rows × 8 LEDs**. Each row is one capital letter in 8-bit binary (lit = 1), using ASCII codes (A = 65 … Z = 90). The six letters are scrambled; the team decodes them and unscrambles the word.

**Tricks that cost time**
- **Two rows are inverted.** The rows labelled R̄1 and R̄5 have a bar over their (amber) label, meaning "active-low": every LED is the opposite of the real bit. Read without flipping, these rows give numbers above 127, which are not letters. That is the clue that something is off.
- **Row labels are a red herring.** The rows are shown in the order R4, R̄1, R6, R2, R̄5, R3. Sorting by label gives HIEPCR, which leads nowhere.
- **The ASCII table is hidden.** The word "transmitting" in the subtitle is secretly clickable (the cursor doesn't change) and opens an A–Z table with decimal and binary values. The instructions only say "there is more on this page than meets the eye".
- After 3 wrong answers, an amber nudge says hidden help exists. 5 wrong in a row → 15 s lockout.

**Hidden hints** (visible only on hover or text selection)
- Under the subtitle: a riddle about binary ("i speak in only two: lit or dark…").
- Under the panel: a bar over a row name means the row is inverted (active-low).
- Under the input: "labels lie. the true order lies in meaning."

**Solution**

| Row as shown | LEDs | After flipping | Letter |
|---|---|---|---|
| R4 | `01010000` | — | P |
| R̄1 | `10110111` | `01001000` | H |
| R6 | `01010010` | — | R |
| R2 | `01001001` | — | I |
| R̄5 | `10111100` | `01000011` | C |
| R3 | `01000101` | — | E |

P H R I C E → **CIPHER** (CYPHER is also accepted).

**Answer key:** `word`, text.

---

## 5. The Dead Terminal (`mini-dead-terminal`)

**What it is:** an old green-screen "hacker" terminal (scanlines, glow, blinking cursor) that is locked. Teams type commands to probe old processor cores. Each probe prints a log that hides one letter of a 6-letter password.

**How it plays**
- `help` lists five probe commands, named after old processors: `z80`, `6502`, `8086`, `68000`, `sparc`. They also appear as clickable chips under the terminal.
- Each probe prints a log of 9–12 lines. A progress bar shows `SYSTEM PROBES n / 6`.
- The password is entered with `unlock <password>` at any time, or in a password box that opens after 5 probes.
- Other commands to explore: `ls`, `cat <file>`, `history`, `whoami`, `clear`, `sudo` (cheeky refusal), `reboot`/`exit` (denied). ↑/↓ recalls earlier commands. Unknown commands print an error and the screen glitches.

**Tricks that cost time**
- **Most brackets are decoys.** Logs are full of `[OK]`, `[2]`, `[WARN]`, `[D]` and so on. Each log has **two** lines like `keyseg seg 4/6 frag=[F] crc=PASS`. Only the fragment with **`crc=PASS`** is real; the `crc=FAIL` one is a decoy. The banner hints: "A fragment that fails its check is lying."
- **Letters come out of order.** `seg n/6` gives each letter's position in the password ("Each one knows its place").
- **A sixth core is hidden.** `4004` is not in `help`, and it holds **letter 1**. Without it a team sees `_UFFER`, which could be BUFFER, SUFFER, PUFFER or DUFFER. Wrong guesses cost them.
- 3 wrong passwords in a row → **20 s lockout**.

**Where the hidden `4004` core is mentioned**
- A comment in the `68000` log.
- `ls` lists `4004.core*` as "unindexed".
- `history` shows the previous operator ran `4004`.
- `cat .last_session` names it.
- A line under the terminal, visible only on hover or text selection: "help forgets the oldest core…".

**Solution**

| Letter position | Letter | Comes from |
|---|---|---|
| 1 | B | `4004` (hidden) |
| 2 | U | `6502` |
| 3 | F | `68000` |
| 4 | F | `z80` |
| 5 | E | `sparc` |
| 6 | R | `8086` |

Password: **BUFFER**. Fastest path: `help`, run the five probes, `4004`, then `unlock buffer`.

**Answer key:** `password`, text.

---

## Files

Each game lives in `games/<id>/`:

| File | Contents |
|---|---|
| `index.js` | The game |
| `game.css` | Its styles |
| `content.js` | What appears on screen |
| `answers.js` | Answers, used only by the local preview |
| `README.md` | Notes for whoever integrates it |
| `preview.html` | Plays the game on its own |

The real answers are in `server/answers/<id>.ts`. They are registered in `server/games.ts`.

**Play one game on its own:** run `python -m http.server 8000` from the repo root, then open `http://localhost:8000/games/<id>/preview.html`. The **Reset progress** button starts the game again.

## Status and open points

- All five games were played to the end in their preview pages. Wrong answers, penalties and resuming after a refresh all worked, and there were no console errors. Type check and lint pass.
- **Not tested yet:** the hidden ASCII table in Signal Decode, and how the games look on narrow screens.
- **Completion is reported again after a refresh.** If a team refreshes after finishing a game, the game reports completion a second time. The play flow (not built yet) must ignore that.
- **LED colours outside the theme:** LED Echo uses a blue (`#3d8bff`) and a yellow (`#ffd32a`) for its LEDs only.
- **Answers can be read from the page's code.** As on the reference site, some content needed to show the puzzle is in the browser code: the flashed LED sequences, the terminal logs and the binary rows. A player who reads the page source could piece together those answers. The in-game rules only discourage it; the volunteers supervising the room are the real check.
