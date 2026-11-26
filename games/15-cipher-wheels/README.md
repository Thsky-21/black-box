# 15 — Cipher Wheels

A concentric 4-ring decryption lock puzzle built as a standalone Vanilla ES module.

## Mechanic
- **4 Concentric Rings:** Core, Inner, Middle, and Outer, each split into 8 equal sectors (`45°` per step).
- **Coupled Gears:**
  - **Core:** Moves independently.
  - **Inner:** Automatically rotates **Middle** 1 step in the opposite direction.
  - **Middle:** Automatically shifts **Outer** 1 step in the same direction.
  - **Outer:** Moves independently.
- **Objective:** Align all four characters under the 12 o'clock Alignment Laser to spell `X-7-B-9` from Core outward to Outer (`cipher_alignment: 'X,7,B,9'`).

## Files
- `index.js` — `meta` and `mount(root, ctx)` lifecycle
- `content.js` — Ring sector layouts, radii, and initial offsets
- `answers.js` — Target alignment answer (`X,7,B,9`)
- `game.css` — Scoped `.game-15-cipher-wheels` styles
- `preview.html` — Standalone local browser harness

## Difficulty (2026-11-26)
- Start steps `2,1,7,7` (Core, Inner, Middle, Outer); was `5,4,1,4`.
- Minimum moves by BFS over the real move rules (both directions, coupling included): **11** (was 8). Solved state steps mod 8 = `6,6,4,3`.
- `ctx.complete()` fires 400 ms after the server confirms (was 650 ms).
