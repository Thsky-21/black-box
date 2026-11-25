# mini-logic-gates — Logic Trace

**What it is:** a hand-drawn SVG schematic of a "sealed controller board": inputs A, B, C, six gate symbols (NAND, OR, AND, NOR, OR, XOR) and one teal output **Y**. Step 1: the team fills in the 8-row truth table for Y (click a cell to toggle 0/1). Step 2 (unlocks after step 1): the team types Y as the **simplest** boolean expression (`*` or nothing = AND, `+` OR, `'` NOT; `!`, `~`, `·`, `∨` etc. also accepted). Win = both steps verified. Modelled on reference CP2 (Logic Gates) with our own circuit and two answer keys so judging is exact.

**Kind:** mini (50 pts). Suggested checkpoint 2.

**Answer keys:**
- `table` (text): the Y column for ABC = 000 … 111 as an 8-character string → `10111000`.
- `expr` (text): the client parses the typed expression and sends `"<its truth table>:<number of letters used>"`. Accepted: `10111000:4` (or fewer letters). So any equivalent expression with at most 4 letters passes (`A'B + B'C'`, `(A'+B')(B+C')`, `!A*B + !B*!C` …), and unsimplified ones (`A'(A+B) + (B+C)'` = 5 letters, `A'B + A'C' + B'C'` = 6) are rejected. Unreadable input is caught locally and does not count as a wrong try.

**Solution path:** G1 = NAND(A, A) = A' (both inputs tied to A) · G2 = A + B · G3 = G1·G2 = A'(A+B) = **A'B** · G4 = NOR(B, C) = **B'C'** · Y = G5 = G3 + G4 = **A'B + B'C'**. G6 (XOR of B, C) only feeds test point TP1 and is a decoy. Truth table (ABC 000→111): 1 0 1 1 1 0 0 0.

**`ctx.progress` stores:** `{ solved: {table, expr}, cells, typed, streak: {table, expr}, lockUntil: {table, expr}, wrong, legendSeen }`.

**Penalties/timers:** 5 wrong in a row on one step → that step locks for 15 s with a `bb-penalty` countdown (mirrors the server). After 2 wrong answers (if the legend hasn't been found) an amber nudge points at the drawing's corner and hidden text. After 3 wrong answers a teal "trace sheet" appears listing what is wired to what (not the gate types) and striking out the G6 decoy.

**Tricks / traps:**
- G1 is a NAND with **both inputs on the same wire** (= NOT A).
- **G6 is a decoy**: it only drives test point TP1, never Y.
- Two wires **cross without a junction dot** (B's drop line crosses C; C's branch crosses B's line to G6): not connected.
- Step 2 wants the *minimal* form: the consensus term `A'C'` is redundant, and `A'(A+B)` must be absorbed to `A'B`.

**Hidden hints:**
- The drawing's **title block** (bottom-right of the SVG, `DWG BB-LT-07 · REV B`) is secretly clickable (normal cursor) and opens a symbol legend (AND/OR/NAND/NOR/XOR + "a dot joins wires", "TP is not an output"). The instructions only say "every engineering drawing has a corner that explains it".
- Hover/selection-only lines: under the schematic (crossings without dots, test-point gate), under the truth table ("a gate fed twice by the same wire has only one opinion"), under the expression input (A' next to (A+B) keeps only B).

**Requests for Akash:** register `mini-logic-gates` in `server/games.ts` (answers already in `server/answers/mini-logic-gates.ts`), in `lib/registry.ts` and in the client game map. Note the `expr` key relies on the client computing the truth table + letter count of the typed expression; a player tampering with devtools could forge it, but the answer string itself is never in client code.
