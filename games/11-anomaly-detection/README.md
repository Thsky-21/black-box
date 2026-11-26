# 11 — Anomaly Detection

## What it is
An 8×8 CRT terminal visual-scanning puzzle. Sixty-three healthy `0xAF` microchip nodes sit uniformly in `--term-dim`, while one corrupted Anomaly node (`index: 43`) exhibits subtle CSS-only opacity dimming (`0.72`) and angular rotation (`rotate(9deg)`). Clicking the anomaly validates `'anomaly_cleared'`; clicking any healthy node triggers `.bb-flash-red` and a 3-second cooldown lockout.

## Answer keys (`ctx.checkAnswer`)
* `'anomaly_status'`: Validates `'anomaly_cleared'`.

## What `ctx.progress` stores
```json
{
  "anomalyIndex": 43,
  "falseClicks": 1,
  "solved": false
}
```

## Penalties / timers
* False click: `.bb-flash-red` + 3-second `.bb-penalty` countdown disabling matrix clicks.
* All penalty timeouts/intervals are cleared cleanly in `unmount()`.

## Hidden hints
None.

## Requests for Akash
None.
