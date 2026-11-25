# bb-heartbeat — The Heartbeat Box

**What it is:** a sealed box with four LEDs (Q3 Q2 Q1 Q0), a CLOCK button and a RESET button. Inside is a 4-bit LFSR (`Q0 ← Q3 ⊕ Q2`, then shift left; RESET = `0001`), so the lights look random but repeat every 15 presses. Teams must find on which press number (counted from RESET) all four LEDs are lit for the 100th time. Win condition: the server accepts the number.

**Kind:** Black Box, checkpoint 3. Spec: `games/BLACKBOX_GAMES_DESIGN.md` §3.

**Answer keys:** `press` — text rule (trim + uppercase compare), the client sends digits only.

**`ctx.progress` stores:** `state` (LFSR value 1–15), `presses` (since reset), `charge` (battery presses left), `rechargeUntil` (absolute ms timestamp, so a refresh cannot skip the recharge), `hints` (bought hint texts), `draft` (typed answer), `solved`.

**Penalties/timers:** battery of 20 CLOCK presses, then CLOCK is disabled for 30 s (amber countdown). RESET is free. Wrong answers show only "Not quite" (server cooldown after 5 wrong in a row applies).

**Hidden hints:** silkscreen text `Q0 ← Q3 ⊕ Q2` under the LEDs (`bb-hidden-hint`: appears on hover / selection).

**Hints:** 3, bought in order through `ctx.buyHint()` after an in-game confirm that shows `ctx.hintCosts[n-1]`.

**Requests for Akash:** if a team refreshes after solving but before `ctx.complete()` fired, the game calls `ctx.complete()` once on mount when `progress.solved` is true; the framework should treat a repeat for an already-completed slot as a no-op.
