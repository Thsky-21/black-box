# mini-led-echo — LED Echo

**What it is:** a Simon-style LED memory game on a glass panel with a 2×2 board of glossy LEDs (red, green / blue, yellow). Press **Watch**, the board flashes a fixed sequence, and the team taps it back. When the last of N dots fills, the echo is sent automatically to `ctx.checkAnswer`. Three levels (6, 8, 10 steps; 650 ms, 650 ms, 450 ms per step). Win = all three levels echoed correctly.

Twists (hinted, not spelled out):
- **Level 2 "runs through a mirror pinned at the very centre of the board"**: a point mirror, so each flash must be answered with the **diagonally opposite** LED (red↔yellow, green↔blue).
- **Level 3 "is an echo: the last signal returns first"**: enter the flashed sequence in **reverse**.

**Kind:** mini (50 pts). Any checkpoint.

**Answer keys** (`{ type: 'exact' }`, value = array of colour ids pressed, in order):
- `level-1`: `red, blue, yellow, green, blue, red` (as flashed)
- `level-2`: `blue, yellow, red, red, green, yellow, blue, green` (flashed `green, red, yellow, yellow, blue, red, green, blue`, mirrored)
- `level-3`: `blue, yellow, green, red, yellow, blue, blue, red, green, yellow` (flashed `yellow, green, red, blue, blue, yellow, red, green, yellow, blue`, reversed)

`content.js` holds only what is flashed; the transformed input is only in `answers.js` / `server/answers/mini-led-echo.ts`.

**`ctx.progress` stores:** `{ solved: [keys], watches: {key: n}, streak: {key: n}, lockUntil: ms, lockKind: 'wrong'|'jam' }`. A refresh resumes at the first unsolved level, keeps the replay count (so the next replay still costs the wait) and resumes an active lockout.

**Penalties/timers:**
- Input is locked while the sequence plays, and until it has been watched once in that level.
- The first playback per level is free; each replay needs a **3 s** warm-up countdown.
- Wrong echo → panel shakes + red flash, **5 s** `bb-penalty` lockout.
- 5 wrong in a row on one level → **30 s** "signal jammed" lockout, matching the server's cooldown (during which checkAnswer resolves false anyway).

**Hidden hints:** a `bb-hidden-hint` line under the dots (hover or select it): L1 "what you see is what you send", L2 "a point mirror sends every corner to the one farthest away", L3 "first in, last out". No sounds.

**Requests for Akash:** register `mini-led-echo` in `server/games.ts` (answers in `server/answers/mini-led-echo.ts`), in `lib/registry.ts`, and in the client game map. Blue `#3d8bff` and yellow `#ffd32a` are LED-only colours not in the theme (used only for the LEDs and dots).
