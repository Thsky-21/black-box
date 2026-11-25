# 01 — Server Routing

## What it is
A 5×5 circuit-routing puzzle. One hardware-locked **Mainframe** node (`(0,0)`) supplies power through a network of scrambled straight (`I`), corner (`L`), and T-junction (`T`) conduits. Clicking any wire tile rotates it 90° clockwise. Live BFS signal propagation illuminates all tiles connected to the Mainframe in `--teal`. The game is won when an unbroken circuit connects the Mainframe to all three hardware-locked **Client** nodes (`C1`, `C2`, `C3`).

## Answer keys (`ctx.checkAnswer`)
* `'grid_state'`: Validates the serialized 5×5 rotation state string (`'01212-03013-11302-02220-13030'`), where straight (`I`) tiles are normalized `rot % 2`, corner (`L`) and T-junction (`T`) tiles are `rot % 4`, and locked terminal nodes (`M`, `C`) use fixed rotation values.

## What `ctx.progress` stores
```json
{
  "rotations": [0, 3, 0, "... 25 integers ..."],
  "moves": 12,
  "solved": false
}
```

## Penalties / timers
* Clicking hardware-locked Mainframe or Client tiles or attempting to verify an incomplete circuit triggers `.bb-shake` and displays a feedback notice.
* On verified win, a 900ms completion delay (tracked and cleared on `unmount()`) plays the success glow before invoking `ctx.complete()`.

## Hidden hints
None.

## Requests for Akash
None.
