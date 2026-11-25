# bb-diwali-lights — The Diwali Lights Box

**What it is:** a sealed box with 5 glowing bulbs (RED, GREEN, BLUE, YELLOW, WHITE). Clicking a bulb unscrews it (one at a time); the others go dark or change brightness (4 glow levels). Players then place each bulb in a socket of the wiring drawing (main wire 1 → parallel block {2 | 3–4} → 5) and press "Switch it on".

**Kind:** Black Box, checkpoint 4 (game 2 of 3, after The Silent LED). Spec: the "Diwali Lights Box" section of the Black Box design spec (CP2 in the original spec).

**Answer key:** `wiring` (text), canonical `"<sockets 1,5 sorted>|<socket 2>|<sockets 3,4 sorted>"`, built by `wiringValue()` in `content.js`. Correct: `RED,WHITE|GREEN|BLUE,YELLOW` (30 distinct canonical wirings, verified by script). Server copy: `server/answers/bb-diwali-lights.ts`.

**`ctx.progress` stores:** `{ out: id|null, place: [id|null ×5], hints: [string] }`.

**Penalties/timers:** none in the game; the server's wrong-answer cooldown applies.
