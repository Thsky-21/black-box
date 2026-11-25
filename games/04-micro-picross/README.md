# 04 — Micro Picross

## What it is
A 5×5 Nonogram pixel-logic puzzle. Row and column run-length clues define consecutive filled blocks (`--teal`) that reconstruct a retro 3.5" floppy disk icon with a unique solution. Left-clicking toggles cells between Filled and Empty; right-clicking or toggling **Mode: Mark ×** places helper `×` markers on excluded squares.

## Answer keys (`ctx.checkAnswer`)
* `'picross_state'`: Validates the 25-character row-major binary string (`'1111010011111111000111111'`), where `1` is a filled cell and `0` is empty or `×`-marked. The clues admit exactly one solution (checked by brute force). The game only calls `checkAnswer` once every row and column clue is satisfied (computed from the public clues), so ordinary clicks never count as wrong answers.

## What `ctx.progress` stores
```json
{
  "cells": [1, 1, 1, 1, 0, "... 25 integers (0=empty, 1=filled, 2=marked) ..."],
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
