# Final Transmission (`bb-final-transmission`)

**What it is:** the last game of the event. A function generator (sine / square / triangle / ramp, 10 Hz–100 kHz, 0.5–10 Vpp) feeds one of three sealed modules, ALPHA, BETA and GAMMA, and a two-channel CRT oscilloscope shows the input (CH1, purple) and the output (CH2, teal). Readouts: FREQ, CH1 Vpp, CH2 Vpp and GAIN, plus an amber CLIPPED! tag when the output hits the ±12 V rails. Teams click a module to patch it in, experiment, then fill one teal spec card per module (type, gain, filter, cutoff) and press its **Verify** button. When all three are verified, the UI dims, the scope switches to X–Y mode and the beam traces "BLACK BOX" (about 3 s, phosphor afterglow), then shows TRANSMISSION COMPLETE and calls `ctx.complete()`.

Each module is H(f) = G · F(f) (first-order LPF/HPF or none). The input is a Fourier series (at most 60 harmonics); every harmonic goes through H(n·f), the sum is clipped to ±12 V, and Vpp is measured from 2048 samples per period (max − min), so the Gibbs ringing on square/ramp waves is real. `sim.js` holds this maths and is shared with the verification script. The module table in `content.js` is XOR-scrambled base64 (a deterrent only; the server judges the answers).

**Kind:** Black Box, checkpoint 3 (100 points, 3 hints at `ctx.hintCosts`).

**Answer keys** (all `text` rules, one per module; the game completes when all three are solved):
- `alpha`, `beta`, `gamma`: `"<TYPE>|<GAIN>|<FILTER>|<CUTOFF>"` with TYPE ∈ `INV | NONINV`, GAIN = integer magnitude, FILTER ∈ `NONE | LPF | HPF`, CUTOFF in Hz (`0` when FILTER is NONE). Sent only when that card's Verify is clicked (or Enter in its gain box).

**What `ctx.progress` stores:** `{ wave, freq, amp, patched, cards: { alpha|beta|gamma: { type, gain, filter, cutoff, solved } }, hints: [text], completed }`. A refresh restores the generator, the patched module, the cards (verified cards stay locked and green) and the bought hints. If all three are solved but `complete()` has not fired yet, the finale replays and then calls it once.

**Penalties/timers:** none inside the game (the server locks a key for 15 s after 5 wrong tries; `checkAnswer` then resolves false and the card says "Not quite."). Timers: the finale's rAF loop and three timeouts, all tracked and cleared on `ctx.signal` abort / `unmount()`; a ResizeObserver is disconnected too.

**Hidden hints:** the scope bezel has transparent text "−3 dB = 0.707" (hover or select it).

**Readings (sine, 1 Vpp, GAIN):** ALPHA 3.00 @ 10 Hz, 2.12 @ 1 kHz, 0.30 @ 10 kHz (10 Vpp @ 10 Hz → CLIPPED). BETA 0.25 @ 100 Hz, 3.54 @ 2 kHz, 5.00 @ 100 kHz. GAMMA 1.00 everywhere; with the ramp its output slope is flipped.

**Requests for Akash:**
- Register `bb-final-transmission` in `server/games.ts` (answers + 3 hints) and as the checkpoint 3 Black Box slot in `lib/registry.ts`, plus the loader and `game.css` import in `lib/client/games.ts`.
- **Finale length vs. the 1.5 s fallback:** the finale takes about 4.7 s from the last Verify (0.7 s pause, 3 s trace, 0.6 s afterglow, 1.1 s TRANSMISSION COMPLETE) before `ctx.complete()`. `GameHost` shows the Solved box 1.5 s after the completing answer anyway, which would cut the finale short. To keep it, raise that fallback (e.g. to 6 s, or per game) in `components/play/GameHost.tsx`, or shorten `TRACE_MS` / `SETTLE_MS` / `COMPLETE_MS` at the top of `index.js`.
