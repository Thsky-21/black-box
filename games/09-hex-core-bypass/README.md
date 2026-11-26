# 09 — Hex-Core Bypass

## What it is
A 7-hexagon honeycomb spatial rotation puzzle (`CORE` surrounded by `H1`–`H6`). Clicking any hexagon rotates it 60° clockwise. Each tile carries an asymmetric `--teal` SVG circuit signature; aligning all 7 hexagons closes every internal shared edge with zero open perimeter ends (`solutionsCount: 1` unique configuration, verified by enumerating all 6^7 states with the game's own rule).

Start state `180,0,0,300,60,240,0` (changed 2026-11-26 to make it slightly harder): the solve needs 4,3,4,3,4,3,3 clicks per tile = **24 clicks minimum** (was 16 from `0,60,120,240,180,300,0`).

## Answer keys (`ctx.checkAnswer`)
* `'hex_rotation_state'`: Validates the comma-separated clockwise angle array (`'60,180,240,120,300,60,180'`) for hexes `0`–`6`.

## What `ctx.progress` stores
```json
{
  "angles": [60, 60, 120, 240, 180, 300, 0],
  "moves": 4,
  "solved": false
}
```

## Penalties / timers
* No cooldown penalties.
* On verified solve, all circuit wires trigger `.bb-pulse` in `--green` and invoke `ctx.complete()` after a 400ms completion glow (cleared in `unmount()`).

## Hidden hints
None.

## Requests for Akash
None.
