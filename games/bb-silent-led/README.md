# The Silent LED (`bb-silent-led`)

**What it is:** a Wheatstone bridge on a PCB. 10 V supply; left arm R1 (top, colour bands brown-black-red = 1 kΩ) over R3 (bottom, four decade dials ×1000/×100/×10/×1, starts at 0000); right arm R2 (orange-orange-red = 3.3 kΩ) over Rx, a sealed epoxy capsule. A bicolour LED sits between the middle nodes A and B. Teams turn the R3 dials until the bridge balances, then compute Rx = R2 × R3 ÷ R1 and type it into the teal answer panel (number + Ω/kΩ) and press **Unseal**.

The trap: the LED is dark for any R3 in 612–2838 Ω because it needs ~1.8 V to glow. Only the multimeter on **DC V (A–B)** shows the exact balance: `0.000 V` appears at exactly one R3 value (voltages are truncated toward zero to 3 decimals; `-0.000` is never shown). Ω mode only works with power OFF: clicking R1/R2 then pulls the part out (bridge goes dead) and the meter reads it. Ω with power ON shows "⚠ LIVE CIRCUIT: switch power OFF first"; Rx can't be reached ("Can't reach, sealed").

**Kind:** Black Box (100 points, 3 hints at `ctx.hintCosts`). Checkpoint: Akash decides.

**Answer keys:**
- `rx` (`text` rule): the player's value converted to whole ohms (kΩ × 1000, nearest Ω) and sent as a string, e.g. `4.191 kΩ` → `"4191"`. Checked only on **Unseal** (or Enter in the input); an empty/invalid input is rejected locally without calling the server.

**Simulation (`content.js`):** V_A = 10·R3/(R1+R3); V_B is a stored constant (the hidden resistor's value is not in client code). LED dark when |V_A−V_B| < 1.8 V, else brightness min(1, (|dV|−1.8)/1.5), red for dV > 0, green for dV < 0. Power off or a resistor pulled out = dead bridge: LED off, meter 0.000 V.

**What `ctx.progress` stores:** `{ digits[4], power, mode, pulled: {R1, R2}, probe, draft, unit, hints: [text], solved, shown, completed }`. `shown` is the value the team entered when it was accepted (displayed in the cracked capsule). If the page is refreshed between the correct answer and `ctx.complete()`, `complete()` is called once on restore.

**Penalties/timers:** none inside the game (server lock after 5 wrong tries in a row; the framework shows that banner). One 1.4 s timeout before `ctx.complete()`, cleared in `unmount()`.

**Hidden hints:** transparent silkscreen text `R1·Rx = R2·R3` just under the board, visible on hover or text selection.

**Requests for Akash:** create `server/answers/bb-silent-led.ts` from `answers.js` + `hints.js`, register it in `server/games.ts`, `lib/client/games.ts` and a Black Box slot in `lib/registry.ts`. `content.js` exports the sim helpers (`nodeA`, `bridgeDelta`, `formatVolts`, `ledState`) beside `CONTENT`.
