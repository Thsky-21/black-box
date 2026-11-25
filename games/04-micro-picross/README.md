# 04 — Micro Picross

## What it is
A 7×7 Nonogram pixel-logic puzzle. Row and column run-length clues define consecutive filled blocks (`--teal`) that reconstruct a "rogue process" sprite with a unique solution. It needs 5 rounds of row/column line logic (no guessing); only 7 of 49 cells follow from the first sweep. (Made harder on 2026-11-25; it was a 5×5 floppy-disk icon.) Left-clicking toggles cells between Filled and Empty; right-clicking or toggling **Mode: Mark ×** places helper `×` markers on excluded squares.

## Answer keys (`ctx.checkAnswer`)
* `'picross_state'`: Validates the 49-character row-major binary string (`'0011100011111000101001100011110001110010010110110'`), where `1` is a filled cell and `0` is empty or `×`-marked. The clues admit exactly one solution (checked by brute force). The game only calls `checkAnswer` once every row and column clue is satisfied (computed from the public clues), so ordinary clicks never count as wrong answers.

## What `ctx.progress` stores
```json
{
  "cells": [1, 1, 1, 1, 0, "... 49 integers (0=empty, 1=filled, 2=marked) ..."],
  "moves": 14,
  "solved": false
}
```

## Penalties / timers
* No cooldown penalties.
* On verified match, a 900ms completion delay (cleared in `unmount()`) highlights the decoded icon in `--green` before calling `ctx.complete()`.

## Hidden hints
None.

## Requests for Akash
None.
