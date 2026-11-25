# Black Box games: design spec (3 games, one per checkpoint)

> For the game-building sessions (Akash's worktree and Aayush). Follow `games/GEMINI.md` for folder layout, `mount(root, ctx)`, CSS scoping and git workflow.
> All answers below were checked by brute-force script: each puzzle has exactly **one** valid answer.

## 0. The common idea

Every Black Box game is a **sealed box you can only probe from outside**: flip inputs, press buttons or touch probes, watch the outputs, and work out what's inside. That is the event motto: *"You can't see inside, but you MUST figure it out."*

| CP | Game id | Title | Electronics concept | Probe → Observe | Target time |
|---|---|---|---|---|---|
| 1 | `bb-sealed-gates` | **The Sealed Gates** | Logic gates, truth tables | Switches → LED | ~4 min |
| 2 | `bb-ohm-sweet-ohm` | **Ohm Sweet Ohm** | Resistor networks, diodes, multimeter | Probes → meter reading | ~6 min |
| 3 | `bb-heartbeat` | **The Heartbeat Box** | Flip-flops, shift register (LFSR), periodicity | Clock button → 4 LEDs | ~7 min |

Difficulty rises across checkpoints, and every game uses a different concept (combinational → analog → sequential).

### Rules shared by all three
- **One answer key per game**, submitted all at once. A wrong answer says only "Not quite" (shake + red flash), never which part is wrong. This is deliberate: the answer spaces are 4,096 / 5,832 / unbounded, so guessing is pointless with the 5-wrong → 30 s cooldown. Players can always verify their own answer by probing more.
- **Box behaviour lives in the client; the answer lives on the server.** The client has to simulate the box so it can react to probes. That is fine, because the behaviour is exactly what players are supposed to observe. The *answer string* and *hint texts* go only in `server/answers/<id>.ts`.
- **Hints:** 3 per game, bought in order at 15 / 25 / 35. H1 = how to approach it, H2 = the key insight, H3 = most of the answer.
- **No new `ctx` methods are needed.** Each game uses `ctx.checkAnswer(key, value)`, the hint purchase flow and `ctx.complete()` exactly as the contract defines.
- Look: theme tokens only. Boxes are `--card` with a 2px `--border`, little corner "screws", and a faint purple circuit-trace SVG on the lid. Inputs use purple (circuit); the answer area uses teal.

---

## 1. CP1 — The Sealed Gates (`bb-sealed-gates`)

**Story line (subtitle):** "Four boxes. Welded shut. Each hides one logic gate. Your only tools: two switches and a light."

### Layout
A 2×2 grid of sealed boxes: **ALPHA, BRAVO, CHARLIE, DELTA**. Each box has:
- two toggle switches **A** and **B** (purple when ON, mono labels `A=0/1`)
- one round LED on top (glows `--green` with the `ledFlare` animation when it turns on)
- a teal **"?" slot** on the lid. Clicking it opens a gate palette with gate symbols and names.

**Palette (8 options):** `AND`, `OR`, `NAND`, `NOR`, `XOR`, `XNOR`, `NOT A` (B not connected), `NOT B` (A not connected).

Below the grid: a **"Lock in all 4"** gradient submit button (disabled until all four slots are filled).

### What's inside (client simulation data)
| Box | Hidden gate | LED for AB = 00, 01, 10, 11 |
|---|---|---|
| ALPHA | NOR | 1 0 0 0 |
| BRAVO | XOR | 0 1 1 0 |
| CHARLIE | NOT B | 1 0 1 0 |
| DELTA | NAND | 1 1 1 0 |

### Why it's fun / the traps
- At start (both switches OFF), **three of the four LEDs are already ON**. That throws people immediately.
- **ALPHA (NOR) and DELTA (NAND) look identical at 00.** A team that stops probing early gets them wrong.
- **CHARLIE ignores switch A completely.** Teams flick A, nothing happens, and they think the box is broken. That is the "aha" moment.

### Answer (server only)
- key: `gates`
- client sends: palette ids joined in box order → e.g. `"NOR,XOR,NOTB,NAND"`
- palette ids: `AND OR NAND NOR XOR XNOR NOTA NOTB`
- correct value: **`NOR,XOR,NOTB,NAND`**

### Hints (server only)
1. **(15)** "Each box has only 4 switch settings: 00, 01, 10, 11. Try ALL four on every box and write down when the LED is ON. Don't stop early, because two of the boxes behave the same until the very last setting."
2. **(25)** "Cheat sheet, LED for AB = 00/01/10/11: AND 0001 · OR 0111 · NAND 1110 · NOR 1000 · XOR 0110 · XNOR 1001 · NOT A 1100 · NOT B 1010. Match your notes to this table."
3. **(35)** "BRAVO is XOR. CHARLIE doesn't care about switch A at all."

---

## 2. CP2 — Ohm Sweet Ohm (`bb-ohm-sweet-ohm`)

**Story line:** "A sealed box with three metal terminals. Inside: three parts meeting at one hidden centre point. You have a multimeter. Nothing else."

### Layout
- **Left:** the box, drawn as a triangle of three brass terminals **A, B, C**. On the lid, a faint "Y" schematic template shows three arms from terminal to centre, each with an **empty slot**.
- **Right:** a **digital multimeter** (`--card` body, mono LCD display in teal, dial fixed on Ω). It has a **RED probe** and a **BLACK probe**: click a terminal to attach red, click another to attach black. The display shows the reading (e.g. `7.00 kΩ` or `OL`). A **"Swap probes"** button helps teams discover that direction matters.
- **Probe log:** every reading is auto-added to a small table (red → black → reading), so teams don't need paper. This is a quality-of-life feature, not a hint.
- **Answer panel (teal):** for each arm (A, B, C):
  - a resistance dropdown: `1k 2k 3k 4k 5k 6k`
  - a diode toggle that cycles `none` → `▶ (terminal → centre)` → `◀ (centre → terminal)`, drawn as a diode symbol on the arm.
- **"Seal my answer"** submit button.

### Rules shown in the instructions box
- 🔌 "The meter pushes current **out of RED** and back **in through BLACK**."
- 💡 "Diodes inside are ideal: they conduct one way (0 Ω) and block the other way (meter shows **OL** = open loop)."
- 🎯 "Find each arm's resistance, and find out whether a diode is hiding in any arm, and which way it points."

### What's inside (client simulation data)
- Arm A: **2 kΩ**, no diode
- Arm B: **5 kΩ**, no diode
- Arm C: **1 kΩ** + **diode pointing centre → C** (conducts out toward terminal C)

Reading rule: red X → black Y = R_X + R_Y, unless a diode on arm X or Y blocks current flowing X → centre → Y, in which case show `OL`. Same terminal on both probes → `0.00 Ω`.

| Red → Black | Reading |
|---|---|
| A → B | 7.00 kΩ |
| B → A | 7.00 kΩ |
| A → C | 3.00 kΩ |
| C → A | **OL** |
| B → C | 6.00 kΩ |
| C → B | **OL** |

### The logic a good team uses
- Every reading passes through exactly two arms: A+B = 7, A+C = 3, B+C = 6.
- Add them: 2(A+B+C) = 16, so A+B+C = 8. Subtract each pair: **C = 1, B = 5, A = 2**.
- Readings *into* C work but readings *out of* C are OL, so the diode is on arm C and lets current flow centre → C only. A ↔ B works both ways, so arms A and B have no diode.
- **Trap:** a team that only probes one direction never sees the OL and misses the diode completely.

### Answer (server only)
- key: `network`
- client sends: `"<A ohms>,<A diode>;<B ohms>,<B diode>;<C ohms>,<C diode>"`, with diode ∈ `none | in | out` (`in` = terminal → centre, `out` = centre → terminal)
- correct value: **`2,none;5,none;1,out`**
- 5,832 possible answers; the script confirms only this one reproduces all six readings.

### Hints (server only)
1. **(15)** "Probe every pair of terminals in BOTH directions; swap the probes. If a reading changes when you swap, something inside cares about direction."
2. **(25)** "Every reading goes through exactly two arms: A→B = arm A + arm B. You have three working readings and three unknowns. Add all three, halve it, and you get A+B+C."
3. **(35)** "Arm C is 1 kΩ, and the diode is on arm C."

---

## 3. CP3 — The Heartbeat Box (`bb-heartbeat`)

**Story line:** "This box has a pulse. Every time you press CLOCK, its four lights change. It looks random. It isn't."

### Layout
- A box with **four LEDs** in a row, labelled in mono `Q3 Q2 Q1 Q0`. Use the binary-LED style: `#00ff88` with glow when on, dark when off.
- A big round **CLOCK** button (LED-button style, purple) and a small **RESET** button (ghost style).
- A **press counter**: "Presses since reset: n" (mono stat chip).
- A **battery bar**: 20 presses per charge. When it is empty, CLOCK is disabled and shows "🔋 Recharging… 30 s" (amber countdown). RESET is free and does not use the battery.
- A teal question panel with a number input and a submit button.

### The question (shown on screen)
> "Start from **RESET** (`0001`). Count every CLOCK press.
> On which press number do **all four LEDs light up for the 100th time**?"

### What's inside (client simulation)
A **4-bit linear-feedback shift register (LFSR)**. On every CLOCK press:
`new Q0 = Q3 XOR Q2`, then shift left: `Q3 ← Q2, Q2 ← Q1, Q1 ← Q0`. RESET sets `0001`.

The sequence repeats every **15** presses and never shows `0000`:

| Press | Q3Q2Q1Q0 | Press | Q3Q2Q1Q0 | Press | Q3Q2Q1Q0 |
|---|---|---|---|---|---|
| 0 | 0001 | 5 | 0110 | 10 | 0111 |
| 1 | 0010 | 6 | 1101 | **11** | **1111** |
| 2 | 0100 | 7 | 1010 | 12 | 1110 |
| 3 | 1001 | 8 | 0101 | 13 | 1100 |
| 4 | 0011 | 9 | 1011 | 14 | 1000 |
| | | | | 15 | 0001 (back to start) |

### The logic
- All-ON first appears at press **11**, and the cycle length is **15**.
- 100th time = 11 + 99 × 15 = **1496**.
- **Why the battery:** at 20 presses per charge and 30 s to recharge, mashing CLOCK 1,496 times would take about 37 minutes. Teams *must* find the cycle and do the arithmetic. 20 presses is enough to see one full cycle plus a few presses of confirmation.
- **Traps:**
  - Assuming "4 bits = 16 states" gives the wrong cycle (15 + 99 × 16 = 1599).
  - Off-by-one errors when counting the cycle.

### Hidden easter egg (on-brand with the reference)
Faint silkscreen text on the box PCB: `Q0 ← Q3 ⊕ Q2`. Use `color: transparent`; it appears on hover (`--muted`) or text selection (teal). Experts who spot it can compute the whole sequence without pressing anything.

### Answer (server only)
- key: `press`
- client sends: the integer as a string, trimmed (e.g. `"1496"`)
- correct value: **`1496`**

### Hints (server only)
1. **(15)** "It only *looks* random. Write down all four LEDs after every press. Does the box ever come back to 0001?"
2. **(25)** "The box repeats itself every 15 presses (it never shows 0000). If all-ON appears at press p, it appears again at p+15, p+30, …"
3. **(35)** "All four LEDs are ON for the first time after exactly 11 presses."

---

## 4. Build checklist (per game)

- [ ] Folder `games/<id>/` with `meta` + `mount(root, ctx)`, CSS scoped under `.game-<id>`
- [ ] Box simulation in the client; **no answer string and no hint text** anywhere in the game folder
- [ ] `answers.js` (moved to `server/answers/<id>.ts` at integration) holds the key, the correct value and the 3 hints exactly as above
- [ ] The client builds the answer string in the exact canonical format above (uppercase ids for CP1, lowercase `none|in|out` for CP2, digits only for CP3)
- [ ] Wrong answer → `shake` + `flashRed`, a "Not quite" message, nothing else revealed
- [ ] `ctx.complete()` called once, after the server says correct
- [ ] Cleanup through `ctx.signal` (CP3's recharge timer especially)
- [ ] Test in `preview.html`: solve it once with the intended logic, and confirm one wrong answer is rejected

## 5. Quick answer card (for volunteers / admin only, do not commit to `games/`)

| CP | Game | Answer |
|---|---|---|
| 1 | The Sealed Gates | ALPHA NOR · BRAVO XOR · CHARLIE NOT B · DELTA NAND |
| 2 | Ohm Sweet Ohm | A 2 kΩ · B 5 kΩ · C 1 kΩ + diode centre → C |
| 3 | The Heartbeat Box | 1496 |
