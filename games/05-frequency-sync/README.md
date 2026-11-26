# 05 — Frequency Sync

## What it is
An oscilloscope reflex timing puzzle. Three horizontal carrier channels (Moderate, Fast, Erratic/Very Fast) bounce glowing Data Packets back and forth across a `requestAnimationFrame` loop. Clicking **LOCK SIGNAL** (or pressing Spacebar) freezes the active track's packet. Landing inside the center `--teal` Sweet Spot locks the channel `--green` and advances to the next track; missing flashes `--red`, triggers `.bb-shake`, and unlocks all three channels.

## Answer keys (`ctx.checkAnswer`)
* `'frequency_status'`: Validates `'locked_3'` once all three channels are simultaneously locked inside their Sweet Spots.

## What `ctx.progress` stores
```json
{
  "attempts": 5,
  "solved": false
}
```

## Penalties / timers
* Missing a Sweet Spot flashes `--red`, shakes the oscilloscope panel (`.bb-shake`), and unlocks all previously locked channels.
* `requestAnimationFrame` loop and completion `setTimeout` are cancelled cleanly in `unmount()`.

## Hidden hints
None.

## Requests for Akash
None.
