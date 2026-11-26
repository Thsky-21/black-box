# 12 — Memory Matrix

## What it is
A 4×4 Encrypted Pairs memory puzzle with a competitive scramble twist. Sixteen facedown Data Sector cards hide 8 matching cyberpunk symbol pairs (`VOLT`, `HASH`, `NODE`, `GATE`, `PING`, `SYNC`, `CORE`, `KEY`). Matching pairs lock face-up in `--teal`. Making **3 consecutive mismatches** triggers a board shake and shuffles all remaining facedown cards in place.

## Answer keys (`ctx.checkAnswer`)
* `'matrix_status'`: Validates `'matrix_decrypted'` once all 8 pairs are matched.

## What `ctx.progress` stores
```json
{
  "deck": [{ "pairId": "volt", "glyph": "⚡", "tag": "VOLT", "matched": false }],
  "streak": 1,
  "moves": 4,
  "scrambles": 0,
  "solved": false
}
```

## Penalties / timers
* Mismatch cards flash `--red` (`bb-wpulse`) for 750ms before flipping back.
* 3 consecutive mismatches scramble all remaining unmatched cards.
* All flip and completion timeouts are cleared cleanly in `unmount()`.

## Hidden hints
None.

## Requests for Akash
None.
