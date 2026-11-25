# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Session handoff: current state (last updated 2026-11-25)

Read this first when starting a new session.

**Event:** 2026-11-26, about 1 hour, 25–30 teams playing on separate computers in one venue, a leaderboard on a projector. Deadline pressure is high: the site must be built, deployed and rehearsed before the event.

**Done so far**
- Reference site analysed: `BLACKBOX_ROUND2_REFERENCE.md`. To re-read the original source, run `curl -sL https://blackbox-round2.vercel.app/ -o <scratchpad>/index.html` (one ~4,400-line HTML file).
- Collaboration set up: Akash = framework (Claude Code), Aayush = games (Antigravity). `games/GEMINI.md` (the games contract) and `games/_shared/theme.css` are pushed to `main`. Aayush has been told to build from the latest `games/GEMINI.md`, one `game/<game-id>` branch and PR per game.
- **Akash also builds games (decided 2026-11-25),** alongside Aayush. He does this in a **separate git worktree**, `C:/Users/User/techfest-games`, with its own Claude Code session that he guides himself, following `games/GEMINI.md`, one `game/<game-id>` branch per game. The framework session (this folder, `C:/Users/User/techfest`, branch `main`) must not switch branches or edit that worktree. Game branches from Akash are reviewed and integrated exactly like Aayush's.
- Decided: Next.js App Router on Vercel, Upstash Redis only, no auth library, and all the rules in "Game structure & scoring", "Teams & leaderboard" and "Security rules" below.
- **Step 1 done (2026-11-25):** Next.js 16.4 (App Router, TypeScript, ESLint, no Tailwind) scaffolded at the repo root; `app/layout.tsx` loads `games/_shared/theme.css` + Google Fonts via `<link>` (not `next/font`, so family names match the theme tokens). `@upstash/redis` and `server-only` installed. Next 16 has `cacheComponents` on and differs from older versions: check `node_modules/next/dist/docs/` before using an API (see `AGENTS.md`).
- **Step 3 done (2026-11-25): the API.** Logic is in `server/` (all `import 'server-only'`): `store.ts` (Upstash wrapper, plus an in-memory store used automatically in dev when no Redis env vars are set), `teams.ts` (all game rules, Redis key layout documented at the top), `judge.ts`, `games.ts` + `server/answers/<id>.ts` (answers/hints), `auth.ts` (team cookie `bb_team`, admin cookie `bb_admin` = HMAC of `ADMIN_KEY`), `http.ts` (`route()` wrapper → `{ error: code }` replies). Public constants in `lib/config.ts` (incl. `EVENT` branding text) and `lib/registry.ts` (slot order; currently placeholder ids `demo-mini` ×4 + `demo-blackbox` per checkpoint; demo answers `BLACKBOX` / `NAND`). An end-to-end test (56 checks) passed against the dev server.
  - Player routes: `POST /api/team {name}` (register, sets cookie; GET = state), `POST /api/team/rejoin {name, code}`, `GET /api/state`, `POST /api/start`, `POST /api/answer {slot,key,value}` → `{correct, completed?, cooldownMs?}`, `POST /api/hint {slot}`, `POST /api/violation {kind:"fullscreen"|"blur"}` (2.5s debounce), `POST /api/continue {slot}` (volunteer step; the next game is locked until it is called).
  - State `phase`: `ready` → `playing` ⇄ `volunteer` → `finished`, or `timeup` / `eliminated`. Slots are 0–14; the playable slot is `completed` (only when `acked === completed`).
  - Admin routes (cookie): `POST /api/admin/login {password}`, `/logout`, `GET /api/admin/overview` (ranked teams + activity log + registration flag, one call per poll), `GET /api/admin/export` (CSV), `POST /api/admin/action {action, teamId, ...}` with `reinstate`, `addTime {minutes}`, `adjustScore {delta}`, `skipGame` (0 points, for a broken game/device), `rejoinCode` (6 digits, 10 min, moves a team to another laptop), `resetTeam`, `deleteTeam`, `setRegistration {open}`.
  - Brute force: text/exact 5 wrong in a row → 30s cooldown; circle 8 → 15s; pairs none.
