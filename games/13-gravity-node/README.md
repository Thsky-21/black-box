# 13 — Gravity Node

## What it is
A 2D Euler orbital slingshot physics puzzle on HTML5 `<canvas>`. Players drag and drop 3 purple **Gravity Wells** (`W1`, `W2`, `W3`) in deep data-space and click **FIRE PACKET** to launch a projectile from the bottom `--teal` Emitter around a central `--red` Firewall into the top `--green` Receiver.

## Answer keys (`ctx.checkAnswer`)
* `'gravity_calibration'`: Function validator verifying the serialized Gravity Well coordinates (`'w1:X,Y|w2:X,Y|w3:X,Y'`) after the canvas physics simulation detects Receiver intersection.

## What `ctx.progress` stores
```json
{
  "wells": [{ "x": 370, "y": 335 }, { "x": 240, "y": 140 }, { "x": 300, "y": 55 }],
  "launches": 3,
  "solved": false
}
```

## Penalties / timers
* Hitting the Firewall, event horizon core, or canvas boundary destroys the packet, triggers `.bb-shake`, leaves a faint dashed ghost trail of the last shot, and lets the player adjust wells and fire again.
* Fixed-timestep physics loop (`1/60s`) runs inside `requestAnimationFrame` and is cancelled cleanly in `unmount()`.

## Hidden hints
None.

## Requests for Akash
Ensure `ctx.checkAnswer` supports function validators in `ANSWERS[key]`.
