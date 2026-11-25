# mini-signal-decode — Signal Decode

**What it is:** a glass LED panel with 6 rows × 8 LEDs. Each row is one 8-bit ASCII capital letter (lit = 1). The letters, in panel order, are a scramble of a 6-letter word; the player decodes them and unscrambles. One input + Submit. Win = the right word. Modelled on reference CP8, with our own content and two extra twists.

**Kind:** mini (50 pts). Suggested checkpoint 2 or 3.

**Answer keys:** `word` (text): `CIPHER` (also accepts `CYPHER`).

**Solution path:** rows as shown = R4 `01010000` P · R̄1 `10110111` → flip → `01001000` H · R6 `01010010` R · R2 `01001001` I · R̄5 `10111100` → flip → `01000011` C · R3 `01000101` E. Letters P H R I C E → **CIPHER**. The row labels (R1…R6) are a red herring: sorting by them gives HIEPCR.

**`ctx.progress` stores:** `{ solved, typed, wrong, streak, lockUntil }`.

**Penalties/timers:** 5 wrong in a row → 30 s lock with a `bb-penalty` countdown (mirrors the server). After 3 wrong in total, an amber nudge says hidden help exists.

**Hidden hints:**
- The word "transmitting" in the subtitle is secretly clickable (normal cursor) and opens an ASCII table (A=65 … Z=90 with binary).
- Hidden line under the subtitle: binary riddle ("i speak in only two: lit or dark…").
- Hidden line under the panel: a bar over a row name means that row is inverted (active-low).
- Hidden line under the input: "labels lie. the true order lies in meaning."
- The two inverted rows have an overline on their (amber) label; without flipping, they decode to values above 127, which aren't in the table.

**Requests for Akash:** register `mini-signal-decode` in `server/games.ts` (answers in `server/answers/mini-signal-decode.ts`), in `lib/registry.ts`, and in the client game map.
