# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Session handoff: current state (last updated 2026-11-25, night)

Read this first when starting a new session. Everything below is true as of the last push to `main` (commit `b979bb3`, "Add checkpoint 4: The Silent LED and Final Transmission Black Box games"; working tree clean, nothing unpushed).

**Event:** 2026-11-26 (the day after this update), 9:45 AM – 12:30 PM, EIE Dept, DES 5th floor. 25–30 teams of 2–4 on their own laptops, a leaderboard on a projector, a 45-minute run per team. Deadline pressure is high.

### Status: the framework is complete and live; 15 of 17 games are real
- **Live site:** https://black-box-beige-eight.vercel.app (Vercel project `black-box`, team "Akash 's projects" `team_IURVhrl4zJjR8e7i9VcZmvTR`; deploys automatically on every push to `main`). Player page `/`, control desk `/admin`, game sandbox `/admin#test`, projector `/admin#projector`.
- **Verified live by Akash (2026-11-25):** registration, start, placeholder game, volunteer step, warning, `/admin` and projector all work against the real Upstash database. `/api/admin/test` was confirmed deployed (commit `2064eeb`). **Not yet confirmed:** that the last push (`b979bb3`: checkpoint 4, Heartbeat ⇄ Ohm Sweet Ohm swap, 8 s Solved fallback) deployed and that the new games play correctly on the live site. Akash checks that himself; if Vercel did not deploy it, see "Lessons" below.
- **Storage:** Upstash Redis created by Akash at console.upstash.com (not via Vercel → Storage). Vercel env vars set: `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `ADMIN_KEY`. Supabase/Aiven are **not** used. No `.env.local` exists on this machine, so `npm run dev` uses the in-memory store (if one is ever added with the Upstash vars, local dev and tests would hit the production database). `next start` refuses to run without the Upstash vars, so local testing is always `next dev`.

**Current play order (`lib/registry.ts`):**

| Checkpoint | Mini games (50 pts) | Black Box games (100 pts, 3 hints) |
|---|---|---|
| 1 | `01-server-routing`, `02-data-escape` (made easy 2026-11-26: 4 slides min, 696 winning states), `03-laser-bounce`, `04-micro-picross`, `05-frequency-sync` (Aayush) | `bb-sealed-gates` (Akash) |
| 2 | `mini-circuit-match`, `mini-led-echo`, `mini-morse-riddles`, `mini-logic-gates` (Akash's worktree), `06-codebreaker` (Aayush) | `bb-heartbeat` (Akash) |
| 3 (added 2026-11-26) | `11-anomaly-detection`, `12-memory-matrix` (moved from CP1), `08-towers-of-hanoi`, `09-hex-core-bypass` (moved from CP2) | `bb-diwali-lights` (The Diwali Lights Box, answer `RED,WHITE|GREEN|BLUE,YELLOW`) |
| 4 | `mini-dead-terminal`, `10-crypto-waveform`, `07-constraint-password`, `14-sonar-ping`, `13-gravity-node`, `15-cipher-wheels` | `bb-silent-led` (The Silent LED, Wheatstone bridge, answer `rx` = 4191) |
| 5 (finale) | none | `bb-final-transmission` (3 sealed op-amp modules + XY-scope finale; keys `alpha`/`beta`/`gamma`) |

The structure is now **25 games (5 checkpoints, 20 mini + 5 Black Box), max 1500 pts** (`CHECKPOINTS = 5`, `TOTAL_SLOTS = 25` in `lib/config.ts`; `lib/registry.ts` lists each checkpoint as `{ mini, blackbox }`, gives every slot `of` = games in its checkpoint, and exports `CHECKPOINT_SIZES` and `MAX_POINTS`; `GAMES_PER_CHECKPOINT` no longer exists). Both CP4 games were built by agents in `.claude/worktrees/` on branches `game/bb-silent-led` / `game/bb-final-transmission` and copied in; README in each folder. GameHost's Solved-box fallback is now **8 s** (was 1.5 s) because Final Transmission's finale takes ~5 s before `ctx.complete()`. Timer stays 45 min (Akash's call).

- The Black Box games came from Akash's `feat/blackbox-games` branch (merged); design notes in `games/BLACKBOX_GAMES_DESIGN.md`. Answers checked: Sealed Gates `NOR,XOR,NOTB,NAND`; Ohm Sweet Ohm arms 2/5/1 kΩ, diode on C "out"; Heartbeat `1496` (LFSR period 15, first all-on at press 11). On 2026-11-25 Akash swapped them: Heartbeat is now CP2's Black Box and Ohm Sweet Ohm CP3's; on 2026-11-26 Ohm Sweet Ohm was taken out of play (folder and `server/answers/` file stay, unwired) and The Silent LED became CP3's Black Box (comments inside `server/answers/bb-heartbeat.ts` still say "CP3"; harmless).
- **CP4 games (2026-11-25):** specs written by Akash, each built by an agent in its own worktree (`.claude/worktrees/agent-*`, branches `game/bb-silent-led` and `game/bb-final-transmission`, never pushed), then copied onto `main` with `git checkout <branch> -- games/<id>`. The Silent LED: R1 1 kΩ, R2 3.3 kΩ, balance at R3 = 1270 → Rx 4191; the meter shows `0.000` only at 1270 (verified 0–9999); the game sends whole ohms (kΩ input converted). Final Transmission: module data is an encoded blob in `content.js`, maths in `sim.js` (no DOM); readings verified by node script; the finale (~4.7 s) runs before `ctx.complete()`. Both solved once in 🎮 Test a game locally. `.claude/` is excluded in `tsconfig.json`, `eslint.config.mjs` and `.git/info/exclude` so the agent worktrees don't break checks; they can be deleted (`git worktree remove`).
- Aayush's 4 minis were **copied** (not merged) from his `aayush` branch: that branch is a separate standalone Next 15 + Tailwind app built on an old commit (`src/app`, its own `package.json`, games 05–12 are empty stubs) and **must never be merged**. Only `src/components/games/0N-*/` folders follow the contract. Three agents reviewed them: `meta.kind`/`answerKeys` added; answers verified by exhaustive search (Server Routing 1 accepted state, Data Escape **444** states as a `string[]`, Laser Bounce 1, Micro Picross 1); Server Routing's Verify button and Micro Picross's per-click check were fixed so a game only calls `checkAnswer` when its own rule check says the board is solved (normal play can never hit the 5-wrong-tries lock). Each game's `README.md` contains its answer; that is fine (never bundled, repo private).
- The 5 `mini-*` games were copied (`git checkout origin/feat/blackbox-games -- …`) from commit `515ccc4` on `feat/blackbox-games` (that commit's own registry placed them in CP1; ignore it). Solutions for them are in `game-detail.md`. Reviewed by agents: answers verified by script, in-game lock timers changed 30 s → 15 s to match the server, extra Morse synonyms, Circuit Match small-phone CSS. `mini-anagram` (answers CIRCUIT / INDUCTOR / OSCILLATOR / MULTIPLEXER; word 4 has a decoy A) and `mini-logic-gates` (Y = A'B + B'C', table `10111000`, expression rule `<table>:<letters>` with ≤4 letters, minimum verified by search) were copied on 2026-11-25 from **untracked** files in the games worktree (lock timers fixed 30 s → 15 s; Anagram's Submit only fires at the answer's length). Logic Trace replaced `mini-signal-decode`, whose folder and `server/answers/` file stay in the repo unwired. `mini-spot-difference` also exists untracked in the worktree, not integrated. Laser Bounce fix: the drag ghost was never removed after a drop (`dragCtx` nulled before `removeDragGhost()`), leaving stray mirror copies floating over the page; also pointer capture so releasing outside the game ends the drag.
- The **2 placeholder minis** (checkpoint 3, games 3–4) use `games/demo-mini` (answer `BLACKBOX`), which prints its answer on screen: **they must be replaced before the event**. `games/demo-blackbox` is no longer used by the registry.
- `scripts/api-test.mjs` has a `SOL` table with one valid `[key, value]` for slots 0–4 (CP1 minis), and uses the Sealed Gates answer for slot 5 and the 9 `mini-circuit-match` pairs for slot 6 (last pair sent 3× in parallel). Update it whenever those slots change.

### Changes on 2026-11-25 (late; all pushed)
- **Activity log removed** (no `bb:log` list, no `logEvent`, no Activity panel on `/admin`; the overview no longer returns `log`).
- **No volunteers / puzzle pieces.** The after-game overlay is now `SolvedOverlay`: "Solved! Answer verified. The next game is unlocked." + "Continue to the next game →". The internal phase is still called `volunteer` and the route `/api/continue` (API contract unchanged). Never put "raise your hand", "volunteer" or "puzzle piece" on screen; say "organiser" only where a human really is needed (reinstate, rejoin code).
- **Instant Solved box:** the solving `/api/answer` reply includes `state`, which `GameHost` applies when the game calls `ctx.complete()` (fallback 8 s), with no extra `/api/state` request.
- **CP1 difficulty (2026-11-25, Akash):** Micro Picross (game 4) stays the original 5×5 (a 7×7 version was tried and reverted). **Data Escape** (game 2) has a new layout needing **14 slides** (was 10): 5346 reachable states, 1488 winning states in `server/answers/02-data-escape.ts`. **Laser Bounce** (game 3): the corner fixed mirror P1 at (0,5) became a 4th inventory mirror (only P2 fixed); same unique answer `0,5:3|2,1:2|2,3:3|5,1:1|5,5:0` (verified by an exhaustive beam search; removing P2 too would allow 2 solutions). `scripts/api-test.mjs` `SOL[1]` updated.
- **Fewer Redis commands:** team cookie is now `<teamId>.<secret>` (one HGETALL per request, no `bb:token:*` lookup; old cookies are invalid → those test teams need a rejoin code); wrong-try counter sets its expiry only on the first miss; `/admin` polls every 5 s, the projector every 10 s, and neither polls while the tab is hidden.

### The Qualifier (`/quiz`, round 1, added 2026-11-25, pushed 2026-11-26)
A separate 20-question MCQ qualifier in the same app, with its own light minimal theme (Instrument Serif + Inter, paper colours, everything scoped under `.qz` in `app/quiz/quiz.css`; none of the neon theme). Player page `/quiz`, results desk `/quiz/admin` (same `ADMIN_KEY` login as `/admin`). Akash and the organisers pick and announce the teams who go through by hand, then hand out the Black Box link themselves; the desk only ranks them. Round 1 and round 2 do not know about each other (separate cookie `bb_quiz`, separate Redis keys), so a qualifier team registers again on `/`.
- **Status:** pushed to `main` as commit `1580169` ("Add The Qualifier…"), which contains **only** the 19 quiz files (Akash: "i want only the quiz to go live"); round 2 edits that were uncommitted in the working tree at the time were deliberately left out. Live at https://black-box-beige-eight.vercel.app/quiz and `/quiz/admin`. **Not yet confirmed** that Vercel deployed it or that it works against the real Upstash database; Akash checks that himself.
- **Verified locally (in-memory store):** 35-check API script (registration, duplicate names, no answers leaked, stable shuffle, autosave and changing answers, wrong/right PIN rejoin, tab-switch debounce, scoring 15/20 → 16/20, auto-submit past the deadline, CSV, cookie separate from round 2), then a 6-check rerun after the desk became read-only; the pages were checked in Chrome; `npm run build`, lint and the `.next/static` grep pass; the pushed commit type-checks on its own (temporary worktree). Not tested on a phone. The test scripts lived in the session scratchpad and are gone; rewrite one from these routes if needed: `POST /api/quiz/team {name, members}` (GET = state), `/api/quiz/rejoin {name, pin}`, `/api/quiz/start`, `/api/quiz/answer {q, o}` (`o` = original option index), `/api/quiz/submit`, `/api/quiz/away`, `GET /api/quiz/admin/overview`, `GET /api/quiz/admin/export`.
- **Answer key** (original A–D order, as Akash supplied it): 1 B, 2 C, 3 C, 4 B, 5 B, 6 C, 7 B, 8 B, 9 B, 10 B, 11 C, 12 A, 13 C, 14 B, 15 B, 16 A, 17 B, 18 C, 19 B, 20 C. All 20 were checked by hand. The "(Correct — …)" explanations from his Google Form were dropped, and `\rightarrow`/`\Omega` became → and Ω.
- **Files:** `lib/quiz-config.ts` (duration 20 min, 1 pt per correct, no negative marking), `server/quiz/questions.ts` (server-only; `answer` = original option index), `server/quiz/quiz.ts` (all logic; Redis keys `q:*`, fully separate from `bb:*`), routes `app/api/quiz/*`, UI `components/quiz/QuizApp.tsx` + `QuizAdmin.tsx`.
- **Rules:** register (name + optional members) → 4-digit team PIN shown (rejoin on another laptop = name + PIN, 6 wrong tries → 10 min lock) → Start → server-timed paper, question and option order shuffled per team (seeded by team id, stable on refresh), answers autosave and stay editable → Submit (two-tap) or auto-submit at the deadline (the server also finalises expired papers on any read). The team never sees its score. Ranking: score ↓ then time taken ↑.
- **Lenient anti-cheat (Akash's call):** no fullscreen, copying allowed; tab switches are only counted (3 s debounce) and shown on the desk and gently to the team, never penalised.
- **Desk is read-only (Akash, 2026-11-26: "remove all the risky operations… we dont need any operations"):** live ranked table (rank, team + members, status, score, answered, time taken or time left, tab switches, team PIN), search, CSV export; polls every 5 s while visible. The Manage dialog (+2/+5 min, submit now, reopen, reset, delete), the open/close switch and the `/api/quiz/admin/action` route were removed; the qualifier is always open. The PIN column exists because the PIN used to be shown only in that dialog: an organiser reads it out to a team that lost its tab. Do not add admin operations back unless Akash asks.
- **Test teams can't be deleted from the site.** Any test on the live `/quiz` stays on the leaderboard; remove it in the Upstash console: delete `q:team:<id>`, `q:ans:<id>` (and `q:away:<id>` / `q:pinfail:<id>` if present) and the team's field in the `q:names` hash. Use an obvious test name such as "zz test".

### What to do next (in order)
1. **Check the last deploy** (if Akash reports a problem): Vercel deployment for `b979bb3`, then `/admin` → 🎮 Test a game → play The Silent LED and Final Transmission to the end (also on a phone width). Old test teams now count 17 games; reset or delete them.
2. **Fill the 2 remaining mini slots** (CP3, games 3–4) as games arrive from Aayush (tell him: one game per folder `games/<id>/`, branched from current `main`, following `games/GEMINI.md`; no separate app) or from Akash's games worktree. For each game, follow "Integrating a game" below, including the answer verification step. If no real game is ready in time, Akash must decide what to do with those slots (e.g. reuse existing games or ship placeholders with the answer hidden); ask him, don't decide.
3. **Remove placeholders** once all 17 slots have real games (delete `games/demo-mini`, `games/demo-blackbox`, their `server/answers/` files and loader lines; update `scripts/api-test.mjs` slots 5+).
4. **Rehearsal** with several laptops and a phone hotspot: fullscreen start (only testable by hand), Alt+Tab warning → elimination → reinstate from `/admin`, rejoin code on a second laptop, projector on the real projector, CSV export, and a full play-through of every game in 🎮 Test a game.
5. **Before doors open:** delete all test teams from `/admin` (Manage → Danger zone → Delete team), open the Upstash dashboard as a fallback view, open `/admin` on one laptop and the projector view on another (avoid extra admin tabs). For the qualifier: remove any live test teams in Upstash (see "The Qualifier"), and keep `/quiz/admin` open on one laptop.

### Decisions made (final unless Akash changes them)
- Timer **45 min** per team, server-enforced. Hints **15 / 25 / 35** pts in order (games read `ctx.hintCosts`; `ctx.buyHint()` also returns `cost`). Fullscreen exits and tab switches share **one** violation count: warn on the 1st, **eliminate on the 2nd**; only an admin can reinstate (resets violations to 0).
- Brute force: **5 wrong answers in a row** to the same text/exact question lock that question for **15 s**; click (`circle`) answers lock after 8 misses; card `pairs` never lock. The player sees a red countdown banner. Values: `WRONG_TRIES_BEFORE_LOCK`, `COOLDOWN_MS` in `lib/config.ts`.
- The app is **TypeScript**; games stay plain JS. Branding text lives in `EVENT` in `lib/config.ts`: "Black Box", TECHFEST 2026, Dept. of Electronics & Instrumentation Engineering, tagline "Decode • Innovate • Overcome", motto "You can't see inside, but you MUST figure it out". Prizes ₹5000 / ₹3000 / ₹2000; teams of 2–4, open to all branches. Akash said "design the things yourself" for screen copy. Never say "round" on screen.
- Admin page brief: "make it convenient for handling things under event stress" (built, see below).
- **Akash builds games too**, alongside Aayush, in a separate git worktree `C:/Users/User/techfest-games` with its own Claude Code session that he guides himself (following `games/GEMINI.md`, one `game/<id>` branch per game). The framework session (this folder, branch `main`) must never switch branches here or edit that worktree. Aayush must be told about the hint-price change (15/25/35, `ctx.hintCosts`) if Akash has not done so yet.

### How it is built
- **Server (`server/`, all `import 'server-only'`):** `store.ts` (Upstash REST client with `automaticDeserialization: false`, so replies are raw Redis values: HGETALL comes back as a flat `[field, value, …]` array, handled by `strRecord()`; plus an in-memory store used automatically in dev when no Redis env vars are set), `teams.ts` (all game rules; Redis key layout documented at its top; idempotency via HSETNX/SADD; team cookie `<id>.<secret>`), `judge.ts` (answer types `text`/`exact`/`pairs`/`circle`, lock limits), `games.ts` + `server/answers/<id>.ts|js` (answers + hints), `auth.ts` (team cookie `bb_team`; admin cookie `bb_admin` = HMAC of `ADMIN_KEY`; admin login rate-limited per IP), `http.ts` (`route()` wrapper → `{ error: code }`; it calls `unstable_rethrow` so Next's internal signals are not swallowed).
- **Player routes:** `POST /api/team {name}` (register, sets cookie; GET = state), `POST /api/team/rejoin {name, code}`, `GET /api/state`, `POST /api/start`, `POST /api/answer {slot,key,value}` → `{correct, completed?, cooldownMs?}`, `POST /api/hint {slot}`, `POST /api/violation {kind:"fullscreen"|"blur"}` (2.5 s server debounce), `POST /api/continue {slot}` (volunteer step; the next game stays locked until it is called). All POSTs require `Content-Type: application/json`.
- **Admin routes (admin cookie):** `POST /api/admin/login {password}`, `/logout`, `GET /api/admin/overview` (ranked teams in one poll), `GET /api/admin/export` (CSV), `POST /api/admin/action {action, teamId, …}`: `reinstate`, `addTime {minutes}`, `adjustScore {delta}`, `skipGame` (completes the current game with 0 pts), `rejoinCode` (6 digits, 10 min, single use; moves a team to another laptop), `resetTeam`, `deleteTeam`. Registration is always open (the open/closed toggle was removed on 2026-11-26). `POST /api/admin/test {action:"check"|"hint", gameId, key/value | index}` backs the **"🎮 Test a game"** sandbox (`/admin#test`, `components/admin/GameTester.tsx`, `gt-` CSS): any registry game, judged by the real server answers, free hints, no team / score / Redis writes; overview polling pauses while it is open.
- **State `phase`:** `ready` → `playing` ⇄ `volunteer` → `finished`, or `timeup` / `eliminated`. Slots are 0–16; the playable slot is `completed`, and only when `acked === completed`.
- **Shared/public code (`lib/`):** `config.ts` (all event constants), `registry.ts` (slot order: each checkpoint is `{ mini: [...], blackbox: [...] }`, minis first; exports `SLOTS` (each with `checkpoint`, `game`, `of`, `kind`), `CHECKPOINT_SIZES`, `MAX_POINTS`; it throws if the counts don't match `CHECKPOINTS`/`TOTAL_SLOTS` in `config.ts`), `client/api.ts` (fetch helper, `PlayerState` type), `client/games.ts` (**explicit static map** of game loaders plus each game's `game.css` import; never use a template-string `import()`, which would bundle `answers.js`).
- **Player app (`components/play/`, styles `app/play.css`, `fw-` prefix):** `PlayApp.tsx` (state machine + anti-cheat listeners), `GameHost.tsx` (the `ctx` from `games/GEMINI.md`; cooldown banner), `Header.tsx` (timer synced via the `serverNow` offset, score, one progress pill per game grouped by checkpoint, Black Box pills marked `is-bb`), `Lobby.tsx` (register / rejoin, `CircuitArt` SVG), `Briefing.tsx` (rules + "Enter fullscreen & Start"), `Overlays.tsx` (volunteer + checkpoint banner, fullscreen gate/warning, time up, eliminated, finish), `hooks.ts` (`useNow` via `useSyncExternalStore`, because Next 16 refuses `Date.now()` during prerender). Polls `/api/state` every 30 s while playing, every 5 s when eliminated / time up. `ctx.progress` = sessionStorage key `bb:p:<startedAt>:<slot>`. A refresh drops fullscreen but is not a violation (a "Back to fullscreen" gate appears). Blocks F12, Ctrl+Shift+I/J/C, Ctrl+U and right-click.
- **Admin app (`components/admin/AdminApp.tsx`, styles `app/admin/admin.css`, `ad-`/`pj-` prefixes):** control desk (stats, red eliminated alert with one-tap Reinstate, searchable team table, Manage modal with ±time / score fix / skip game / rejoin code / reset / delete, two-tap confirm on risky buttons, CSV, "CONNECTION LOST" indicator). Projector at `/admin#projector`: two columns above 12 teams, fits ~28 teams at 1080p.

### Integrating a game (3 files + review)
1. `lib/registry.ts`: put the game id in its checkpoint's `mini` or `blackbox` list (`kind` comes from the list). If the total changes, update `CHECKPOINTS`/`TOTAL_SLOTS` in `lib/config.ts`.
2. `lib/client/games.ts`: add `import "@/games/<id>/game.css";` and a loader line `"<id>": () => import("@/games/<id>/index.js"),`.
3. `server/games.ts`: create `server/answers/<id>.ts` (`import "server-only";`, `import type { AnswerRule } from "../judge";`, `export const ANSWERS: Record<string, AnswerRule>`, plus `export const HINTS` with exactly 3 strings for Black Box games only; see `server/answers/bb-heartbeat.ts`), import it and register `{ answers, hints }`. Every key in `ANSWERS` must be solved for the game to complete, so the keys must match the game's `meta.answerKeys`.

The originals may stay in `games/<id>/` for `preview.html`; they are safe only because no client code imports them. After `npm run build`, confirm that no answer or hint text appears in `.next/static` (for example `grep -rl "<a distinctive hint phrase>" .next/static` must print nothing).

**Review checklist that caught real bugs this session (do it for every game):**
- `meta` has `id`, `kind`, `title`, `answerKeys` (Aayush's games lacked `kind`/`answerKeys`).
- **Answer completeness:** when the answer is a whole board state, write a node script that reuses the game's own rules/serialisation, enumerate every state the game treats as solved, and make the server rule a `string[]` of all of them (Data Escape's original list had 160 of the 444 valid states). Text rules are compared after `trim().toUpperCase()`.
- **Lock safety:** the game must call `ctx.checkAnswer` only when the answer could be right (its own rule check passes) or on an explicit submit; calling it after every click locks the team after 5 moves.
- Exactly one `ctx.complete()`, listeners on `ctx.signal`, CSS scoped under `.game-<id>`, no import of `answers.js`/`hints.js`, no literal solution in client code.
- After wiring: `npx tsc --noEmit`, `npm run lint`, `npm run build`, the `.next/static` grep, `node scripts/api-test.mjs` (update `SOL` if slots 0–3 change), then open the game in **🎮 Test a game** locally and solve it once.
- A branch that does not follow the contract (like `aayush`): copy only the game folders with `git show origin/<branch>:<path> > games/<id>/<file>`; never merge it.

**Parallel work:** Akash asked for agents to speed up integration. A pattern that worked: the lead copies the folders and edits the shared files (`lib/registry.ts`, `lib/client/games.ts`, `server/games.ts`, `scripts/api-test.mjs`); each agent owns one or two game folders plus their `server/answers/<id>.ts` and does the review/verification above; then the lead builds and tests.

### Lessons from this session
- The in-memory dev store returns objects, while Upstash in raw mode returns arrays: that bug only showed up live. Keep `strRecord()` tolerant, and verify on the live site after any `server/store.ts` change.
- Next 16.4 differs from older versions (`cacheComponents` is on): read `node_modules/next/dist/docs/` before using an API. `Date.now()` or random values during a client component's render break the prerender; use `useNow()`.
- Browser automation cannot enter fullscreen (no trusted user gesture). To test the game area with Chrome automation, inject `[role=alertdialog]{display:none!important}` to hide the fullscreen gate.
- `TaskStop` on a background `npx next dev` can leave the Node server running. Free the port in PowerShell: `Get-NetTCPConnection -LocalPort 3123 -State Listen | % { Stop-Process -Id $_.OwningProcess -Force }`.
- Long Bash heredocs sometimes fail in this harness, and Python strings break on Windows paths (`\U`): write files with the Write/Edit tools instead.
- **Vercel sometimes misses a push** (no deployment is created at all, not even a failed one). Check with the Vercel connector (`list_deployments`, project `black-box`, team id above, filter by `sha`); if nothing exists, push an empty commit (`git commit --allow-empty -m "Trigger Vercel deployment"`) to retrigger. Deployments from Aayush's commits show as BLOCKED (Hobby plan, non-member author); that is expected and harmless for non-`main` branches.
- `next dev` on `/admin` can fall into an endless HMR reload loop after the dev server has been restarted or `next build` was run while a tab stayed open. It is not a code bug (it also happened with the old code): stop the server, start it again and reload the tab.
- Navigating Chrome automation to the same URL with only a different `#hash` does not reload the page; run `location.reload()`.
- Local admin login for tests: `ADMIN_KEY=test-admin-key-123` (dev only). The real `ADMIN_KEY` is Akash's; never type it.
- **Two sessions can share this working tree** (a framework/game session and the qualifier session both edited `main` on 2026-11-25/26, and one pushed in between). Before committing, run `git status`, stage your own files by explicit path (never `git add -A`), and leave the other session's changes alone. A build of the working tree includes their uncommitted edits, so to prove the commit stands on its own, type-check it in a temporary worktree (`git worktree add --detach <tmp> <sha>`, a junction to `node_modules`, `node node_modules/typescript/bin/tsc --noEmit`). `next build` can't run there: Turbopack refuses a `node_modules` outside the workspace root.
- After deleting an API route, `tsc` and `next build` fail on stale `.next/dev/types/validator.ts` left by `next dev`; delete `.next/dev/types` (generated) and rebuild.
- To give a route a different look (e.g. `/quiz`), its nested layout adds its own fonts with `<link rel="stylesheet" precedence="default">` (React hoists it into `<head>`) and overrides the dark root body with `body:has(.qz)`; nothing from `games/_shared/theme.css` is used there.

### How Akash likes to work
- Ask him design questions before building; he answers in batches. Explain trade-offs plainly and recommend one option. Keep things simple (he rejected Supabase, Clerk and extra services).
- **Commit or push only when he asks** (he usually says "push to main"). Work directly on `main` in this folder. On "push to main": commit, push and report; **do not poll the live site** waiting for the deploy (he interrupted that once and said "just push dont wait for live").
- He asks "is it too heavy?" before features: give an honest size estimate and plan first, build after he says go.
- He tests on the live site himself and pastes Vercel log lines when something breaks.

**Environment notes:** Windows 11; Git Bash and PowerShell are available. The `gh` CLI is not logged in, but `git push origin main` works (credential manager). The GitHub repo (`Thsky-21/black-box`) is private. Node 24, npm 11. The spelling of Aayush's name is not confirmed.

## Project status

See the session handoff above for what is built. Besides the Next.js app (`app/`, `lib/`, `server/`), the repo has:

- `BLACKBOX_ROUND2_REFERENCE.md`: design spec extracted from the reference site
- `CLAUDE.md` (this file): rules for Akash / Claude Code
- `games/GEMINI.md`: rules for Aayush / Antigravity (the games contract)
- `games/_shared/theme.css`: shared design tokens, `bb-` classes and `bb-` animations (same content as `games/GEMINI.md` §11)
- `games/<game-id>/`: one folder per game, added through `game/<id>` branches by Aayush or Akash's games worktree. Currently: Aayush's `01-server-routing`, `02-data-escape`, `03-laser-bounce`, `04-micro-picross`; Akash's `bb-sealed-gates`, `bb-ohm-sweet-ohm`, `bb-heartbeat` (+ `games/BLACKBOX_GAMES_DESIGN.md`); Akash's `mini-circuit-match`, `mini-led-echo`, `mini-morse-riddles`, `mini-signal-decode`, `mini-dead-terminal` (+ `game-detail.md`); and the placeholders `demo-mini` (still in 3 slots) and `demo-blackbox` (unused)
- `scripts/api-test.mjs`: 56-check end-to-end API test (local dev server only; see Commands)

Remote: `origin` → https://github.com/Thsky-21/black-box.git, default branch `main`.

**Stack (decided):** Next.js (App Router) deployed on Vercel. Route handlers under `app/api/` provide the team, checkpoint and leaderboard APIs, with **Upstash Redis** for storage (no other database, no auth library). Games stay as plain ES modules in the root `games/` folder. The framework loads them on the client with a dynamic `import()` and calls `mount(root, ctx)` (see `games/GEMINI.md`). Do not convert games into React components.

## Game structure & scoring (decided; replaces the reference's 8 checkpoints)

- **5 checkpoints.** Checkpoints 1–2 = **5 mini games + 1 Black Box game** each; checkpoint 3 = **4 mini + 1 Black Box** (Diwali Lights); checkpoint 4 = **6 mini + 1 Black Box** (Silent LED); checkpoint 5 (finale) = **1 Black Box game** (Final Transmission). In total: **20 mini games and 5 Black Box games (25 games total)**.
- **Wording on the site:** always say **"checkpoint"** (e.g. "Checkpoint 2 of 5 · Game 3 of 6", "Checkpoint 5 of 5 · Game 1 of 1"). Never use the word "round" in the UI.
- **Points:** each mini game = **50**, each Black Box game = **100**. Maximum without hints = 20×50 + 5×100 = **1500**.
- **Black Box game** = a logic puzzle from electronics. Inside it, a team may **buy up to 3 hints, in order, costing 15, 25 and 35 points** (a Black Box solved after 2 hints nets 60). Points are deducted on the server immediately, so buying hints also lowers the team's leaderboard position. Hint text is stored and served only by the server, revealed one at a time on purchase. A team that can't afford a hint can't buy it (score never goes below 0).
- **Ranking:** total points (descending), then **whoever reached that score first** (earlier `lastScoreAt` wins). The server sets `lastScoreAt` every time a team's points change upward. Computing this on read for ~30 teams adds no meaningful Redis load.
- **Timer:** each team starts on its own and has its **own timer that runs continuously through the whole game** (**45 minutes**). The server stores the start time and enforces the deadline; the client timer only displays it.
- **Anti-cheat:** exiting fullscreen **or** switching tab/window counts as a violation. **2 violations = eliminated** (warn on the first). Only an admin can undo an elimination from the admin page. Violation counts and elimination live on the server.
- **After each game:** a "Solved!" box with "Continue to the next game →" (no volunteers, no puzzle pieces).

## Teams & leaderboard (decided)

- **Storage: Upstash Redis only** (free tier, created at console.upstash.com). Do not add Supabase or any other database. Expected event load is roughly 30–60k commands in total (players poll every 30 s; each open admin/projector page polls every 5 s at ~35 commands per poll for 30 teams), a small fraction of the 500k/month free tier. Avoid leaving many admin tabs open.
- **No auth library.** Each team enters a team name in the lobby. The server rejects duplicate names and sets a random team token in an httpOnly cookie (see Security).
- **Admin access = one shared password** in the `ADMIN_KEY` env var. It protects the leaderboard API, the admin actions (e.g. undo elimination) and the `/admin` projector page. The projector page polls the leaderboard every ~5s.
- **The server records times itself** (never trust client timestamps). Writes must be atomic Redis operations and idempotent: completing the same game twice, or buying the same hint twice, must not double-count.

## Security rules (MANDATORY)

Anything sent to the browser can be read by a player, so correctness must never depend on hiding things in client code.

1. **Answers live only on the server**, in server-only modules (e.g. `server/answers/<game-id>.js`) guarded with `import 'server-only'`. During integration, move each game's `answers.js` there; it must never be imported by client code or end up in a client bundle. Black Box hint texts are treated the same way. Keep the GitHub repo **private**.
2. **The server checks every answer.** `ctx.checkAnswer(key, value)` calls `POST /api/answer`. The server normalises the input (trim, case) and replies only `{ correct: boolean }`, never the answer and never "how close".
3. **Only the server awards points.** A game is marked complete only when the server has seen all of its answer keys solved correctly. The client never tells the server "I finished" or "I scored".
4. **Brute-force protection:** limit attempts per team per answer key (a 15s lock after 5 wrong tries in a row), stored in Redis.
5. **Timer and elimination are server-enforced.** The server stores each team's start time and rejects answers after the deadline. Violations are reported to the server, which counts them and sets the eliminated flag; an eliminated team's requests are refused until an admin undoes it.
6. **Team identity = random token in an httpOnly, Secure, SameSite cookie**, set by the server after the team-name step. Scripts on the page can't read it, and it survives an accidental tab close.
7. **The admin password stays server-side**: `ADMIN_KEY` env var, never `NEXT_PUBLIC_*`, compared on the server with a constant-time check, login attempts rate-limited, HTTPS only (Vercel default).
8. **No leaks:** no production browser source maps (Next.js default), and never put answers or hints in error messages, logs or API responses.

Action-based games (card matching, spot the difference, sequences) also go through `ctx.checkAnswer`: they send the action (e.g. a card pair, or click coordinates) and the server decides. Client-side anti-cheat (fullscreen/tab detection, key blocking) is a deterrent only; volunteers supervising the room are the real defence.

## Event reliability

Event reliability requirements: deploy and rehearse with several devices the day before; keep the Upstash dashboard open during the event as a fallback view; the CSV export is the backup of results.

## Commands

```bash
npm run dev      # framework dev server, http://localhost:3000 (in-memory store when no Upstash env vars)
npm run build    # production build (also type-checks)
npm run lint
npx tsc --noEmit # type-check only

# /admin locally needs ADMIN_KEY. The API test needs a local server with the in-memory store:
ADMIN_KEY=test-admin-key-123 npx next dev -p 3123
node scripts/api-test.mjs http://localhost:3123     # 56 checks; refuses non-local URLs
```

Games are also tested on their own with a static server (they are plain ES modules, which need a server). Run it from the repo root:

```bash
python -m http.server 8000      # or: npx serve .
# play one game on its own:  http://localhost:8000/games/<game-id>/preview.html
```

Reviewing a game branch from Aayush or Akash's worktree (`gh` is not logged in, so use plain git; stay on `main` in this folder):

```bash
git fetch origin
git diff --stat main...origin/game/<game-id>    # must only touch games/<game-id>/
git diff main...origin/game/<game-id>           # read it against the games/GEMINI.md §9 checklist
git merge --no-ff origin/game/<game-id>         # on main; then wire it in (3 files), build, test locally
git push origin main                            # only when Akash asks
```

## Team & ownership (collaborative project)

Two people work on this repo with different AI tools. Respect the ownership boundaries. Akash also builds some games himself in a separate worktree (see the session handoff); a session building a game follows `games/GEMINI.md`, not the framework rules below.

| Person | Tool | Owns | Does not touch |
|---|---|---|---|
| **Akash** | Claude Code (this file) | Everything outside `games/<game-id>/`: the app shell, lobby, header/timer/progress pills, page state machine, `gameState` persistence, volunteer overlay, anti-cheat, answer checking, deployment, and `games/_shared/` (the shared theme) | Framework sessions: the inside of a game folder, except for small integration fixes agreed with the game's author. Akash's own game sessions (separate worktree) build games under the same rules as Aayush |
| **Aayush** | Antigravity (Gemini), guided by `games/GEMINI.md` | Everything inside `games/<game-id>/`: each game's mechanics, content, game-specific CSS and its standalone preview | The app shell, `games/_shared/`, other root files |

- **`games/GEMINI.md` is the contract with the games side.** It defines the folder layout, the `mount(root, ctx)` game interface, the CSS scoping rules and the git workflow Aayush follows. If the framework's needs change (e.g. a new `ctx` method), update `games/GEMINI.md` in the same commit and tell Aayush, so both sides stay in sync.
- **Integrating a game:** Aayush opens a pull request from a `game/<game-id>` branch. Review it against the `games/GEMINI.md` checklist (only touches its own folder, exports `meta` + `mount`, CSS scoped under `.game-<id>`, answers in `answers.js`, calls `ctx.complete()` exactly once). Then wire it in with the 3-file steps under "Integrating a game" in the session handoff, which also fixes its checkpoint order.
- **The framework provides, games never do:** the "Checkpoint N of 4 · Game M of N" label and H1 (from the game's `meta`), the timer, progress pills, volunteer overlay, checkpoint-complete banner, `sessionStorage` access, fullscreen/anti-cheat, and navigation between checkpoints.
- **The shared theme is defined in `games/GEMINI.md` §11** and lives at `games/_shared/theme.css`; it provides the design tokens, `bb-` utility classes and `bb-` keyframes. The framework should load the same file rather than duplicate the tokens. If you change the theme, update `games/GEMINI.md` §11 and `theme.css` together.
- The framework must implement the `ctx` object exactly as specified in `games/GEMINI.md`, including cleanup through `ctx.signal` and calling the returned `unmount()` when leaving a game.

## Goal

Build a timed, multi-checkpoint puzzle event website for a tech fest, modelled on https://blackbox-round2.vercel.app/. `BLACKBOX_ROUND2_REFERENCE.md` is the design spec for look, feel and mechanics, but our **structure, scoring and anti-cheat rules are the ones in "Game structure & scoring" above**, not the reference's 8 checkpoints / 45 minutes / 3 strikes. Read the reference before designing or implementing anything. It covers:

- the flow (lobby → 8 sequential checkpoints → finish page, 45-minute timer, elimination states)
- the visual system (dark neon palette tokens, Space Grotesk + JetBrains Mono, purple/teal duality, CRT terminal styling)
- each checkpoint's mechanic, rules, penalties and hidden hints
- the client-side anti-cheat (fullscreen enforcement, tab/blur detection, 3-strike elimination)
- the reference site's architecture and the improvements we want over it

## Design instructions (MANDATORY)

The overall design and theme of the site must be **the same as the reference site**: the same colours, the same coloured outlines and glows around boxes, the same hover and click animations, and the same feedback effects. Puzzle content and branding text should be our own, but the look and feel should match. When building any new screen or component, reuse the patterns below. Do not invent a new visual style.

### Theme & colours
Dark theme only. These tokens are already defined on `:root` in `games/_shared/theme.css`. The framework must load that file and use its variables (and its `bb-` classes and animations) everywhere. Never hard-code a new palette or redefine the tokens.

```css
--bg:#0a0a0f; --surface:#13131a; --card:#1a1a24; --border:#2a2a3a;
--purple:#7c5cfc; --purple-light:#a68dff; --teal:#00d4aa;
--amber:#f5a623; --red:#ff4757; --green:#2ecc71;
--text:#e8e8f0; --muted:#6e6e8a;
--font:'Space Grotesk',sans-serif; --mono:'JetBrains Mono',monospace;
```

- **Purple** is the primary brand colour and stands for "circuit / abstract / input focus". **Teal** stands for "real world / answer / highlight". Keep this pairing consistent.
- **Amber** = warnings and timed badges, **red** = errors and elimination, **green** = success and done.
- Terminal screens use their own green palette: `#00ff41` (bright), `#00d438` (text), `#006620` (dim), `#001200` (bars), on a `#000` background.
- Binary/LED "on" colour: `#00ff88`.

### Typography
- **Space Grotesk** (400/500/600/700) for all UI text and headings. **JetBrains Mono** (400/600) for timers, stats, codes, inputs that expect codes, terminal text and small labels.
- Section labels: 11px, weight 600, `letter-spacing:2px`, uppercase, `--purple-light` (e.g. `CHECKPOINT 3 OF 8`).
- H1: 30px bold. Subtitle: `--muted`, centred, max-width ~600px, line-height 1.6.
- Small uppercase labels with letter-spacing (1–3px) are used throughout for tags, stat labels and image labels.

### The "highlighted box" pattern (most important)
Almost every box is a **tinted fill plus a matching semi-transparent 1–2px border in the same hue**, with rounded corners. Use this formula:

```css
background: rgba(<hue>, .08–.12);
border: 1px solid rgba(<hue>, .25–.35);
border-radius: 10–16px;
```

| Box | Fill | Border | Radius |
|---|---|---|---|
| Instructions box | purple `.08` | purple `.25` | 14px |
| Timed / warning badge | amber `.10` | amber `.35` | 10px |
| Timer (normal → warn → danger) | purple `.12` → amber `.12` → red `.12` | matching `.35–.40` | 12px |
| Feedback: success / error / warning / info | green / red / amber / teal `.10–.12` | matching `.30` | 8px |
| Penalty banner | red `.12` | red `.30` | 12px |
| Checkpoint-complete banner | green `.10` | **2px** green `.50` | 16px |
| Anagram box | teal `.06` | **2px** teal `.25` + soft radial teal glow blob in a corner | 20px |
| Neutral cards, stat chips, diagram wrappers | `--card` | `--border` | 10–16px |
| Lobby card | `--card` | `--border` | 20px |
| Glass panel (LED panel) | `rgba(10,10,20,.7)` + `backdrop-filter: blur(16px)` | purple `.18` | 20px |

Inside instruction boxes, rules are **emoji-led rows** (🎯 🧠 🚨 ✅ ⏱) with `<strong>` in `--purple-light`.

### Glows & focus rings
- **Inputs:** `--surface` or `rgba(10,10,15,.65)` background with a `1.5–2px` border. On focus, the border turns `--purple` and gets a ring of `box-shadow: 0 0 0 3px rgba(124,92,252,.15)`. When correct, the border goes green with a green `.08` fill.
- **Hover on interactive frames:** the border becomes the full-strength hue and gets a `0 0 0 2–3px rgba(hue,.15–.25)` ring (e.g. a teal image frame, purple/teal cards).
- **Success glow:** a solved card briefly gets `box-shadow: 0 0 35px rgba(46,204,113,.35)`, and solved cards keep a green border.
- **Neon glow on "lit" things:** progress fills, LEDs, revealed slots and terminal buttons use coloured `box-shadow`/`text-shadow` (e.g. `0 0 8px #00ff88, 0 0 20px rgba(0,255,136,.4)`).
- **Terminal frame:** `2px solid #00ff41` with `box-shadow: 0 0 60px rgba(0,255,65,.15), 0 0 120px rgba(0,255,65,.05)`.

### Buttons
- **Primary:** `--purple` background, white text, `padding:13px 32px`, `radius:10px`, weight 600, `transition: all .2s`. On hover the background becomes `--purple-light`.
- **Green (Continue):** `--green` background with black text; hover `#27ae60`.
- **Gradient submit:** `linear-gradient(135deg, var(--purple), #5b2ee8)`. On hover it lifts with `translateY(-1px)` and `opacity:.88`.
- **Ghost/tinted buttons:** purple `.18` fill with a purple `.38` border and `--purple-light` text. On hover the fill becomes `.35` and the border `--purple-light`. Terminal buttons use the same idea in green.
- **Chips:** small tinted pills with monospace uppercase text. On hover they brighten. Used chips fade to `opacity:.2`.
- **Round LED buttons:** radial-gradient glossy fill with inset highlight/shadow. Hover: `scale(1.05)` and a coloured glow. Active (pressed): `scale(.98)` and an inset shadow. Flash: the `ledFlare` animation.

### Click / interaction animations
Use springy easing `cubic-bezier(.34,1.56,.64,1)` for things that pop in, and `cubic-bezier(.4,0,.2,1)` for flips and moves.

| Effect | Spec | Used for |
|---|---|---|
| `shake` | translateX 0 → -6px → 6px → 0, 0.3–0.35s, with a red border and a red `.18` ring | wrong answer in any input |
| `flashRed` | red `.18` overlay opacity 0 → 1 → 0, 0.4s | wrong click on an image or game area |
| `wpulse` | opacity 1 → .15 → 1, 0.5s | wrong card pair |
| 3D card flip | `perspective:900px`, `rotateY(180deg)` over .45s, `backface-visibility:hidden` | flip cards |
| Deal-in | from `scale(.55) translateY(40px)` and opacity 0, staggered ~55ms per card | card grids appearing |
| Shuffle | cards fly to the centre (rotate, `scale(.82)`), reorder, then fly back staggered ~28ms | card shuffle |
| `markerPop` | circle scales 0 → 1 with spring easing, green 3px border | correct click marker |
| `wrongMarkAnim` | red circle scales .5 → 1.2 → 1 and then disappears | wrong click marker |
| `ledFlare` | `brightness(2.2)` + `drop-shadow(0 0 25px currentColor)` at 50%, 0.5s | LED lighting up |
| `slotReveal` | `rotateY(90deg) scale(.5)` → normal with spring easing | revealed letter or slot |
| `tGlitch` / `glitch` | hue-rotate, brightness, translateX/skew jitter, or clip-path slices, 0.5–0.6s | terminal error, glitch text |
| `modalScale` | `scale(.9) translateY(20px)` → normal over 0.3s with spring easing | modals opening |
| `cntbeat` | scale 1 → 1.1 with a purple text-shadow glow, alternating | big countdown numbers |
| `blink` | opacity .4 with steps(1), 0.7s | timer in danger state, cursor |
| `pulse` / `pbig` / `bounce` / `spin` | gentle scale pulse / bob / slow rotate | hero emojis on overlays and the finish page |
| Progress fill | `transition: width .5s` with spring easing, gradient `purple → teal` or neon green | progress bars |

### Overlays & modals
- Full-screen overlays use `position:fixed; inset:0`, a background of `rgba(10,10,15,.88–.98)` and `backdrop-filter: blur(6–15px)`. Content is a centred column: a big animated emoji, a coloured title, muted text and one primary action.
- Modals use a `--card` panel with a 2px `--border`, 20px radius, `box-shadow: 0 30px 60px rgba(0,0,0,.5)` and the `modalScale` entrance. The close × is `--muted` and turns `--red` on hover.

### Signature screens & motifs
- **Header:** sticky `--surface` bar with a bottom border. The logo puts the second word in purple (`Black<span>Box</span>`). On the right are the timer pill and progress pills (28×5px, radius 3px): `--border` → `--purple` when active → `--green` when done.
- **CRT terminal:** black background, scanlines (`repeating-linear-gradient` with a green .025 tint every 4px), a radial vignette, a macOS traffic-light title bar on `#001200`, a pulsing status dot, a mono 12.5px body with thin green scrollbars and a blinking caret.
- **Inline SVG art:** circuit-trace line art in purple and wireframe globes in teal, drawn at low opacity (~.22) behind card text. Hand-drawn SVG circuit diagrams use purple gate outlines, junction dots and a teal output label.
- **Hidden-hint styling:** some hint text is `color: transparent` and appears only on hover (`--muted`) or text selection (teal `::selection`), and some ordinary words are secretly clickable.
- **Finish page:** a purple → teal 10% gradient background, a bouncing 🎉, and a 48px heading in purple → teal gradient text (`background-clip:text`).

### Layout
- Centred single column, `max-width: 860px`, main padding `40px 20px 60px`. Boxes are full-width inside it, and badges are capped around 560px.
- Responsive: grids drop columns under 680px (e.g. 7 → 4). Keep 16px side gutters on phones and no horizontal page scroll.
- `user-select: none` on the body, except where text selection is part of a puzzle.

## Architecture of the reference (the pattern to follow or improve on)

- **Single-page state machine.** Each checkpoint is a `.page` section; `showPage(id)` swaps the active one and the header progress pills track the stage. Navigation is strictly forward, and the back button is trapped.
- **One persisted `gameState` object** (stage, per-checkpoint done flags, absolute `timerEnd` timestamp, partial progress per puzzle, elimination/cheat counters). It is saved to `sessionStorage` after every change and restored on load, so a refresh resumes the run at the right stage.
- **Checkpoint completion handshake.** On a solve, `showVol(n, next)` opens the full-screen "raise your hand" volunteer overlay. Only when the player clicks Continue does `next()` mark the stage done, save, show the next page and run that page's `initCx()`. Any new checkpoint must plug into this same flow.
- **Data-driven puzzles.** Each checkpoint's content lives in a constant array (pairs, scenes, commands, words, riddles, bit rows) separate from its logic, so content can be swapped without touching mechanics.

## Proposed improvements over the reference

These came from the reference doc's suggestions section. Server-side answer checking and team names with a leaderboard are now **implemented**; the volunteer PIN was **rejected** (teams click Continue themselves). The rest still apply:

- Check answers on a server (e.g. Vercel serverless functions), not in client JS where they can be read.
- Add team name/ID entry in the lobby and record completion times for a leaderboard.
- Use our own image assets. Do not hotlink the reference's third-party images.
- Use our own puzzle content and branding. Do not copy the reference's content verbatim.
- Optionally, require a volunteer PIN on the "Got the piece — Continue" button.
