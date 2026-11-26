# bb-diwali-lights — The Diwali Lights Box

**What it is:** a sealed box with 5 glowing bulbs (RED, GREEN, BLUE, YELLOW, WHITE). Clicking a bulb unscrews it (one at a time); the others go dark or change brightness (4 glow levels). Players then place each bulb in a socket of the wiring drawing and press "Switch it on".

**Wiring (medium, since 2026-11-26):** main wire socket 1 → split → { socket 2 | socket 3 → split → { socket 4 | socket 5 } } → battery. Glow levels in `content.js` come from the real powers of identical bulbs (computed by script, thresholds ≥0.3 bright, ≥0.1 medium, >0 dim).

**Kind:** Black Box, checkpoint 3 (game 5 of 5).

**Answer key:** `wiring` (text), canonical `"<socket 1>|<socket 2>|<socket 3>|<sockets 4,5 sorted>"`, built by `wiringValue()` in `content.js`. Correct: `YELLOW|BLUE|RED|GREEN,WHITE` (60 distinct canonical wirings, verified by script; GREEN/WHITE are interchangeable, which the sort handles). Server copy: `server/answers/bb-diwali-lights.ts`.

**How it is solved:** unscrewing YELLOW kills everything (socket 1). Unscrewing RED kills GREEN and WHITE (RED = socket 3, GREEN/WHITE = sockets 4–5). BLUE kills nobody and is the remaining socket 2 (also: unscrewing BLUE makes RED brighter).

**`ctx.progress` stores:** `{ out: id|null, place: [id|null ×5], hints: [string] }`.

**Penalties/timers:** none in the game; the server's wrong-answer cooldown applies.
