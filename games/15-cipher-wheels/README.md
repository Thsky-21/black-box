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
