# mini-dead-terminal — The Dead Terminal

**What it is:** a locked CRT terminal (scanlines, vignette, traffic-light title bar, pulsing status dot, typed boot banner). Players type commands or click chips to probe five old processor cores listed by `help` (`z80`, `6502`, `8086`, `68000`, `sparc`). Each probe prints a staggered log dump. Every dump has several bracketed values, but only lines tagged `keyseg seg n/6 frag=[X] crc=PASS` hold real fragments; `crc=FAIL` segments and values like `[OK]`, `[2]`, `[D]`, `[WARN]` are decoys. Fragments arrive out of order; the `seg n/6` number gives each one's place. A sixth core, `4004`, is not listed in `help` and holds the last fragment. Win = `unlock <password>` (or the password field that opens after 5 probes) with the 6-letter word.

**Kind:** mini, any checkpoint.

**Answer keys:** `password` (text): the six `crc=PASS` fragments ordered by seg number.

**`ctx.progress` stores:** `{ probed: [core ids in run order], help: bool, wrong: n, lockUntil: ms timestamp, solved: bool }`. On refresh the banner, help output and every probed dump are re-printed instantly.

**Penalties/timers:** 3 wrong passwords in a row = 20 s in-game lockout (red `bb-penalty` banner, survives refresh). The server's 5-wrong → 30 s cooldown also applies.

**Hidden hints:**
- `bb-hidden-hint` line under the terminal: "help forgets the oldest core…".
- The `68000` dump has a comment naming core `4004`.
- `ls` lists `4004.core*` (unindexed); `history` shows the previous operator ran `4004`; `cat .last_session` names it too.
- `cat README.txt` explains the rules ("a bracket is not a key… checksums do not lie").
- The banner: "Each one knows its place. A fragment that fails its check is lying."

**Requests for Akash:** register `mini-dead-terminal` in `server/games.ts` (answers in `server/answers/mini-dead-terminal.ts`), in `lib/registry.ts`, and in the client game map. Note: the game calls `input.focus()` on the terminal; it never touches fullscreen.
