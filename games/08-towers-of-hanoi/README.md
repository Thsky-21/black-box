# 08 — Towers of Hanoi (Data Migration)

## What it is
A 5-disk Towers of Hanoi puzzle themed around server-rack data volume migration. Players move one top block at a time across three vertical server racks (`RACK A · SRC`, `RACK B · BUF`, `RACK C · DEST`), obeying the strict size hierarchy rule (no larger block atop a smaller block). Moving the entire `[1, 2, 3, 4, 5]` stack to Rack C triggers validation (`optimal: 31 moves`).

## Answer keys (`ctx.checkAnswer`)
* `'hanoi_state'`: Validates the serialized peg array string (`'[],[],[1,2,3,4,5]'`).

## What `ctx.progress` stores
```json
{
  "pegs": [[2, 3, 4, 5], [1], []],
  "moves": 1,
  "solved": false
}
```

## Penalties / timers
* Attempting to place a larger block onto a smaller block triggers `.bb-shake` on the target rack and shows an error banner.
* On verified migration, a 900ms completion delay (cleared in `unmount()`) shows the green rack glow before calling `ctx.complete()`.

## Hidden hints
None.

## Requests for Akash
None.
