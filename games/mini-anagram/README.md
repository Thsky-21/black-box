# mini-anagram — Anagram Overload

**What it is:** four scrambled electronics words, solved one after another inside a teal "anagram box" with a category tag. The scrambled letters are big clickable tiles; clicking one (or typing the letter) moves it into the answer strip below, clicking a placed letter sends it back, **Shuffle** reorders the tiles and **Clear** empties the strip. **Submit** (or Enter) sends the strip to the server. A solved word reveals its letters in green (`slotReveal`), joins the row of solved chips, and the next word deals in. Words rise in length (7, 8, 10, 11 letters) and the last one carries **one decoy tile**. Delayed help per word: a themed hint after 25 s, the first letter after 60 s. Win = all four words. Modelled on reference CP6 "Anagramania", with our own words and extra twists.

**Kind:** mini (50 pts), ~4–5 minutes. Any checkpoint.

**Answer keys** (all `text`, trim + uppercase):

| Key | Category | Tiles (scrambled) | Answer |
|---|---|---|---|
| `word-1` | Fundamentals | 7 | `CIRCUIT` |
| `word-2` | Passive component | 8 | `INDUCTOR` |
| `word-3` | Signals & timing | 10 | `OSCILLATOR` |
| `word-4` | Digital logic | 12 (11 + decoy `A`) | `MULTIPLEXER` |

None of these words has another common anagram, and the decoy `A` doesn't make a second valid word (it also blocks the alt spelling MULTIPLEXOR, which would need an `O`).

**`ctx.progress` stores:** `{ current, order, picked, solved, since, wrong, streak, lockUntil }`. `order` is each word's tile display order (generated randomly on first load, so the shuffle is stable across refreshes and only changes with the Shuffle button or a lockout); `picked` is the current strip; `since` is when the current word started (drives the delayed help, so a refresh doesn't restart those clocks).

**Penalties/timers:** 5 wrong in a row on a word → 15 s lock (red `bb-penalty` countdown, survives refresh), mirroring the server's cooldown; the lockout also reshuffles the tiles and empties the strip. After 3 wrong answers in total, an amber nudge points at hidden text.

**Hidden hints:** a `bb-hidden-hint` line under the box, different for each word (visible on hover or text selection). Word 1: "no loop, no flow." Word 2: "its unit is the henry, and it is not a capacitor." Word 3: "two Ls stand side by side in the middle." Word 4: "a stowaway rides in this word: the very first letter of the alphabet." (names the decoy).

**Note on visibility:** the scrambled letters, the hints and each word's first letter are in `content.js` (they have to be shown), so a player reading the page source can unscramble the words offline, as on the reference site. The answers themselves are not in `content.js` / `index.js`.

**Requests for Akash:** register `mini-anagram` in `server/games.ts` (answers in `server/answers/mini-anagram.ts`), in `lib/registry.ts`, and in the client game map. The game listens to `keydown` on `document` (letters, Backspace, Enter) while it is mounted, ignoring keys typed into inputs and keys with Ctrl/Alt/Meta; it never blocks or prevents other keys. As with the other games, it calls `ctx.complete()` again if the page is refreshed after it was solved.