- **Steps 4–6 done (2026-11-25): player screens, placeholder games, admin page.** Tested in Chrome on the dev server (in-memory store): register → briefing → game → wrong/right answer → volunteer overlay → refresh restores → hint purchase (score updates live) → Black Box → checkpoint banner → warning → elimination → admin reinstate → rejoin code → projector with 23 teams. No console errors; no answers/hints in `.next/static`.
  - Player app: `components/play/` (`PlayApp.tsx` state machine + anti-cheat, `GameHost.tsx` = the `ctx` from `games/GEMINI.md`, `Header.tsx`, `Lobby.tsx`, `Briefing.tsx`, `Overlays.tsx`, `hooks.ts`), styles `app/play.css` (`fw-` prefix). `app/page.tsx` renders it. Clock offset from `serverNow`; polls `/api/state` every 30s while playing, 5s when eliminated/time up. `ctx.progress` uses sessionStorage key `bb:p:<startedAt>:<slot>` (an admin reset starts clean).
  - Anti-cheat: fullscreenchange / visibilitychange / window blur → `/api/violation` (server debounces); blocks F12, Ctrl+Shift+I/J/C, Ctrl+U, right-click. A refresh drops fullscreen but is not counted: a "Back to fullscreen" gate appears. Automated browser clicks cannot enter fullscreen, so test that part by hand.
  - Admin: `/admin` → `components/admin/AdminApp.tsx`, styles `app/admin/admin.css` (`ad-`/`pj-`). Control desk (stats, eliminated alert with one-tap Reinstate, "waiting for a piece" queue, team table, Manage modal with two-tap confirm for risky actions, activity log, CSV, registration toggle) and projector view at `/admin#projector` (two columns above 12 teams; fits ~28 teams at 1080p).
  - Placeholder games `games/demo-mini` (answer BLACKBOX) and `games/demo-blackbox` (NAND, 3 hints) are framework-owned and must be replaced before the event.
  - **Integrating a game touches 3 files:** `lib/registry.ts` (slot order), `lib/client/games.ts` (its `game.css` import + loader line), `server/games.ts` + `server/answers/<id>.js` (answers/hints with `import 'server-only'`). The original `answers.js`/`hints.js` can stay in `games/<id>/` for `preview.html`; they are safe only because no client code imports them, so never add them to `lib/client/games.ts`.

**Decided 2026-11-25:** timer **45 minutes** per team; hints cost **15 / 25 / 35** (in order, 75 total; exposed to games as `ctx.hintCosts`, and `games/GEMINI.md` is updated; tell Aayush); violations share **one** count (2 = eliminated, warn after the 1st); the Next.js app is **TypeScript** (games stay plain JS).
- **Branding:** event name "Black Box" (logo `Black<span>Box</span>`), TECHFEST 2026, organised by the Dept. of Electronics & Instrumentation Engineering; tagline "Decode • Innovate • Overcome"; motto "You can't see inside, but you MUST figure it out". Teams of 2–4, open to all branches, no electronics experience needed. Prizes ₹5000 / ₹3000 / ₹2000. Akash said "design the things yourself" for lobby/finish copy. Never say "round" on screen.
- **Admin page:** Akash said "make it convenient for handling things under event stress". Plan: password login, big projector leaderboard view (toggle) plus an operator view with per-team action buttons (confirm before destructive ones), live activity log, CSV export, registration toggle.
- **Step 2 done (2026-11-25): deployed + Redis.** Akash deployed the site on Vercel and created an **Upstash** Redis database himself (console.upstash.com, not Vercel → Storage). He set `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` and `ADMIN_KEY` in the Vercel env vars. He briefly considered Aiven (TCP `rediss://`, which the Upstash REST client cannot use) and chose Upstash, so no other Redis backend exists. Supabase is **not** used. Production throws a clear error if the Redis vars are missing. Not yet verified: the API against the real Upstash database (the 56-check test ran on the in-memory store). The production URL is not recorded here yet.

