# 02 — Data Escape

## What it is
A 6×6 Rush Hour–style sliding-block puzzle. Players drag rectangular data segments (`length` 2 or 3) strictly along their horizontal or vertical axis without overlapping. The goal is to clear a path in Row 3 (`y = 2`) and slide the red **Corrupted Packet** (`P0`) out through the right-side Exit Hatch (`x = 5`). Minimum optimal solution is 14 slides (made harder on 2026-11-25; it was 10).

## Answer keys (`ctx.checkAnswer`)
* `'escape_state'`: Validates the serialized board state string (`P0:5,2|B1:...,...|...`) against all 1488 reachable winning configurations where `P0` is at `(5, 2)` (BFS over all 5346 reachable states, including moves made after P0 reached the exit). The game only calls `checkAnswer` while P0 is at the exit, so normal moves never count as wrong answers.

## What `ctx.progress` stores
```json
{
  "coords": { "P0": { "x": 1, "y": 2 }, "B1": { "x": 0, "y": 0 } },
  "moves": 4,
  "solved": false
}
```

## Penalties / timers
* Pushing a block against an obstacle or wall triggers `.bb-shake` and displays a collision warning.
* On verified extraction, a 900ms completion delay (cleared in `unmount()`) shows the green glow before calling `ctx.complete()`.

## Hidden hints
None.

## Requests for Akash
None.
