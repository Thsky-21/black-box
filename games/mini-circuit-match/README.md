# mini-circuit-match — Circuit ↔ Real World

**What it is:** an 18-card memory match (9 pairs). Purple ⚡ CIRCUIT cards describe an electronic behaviour (countdown, fade-out, retriggerable timer, auto-repeat, threshold alarm, hysteresis, rate-vs-distance, fixed light sequence, chaser); teal 🌐 SYSTEM cards name an everyday device that uses it. Cards deal in face-up, stay up for 4 s with a 3-2-1 countdown, flip down and shuffle (fly to centre and back). Face-down cards keep their side's colour (purple back = circuit, teal back = system) and a ⚡ CIRCUIT / 🌐 SYSTEM chip; only the text is hidden. Each turn the team flips one purple + one teal card; the server says whether they pair. Correct pairs stay up with a green glow; wrong pairs pulse red and flip back. Win = all 9 pairs matched.

**Kind:** mini (50 pts). Intended for checkpoint 1 (modelled on the reference CP1). Content is all new.

**Answer keys:** `pair` (type `pairs`): value `[cardIdA, cardIdB]`. The server marks the key solved when all 9 listed pairs have been found. Card ids are opaque (`k1`…`k18`) and scrambled, so ids/order reveal nothing.

**`ctx.progress` stores:** `{ previewDone, layout: [18 ids in grid order], matched: [ids], streak, cooldownUntil }`. The preview runs once only (flag is saved as soon as it starts, together with the post-shuffle layout), so refreshing never gives a second look.

**Penalties/timers:**
- Two cards of the same colour: amber warning, both flip back, no server call, not counted.
- 3 wrong pairs in a row: 15 s `bb-penalty` cooldown. The board never reshuffles after the opening shuffle (not on cooldown, not on refresh). Cooldown end time is saved, so a refresh doesn't skip it.

**Hidden hints:** a `bb-hidden-hint` line under the board (hover / select): "two teal cards ride in the same car · only one of them fades away · the other one listens for walls" (disambiguates the two 🚗 cards).

**Deliberate confusables:** two 🚗 car cards (cabin light vs reversing sensor); three "turns off later" behaviours (countdown + beep, fade-out, retriggerable timer) vs microwave / cabin light / corridor light; three sensor behaviours (idle blink + threshold alarm, hysteresis band, beep rate vs distance) vs smoke alarm / geyser / parking sensor; two light sequences (3 LEDs uneven timing vs many LEDs equal speed) vs traffic signal / Diwali lights.

**Requests for Akash:** register `mini-circuit-match` in `server/games.ts` (answers in `server/answers/mini-circuit-match.ts`), in `lib/registry.ts`, and in the client game map.
