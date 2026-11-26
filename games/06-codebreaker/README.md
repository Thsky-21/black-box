# 06 — Codebreaker

## What it is
A Mastermind-style 4-digit PIN decryption puzzle. Players enter 4 digits (`0–9`) using keyboard slots or the on-screen keypad and submit up to **8 guesses**. Each failed attempt appends to the scrollable decryption log with **Green** (exact digit + position) and **Amber** (correct digit, wrong position) feedback pegs.

## Answer keys (`ctx.checkAnswer`)
* `'codebreaker_pin'`: Validates the 4-digit guess string against `'7392'`.

## What `ctx.progress` stores
```json
{
  "history": [{ "guess": "1234", "exact": 0, "partial": 2 }],
  "solved": false
}
```

## Penalties / timers
* Invalid/incomplete guess triggers `.bb-shake`.
* Exhausting all 8 attempts triggers a 3-second security wipe before clearing the log and restoring 8 fresh attempts.
* On verified win, inputs lock, slots flash `--green`, and `ctx.complete()` runs after a 900ms completion glow (cleared in `unmount()`).

## Hidden hints
None.

## Requests for Akash
None.
