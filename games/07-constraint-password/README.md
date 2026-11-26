# 07 — Constraint Password

## What it is
A progressive rule-satisfaction passphrase puzzle. Starting with Rule 01 visible, each newly satisfied constraint reveals the next rule in sequence up to **7 escalating constraints** (minimum length, uppercase, ≥2 digits, security symbol `!@#$%`, digit sum equal to `14`, uppercase protocol tag `TCP|UDP|SSH|HEX`, and ending in an even digit or `#`). Any regression turns previously green rules red again. Solving all 7 simultaneously triggers `ctx.checkAnswer('constraint_pass', value)`.

## Answer keys (`ctx.checkAnswer`)
* `'constraint_pass'`: A predicate function `(val) => boolean` validating all 7 passphrase rules simultaneously (e.g., `HEX$86`, `TCP!68#`, `SSH@572`).

## What `ctx.progress` stores
```json
{
  "value": "TCP!68#",
  "unlockedCount": 7,
  "solved": false
}
```

## Penalties / timers
* No cooldown penalties; breaking an earlier rule highlights it in red (`.bb-feedback.is-error`).
* On verified solve, a 900ms completion delay (cleared in `unmount()`) shows the green terminal state before invoking `ctx.complete()`.

## Hidden hints
None.

## Requests for Akash
Ensure `ctx.checkAnswer` supports function validators in `ANSWERS[key]` (`if (typeof expected === 'function') return Boolean(expected(value));`).