**Next steps (planned order)**
1. Push, then verify the deployed site against Upstash: register a test team, play a placeholder game, check `/admin`, then delete the test team.
2. Integrate real games as their `game/<id>` branches arrive (Aayush + Akash's worktree), replacing the placeholders slot by slot.
3. Rehearse with several laptops and a phone hotspot: fullscreen, tab-switch warning, elimination + reinstate, rejoin code, projector.

**How Akash likes to work**
- Ask him the design questions before building. He guides decisions and answers them in batches.
- Commit or push only when he asks. He sometimes pushes himself.
- Explain trade-offs plainly and recommend one option. Keep the setup simple; he rejected extra complexity (no Supabase, no Clerk).

**Environment notes:** Windows machine; `gh` CLI is not logged in, but `git push` to `origin` works (credential manager). The GitHub repo is private. Aayush's name is spelled "Aayush" in the docs; this has not been confirmed.

## Project status

See the session handoff above for what is built. Besides the Next.js app (`app/`, `lib/`, `server/`), the repo has:

- `BLACKBOX_ROUND2_REFERENCE.md`: design spec extracted from the reference site
- `CLAUDE.md` (this file): rules for Akash / Claude Code
- `games/GEMINI.md`: rules for Aayush / Antigravity (the games contract)
- `games/_shared/theme.css`: shared design tokens, `bb-` classes and `bb-` animations (same content as `games/GEMINI.md` §11)
- `games/<game-id>/`: one folder per game, added by Aayush through pull requests (none yet)

Remote: `origin` → https://github.com/Thsky-21/black-box.git, default branch `main`.

**Stack (decided):** Next.js (App Router) deployed on Vercel. Route handlers under `app/api/` provide the team, checkpoint and leaderboard APIs, with **Upstash Redis** for storage (no other database, no auth library). Games stay as plain ES modules in the root `games/` folder. The framework loads them on the client with a dynamic `import()` and calls `mount(root, ctx)` (see `games/GEMINI.md`). Do not convert games into React components. Add the Next.js build/run commands below once the app is scaffolded.

## Game structure & scoring (decided; replaces the reference's 8 checkpoints)

- **3 checkpoints.** Each checkpoint = **4 mini games + 1 Black Box game**, played in that order. In total: 12 mini games and 3 Black Box games.
- **Wording on the site:** always say **"checkpoint"** (e.g. "Checkpoint 2 of 3 · Game 3 of 5"). Never use the word "round" in the UI.
- **Points:** each mini game = **50**, each Black Box game = **100**. Maximum without hints = 12×50 + 3×100 = **900**.
- **Black Box game** = a logic puzzle from electronics. Inside it, a team may **buy up to 3 hints, in order, costing 15, 25 and 35 points** (a Black Box solved after 2 hints nets 60). Points are deducted on the server immediately, so buying hints also lowers the team's leaderboard position. Hint text is stored and served only by the server, revealed one at a time on purchase. A team that can't afford a hint can't buy it (score never goes below 0).
- **Ranking:** total points (descending), then **whoever reached that score first** (earlier `lastScoreAt` wins). The server sets `lastScoreAt` every time a team's points change upward. Computing this on read for ~30 teams adds no meaningful Redis load.
- **Timer:** each team starts on its own and has its **own timer that runs continuously through the whole game** (**45 minutes**). The server stores the start time and enforces the deadline; the client timer only displays it.
- **Anti-cheat:** exiting fullscreen **or** switching tab/window counts as a violation. **2 violations = eliminated** (warn on the first). Only an admin can undo an elimination from the admin page. Violation counts and elimination live on the server.
- **Volunteer step:** teams click "Got the piece — Continue" themselves (no PIN).

## Teams & leaderboard (decided)

- **Storage: Upstash Redis only** (free tier, provisioned through Vercel → Storage). Do not add Supabase or any other database. Expected load is 25–30 teams for one hour, well under 10k Redis commands, which is a tiny fraction of the 500k/month free tier.
- **No auth library.** Each team enters a team name in the lobby. The server rejects duplicate names and sets a random team token in an httpOnly cookie (see Security).
- **Admin access = one shared password** in the `ADMIN_KEY` env var. It protects the leaderboard API, the admin actions (e.g. undo elimination) and the `/admin` projector page. The projector page polls the leaderboard every ~5s.
- **The server records times itself** (never trust client timestamps). Writes must be atomic Redis operations and idempotent: completing the same game twice, or buying the same hint twice, must not double-count.

## Security rules (MANDATORY)

Anything sent to the browser can be read by a player, so correctness must never depend on hiding things in client code.

1. **Answers live only on the server**, in server-only modules (e.g. `server/answers/<game-id>.js`) guarded with `import 'server-only'`. During integration, move each game's `answers.js` there; it must never be imported by client code or end up in a client bundle. Black Box hint texts are treated the same way. Keep the GitHub repo **private**.
2. **The server checks every answer.** `ctx.checkAnswer(key, value)` calls `POST /api/answer`. The server normalises the input (trim, case) and replies only `{ correct: boolean }`, never the answer and never "how close".
3. **Only the server awards points.** A game is marked complete only when the server has seen all of its answer keys solved correctly. The client never tells the server "I finished" or "I scored".
4. **Brute-force protection:** limit attempts per team per answer key (e.g. a 30s cooldown after 5 wrong tries in a row), stored in Redis.
5. **Timer and elimination are server-enforced.** The server stores each team's start time and rejects answers after the deadline. Violations are reported to the server, which counts them and sets the eliminated flag; an eliminated team's requests are refused until an admin undoes it.
6. **Team identity = random token in an httpOnly, Secure, SameSite cookie**, set by the server after the team-name step. Scripts on the page can't read it, and it survives an accidental tab close.
7. **The admin password stays server-side**: `ADMIN_KEY` env var, never `NEXT_PUBLIC_*`, compared on the server with a constant-time check, login attempts rate-limited, HTTPS only (Vercel default).
8. **No leaks:** no production browser source maps (Next.js default), and never put answers or hints in error messages, logs or API responses.

Action-based games (card matching, spot the difference, sequences) also go through `ctx.checkAnswer`: they send the action (e.g. a card pair, or click coordinates) and the server decides. Client-side anti-cheat (fullscreen/tab detection, key blocking) is a deterrent only; volunteers supervising the room are the real defence.

## Event reliability

Event reliability requirements: deploy and rehearse with several devices the day before; keep the Upstash dashboard open during the event as a fallback view; volunteers keep a paper log of puzzle pieces as a last-resort backup.

## Commands

```bash
npm run dev      # framework dev server, http://localhost:3000
npm run build    # production build (also type-checks)
npm run lint
```

Games are also tested on their own with a static server (they are plain ES modules, which need a server). Run it from the repo root:

```bash
python -m http.server 8000      # or: npx serve .
# play one game on its own:  http://localhost:8000/games/<game-id>/preview.html
```

Reviewing a game pull request from Aayush (`gh` is not logged in on this machine, so use plain git):

```bash
git fetch origin
git checkout game/<game-id>               # try it locally with the server above
git diff --stat main...game/<game-id>     # must only touch games/<game-id>/
git checkout main && git merge --no-ff game/<game-id> && git push origin main
```

## Team & ownership (collaborative project)

Two people work on this repo with different AI tools. Respect the ownership boundaries. Akash also builds some games himself in a separate worktree (see the session handoff); a session building a game follows `games/GEMINI.md`, not the framework rules below.

| Person | Tool | Owns | Does not touch |
|---|---|---|---|
| **Akash** | Claude Code (this file) | Everything outside `games/<game-id>/`: the app shell, lobby, header/timer/progress pills, page state machine, `gameState` persistence, volunteer overlay, anti-cheat, answer checking, deployment, and `games/_shared/` (the shared theme) | Framework sessions: the inside of a game folder, except for small integration fixes agreed with the game's author. Akash's own game sessions (separate worktree) build games under the same rules as Aayush |
| **Aayush** | Antigravity (Gemini), guided by `games/GEMINI.md` | Everything inside `games/<game-id>/`: each game's mechanics, content, game-specific CSS and its standalone preview | The app shell, `games/_shared/`, other root files |

- **`games/GEMINI.md` is the contract with the games side.** It defines the folder layout, the `mount(root, ctx)` game interface, the CSS scoping rules and the git workflow Aayush follows. If the framework's needs change (e.g. a new `ctx` method), update `games/GEMINI.md` in the same commit and tell Aayush, so both sides stay in sync.
- **Integrating a game:** Aayush opens a pull request from a `game/<game-id>` branch. Review it against the `games/GEMINI.md` checklist (only touches its own folder, exports `meta` + `mount`, CSS scoped under `.game-<id>`, answers in `answers.js`, calls `ctx.complete()` exactly once). Then add it to the framework's game registry, which fixes its checkpoint order.
- **The framework provides, games never do:** the "Checkpoint N of 3 · Game M of 5" label and H1 (from the game's `meta`), the timer, progress pills, volunteer overlay, checkpoint-complete banner, `sessionStorage` access, fullscreen/anti-cheat, and navigation between checkpoints.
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

These come from the reference doc's suggestions section. They are proposals, not settled decisions, so confirm with the user before committing to them:

- Check answers on a server (e.g. Vercel serverless functions), not in client JS where they can be read.
- Add team name/ID entry in the lobby and record completion times for a leaderboard.
- Use our own image assets. Do not hotlink the reference's third-party images.
- Use our own puzzle content and branding. Do not copy the reference's content verbatim.
- Optionally, require a volunteer PIN on the "Got the piece — Continue" button.
