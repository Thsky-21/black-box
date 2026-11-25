# Ohm Sweet Ohm (`bb-ohm-sweet-ohm`)

**What it is:** a sealed box with three brass terminals A, B, C. Inside, three arms meet at a hidden centre point; each arm is a resistor (1–6 kΩ) and may also hide an ideal diode. Teams clip the multimeter's RED and BLACK probes onto terminals (click one terminal, then another), read the display, swap probes to test direction, and work out every arm. Every reading is logged automatically. They fill in each arm's resistance and diode direction in the teal answer panel (also drawn live on the box lid) and press **Seal my answer**. Win = the server accepts the whole network. Full design: `games/BLACKBOX_GAMES_DESIGN.md` §2.

**Kind:** Black Box, checkpoint 2 (100 points, 3 hints at `ctx.hintCosts`).

**Answer keys:**
- `network` (`text` rule): `"<A kΩ>,<A diode>;<B kΩ>,<B diode>;<C kΩ>,<C diode>"`, diode ∈ `none | in | out` (`in` = terminal → centre, `out` = centre → terminal). Sent in one go; a wrong answer says only "Not quite".

**What `ctx.progress` stores:** `{ red, black, log: [{r, b}], last, arms: { A|B|C: { ohms, diode } }, hints: [text], solved, completed }`. A refresh restores the probes, the probe log, the answer panel and bought hints. If the page is refreshed in the 1.2 s between the correct answer and `ctx.complete()`, `complete()` is called once on restore.

**Penalties/timers:** none inside the game (server cooldown after 5 wrong in a row). One 1.2 s timeout before `ctx.complete()`, cleared in `unmount()`.

**Hidden hints:** none. The meter readings (`content.js`) are the observable behaviour; the answer string and hint texts live only in `answers.js` / `hints.js` (server-side at integration: `server/answers/bb-ohm-sweet-ohm.ts`).

**Requests for Akash:** register `bb-ohm-sweet-ohm` in `server/games.ts` and as the checkpoint 2 Black Box slot in `lib/registry.ts`.
