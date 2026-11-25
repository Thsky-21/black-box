# 03 — Laser Bounce

## What it is
A 7×7 optical raycasting puzzle. A fixed **Laser Emitter** at `(0, 0)` fires a continuous beam eastward. One fixed-mount rotatable mirror (`P2` at `(5, 1)`) and four draggable **Inventory Mirrors** (`M1`–`M4`) must be placed and rotated 90° clockwise so their reflective teal faces bounce the laser around 11 firewall obstacles into the **Data Receiver** at `(3, 3)`.

## Answer keys (`ctx.checkAnswer`)
* `'mirror_config'`: Validates the row-major serialized mirror configuration (`'0,5:3|2,1:2|2,3:3|5,1:1|5,5:0'`). Exactly one solved board (exhaustive beam search). Made harder on 2026-11-25: the corner mount `P1` at `(0, 5)` became the 4th inventory mirror.

## What `ctx.progress` stores
```json
{
  "prePlaced": { "P2": 1 },
  "inventory": {
    "M1": { "r": 5, "c": 5, "rot": 0 },
    "M2": { "r": null, "c": null, "rot": 0 }
  },
  "moves": 6,
  "solved": false
}
```

## Penalties / timers
* Attempting to drag a fixed-mount mirror or drop an inventory mirror onto an occupied/blocked cell triggers `.bb-shake` and displays a feedback hint.
* On receiver lock, a 900ms completion delay (cleared on `unmount()`) plays the receiver lock glow before calling `ctx.complete()`.

## Hidden hints
None.

## Requests for Akash
None.
