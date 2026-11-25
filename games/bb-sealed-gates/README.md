# bb-sealed-gates — The Sealed Gates

**What it is:** four welded boxes (ALPHA, BRAVO, CHARLIE, DELTA), each hiding one logic gate. Each box has switches A and B and one LED. Players probe all four input combinations, then label each box's teal "?" slot from an 8-gate palette (AND, OR, NAND, NOR, XOR, XNOR, NOT A, NOT B) and lock in all four at once. Win = all four correct.

**Kind:** Black Box, checkpoint 1. Spec: `games/BLACKBOX_GAMES_DESIGN.md` §1.

**Answer keys:** `gates` (text): palette ids in box order joined by commas, e.g. `AND,OR,XOR,NOTA`. A wrong answer says only "Not quite".

**`ctx.progress` stores:** `{ sw: [[a,b] ×4], picks: [id|null ×4], hints: [string] }` (switch positions, chosen gates, bought hint texts).

**Penalties/timers:** none in the game; the server's 5-wrong → 30 s cooldown applies (checkAnswer resolves false).

**Hidden hints:** none. Hints: 3 bought via `ctx.buyHint()` with an in-game confirm showing `ctx.hintCosts`.

**Requests for Akash:** register `bb-sealed-gates` in `server/games.ts` (answers in `server/answers/bb-sealed-gates.ts`), in `lib/registry.ts` as CP1 slot 5, and in the client game map.
