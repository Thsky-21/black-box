# 14 — Sonar Ping

## What it is
A 13×13 blind echolocation maze puzzle. Only the player's `--teal` dot is visible in the `--term-bg` void while all walls and the `--green` Exit remain hidden (`opacity: 0`). Players navigate using Arrow Keys, WASD, or the on-screen D-Pad. Pressing `Spacebar` or clicking **PING** emits an expanding radar wave that illuminates nearby walls and the Exit within a 3.8-cell radius for 1.5 seconds before fading back to darkness.

## Answer keys (`ctx.checkAnswer`)
* `'sonar_navigation'`: Validates `'escaped'` when the player reaches the Exit cell `(11, 11)`.

## What `ctx.progress` stores
```json
{
  "pos": { "x": 5, "y": 3 },
  "pings": 2,
  "wallHits": 1,
  "solved": false
}
```

## Penalties / timers
* Wall collision bounces the player back and triggers `.bb-flash-red` + `.bb-shake`.
* Active 1.5s ping timer and completion delay are cleared cleanly in `unmount()`.

## Hidden hints
None.

## Requests for Akash
None.
