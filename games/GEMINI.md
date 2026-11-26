# GEMINI.md — Games workspace rules (for Antigravity)

These are the rules for building the **games** of the BlackBox puzzle event site. Follow them exactly: another person integrates your games into the framework, and these rules are what make that integration painless.

> This file lives at `games/GEMINI.md`. Paths below are relative to the **repo root** unless they start with `./` or `../`.

## 1. Project & roles

- **Project:** a timed puzzle event website for a tech fest, modelled on https://blackbox-round2.vercel.app/. Each team has its own timer running through the whole game. After a game is solved, a volunteer hands the team a physical puzzle piece before the next game starts.
- **Structure: checkpoints 1–2 = 5 mini games + 1 Black Box game each; checkpoint 3 = 4 mini + 1 Black Box; checkpoint 4 = 6 mini + 1 Black Box; checkpoint 5 (finale) = 1 Black Box game. 25 games in total** (20 mini games, 5 Black Box games; **max points = 1500**). On screen it is always called a **"checkpoint"**, never a "round".
  - **Mini game:** a self-contained puzzle worth **50 points**.
  - **Black Box game:** the last game of each checkpoint, a **logic puzzle from electronics**, worth **100 points**. It offers **3 hints**, bought in order, costing **15, 25 and 35 points** (75 for all three; see `ctx.buyHint` and `ctx.hintCosts` in §4).

| Checkpoint | Mini games (50 pts) | Black Box games (100 pts) |
|---|---|---|
| 1 (6 games) | `01-server-routing`, `02-data-escape`, `03-laser-bounce`, `04-micro-picross`, `05-frequency-sync` | `bb-sealed-gates` |
| 2 (6 games) | `mini-circuit-match`, `mini-led-echo`, `mini-morse-riddles`, `mini-logic-gates`, `06-codebreaker` | `bb-heartbeat` |
| 3 (5 games) | `11-anomaly-detection`, `12-memory-matrix`, `08-towers-of-hanoi`, `09-hex-core-bypass` | `bb-diwali-lights` |
| 4 (7 games) | `mini-dead-terminal`, `10-crypto-waveform`, `07-constraint-password`, `14-sonar-ping`, `13-gravity-node`, `15-cipher-wheels` | `bb-silent-led` |
| 5 (1 game) | none | `bb-final-transmission` |
- **Aayush (you, using Antigravity):** designs and builds **all the games**, inside `games/` only.
- **Akash (using Claude Code):** builds the overall framework (lobby, timer, header, progress, page flow, volunteer overlay, saving progress, anti-cheat, answer checking, deployment) and integrates the games.

Read these before starting any work:
1. `BLACKBOX_ROUND2_REFERENCE.md` (repo root): how the reference site and each of its 8 checkpoints work. Use it for mechanics and ideas, but write **our own** puzzle content. (Our structure is the one above, not the reference's 8 checkpoints.)
2. The **"Design instructions (MANDATORY)"** section of `CLAUDE.md` (repo root): the exact colours, box/highlight styles, glows, buttons and click animations. Every game must look like the reference site. You only read these two files; never edit them.

## 2. Hard boundaries

- **Only create or edit files inside `games/<game-id>/`.** Never edit files at the repo root, `games/_shared/`, or another game's folder. (One exception: create `games/_shared/theme.css` from §11 if it is missing.) If you need something changed there, write it in your game's `README.md` under "Requests for Akash" and mention it in the pull request.
- A game must **never**:
  - run the team's overall timer, show or calculate the team's score, or render the header, progress pills, "Checkpoint N of 4 · Game M of N" label, volunteer overlay or checkpoint-complete banner (the framework does these)
  - decide on its own that an answer is correct. Every check goes through `ctx.checkAnswer`, which the server answers (see §4).
  - read or write `localStorage` / `sessionStorage` directly (use `ctx.progress`)
  - request or exit fullscreen, block keys, or add anti-cheat logic
  - navigate pages, change `location`, or use `history`
  - use global CSS selectors (`body`, `h1`, `*`, `button` …) or define `:root` variables
  - hotlink images from other websites (put your own assets in `games/<game-id>/assets/`)
  - add npm dependencies or a build step. Games are **plain HTML/CSS/JavaScript (ES modules)**, with no frameworks. (The framework is Next.js, but your games stay plain JS; Akash's code loads them.)
  - touch `window`, `document` or `localStorage` at the **top level** of a module. Only use them inside `mount()` or functions it calls. Next.js may load your files on the server, where those don't exist.
  - use `alert()`, `confirm()` or `prompt()` inside the game itself (the preview stub may)

### Next.js compatibility rules

The framework is a **Next.js app on Vercel**. It imports your game with `import('../games/<game-id>/index.js')` and its bundler packages your files. Your game must work both in `preview.html` (plain browser) **and** inside Next.js, so:

- **Imports:** only relative imports with the full extension: `import { CONTENT } from './content.js';`. No bare package names, no imports from outside your own game folder, no CSS imports in JS (`import './game.css'` is not allowed; the framework loads `game.css` itself).
- **Exports:** `index.js` has only **named exports** (`meta`, `mount`). No default export. `content.js` exports `CONTENT`, `answers.js` exports `ANSWERS`.
- **No side effects on import:** importing a file must only define constants and functions. Don't run code, add listeners or start timers at the top level; do it inside `mount()`.
- **Assets (images, sounds):** never use a plain string path like `'assets/cat.png'` (it breaks inside Next.js). Build the URL from the module's location:
  ```js
  const catUrl = new URL('./assets/cat.png', import.meta.url).href;   // inside mount()
  img.src = catUrl;
  ```
  Write the `new URL(...)` call literally like this (a fixed string path), so the bundler can find the file. Keep images small (compress them; ideally under 300 KB each).
- **No `fetch()` of your own files** (no loading `./data.json`). Put all data in `content.js` as JavaScript.
- **CSS `url()`:** don't reference images from `game.css`. Set image sources from JavaScript using the rule above.
- **Fonts:** don't load fonts. Space Grotesk and JetBrains Mono are loaded by the framework (and by `preview.html` for testing).
- **No global names:** don't create global variables or `window.something`. Everything stays inside your module.
- **Plain modern JavaScript only:** no TypeScript, JSX or React in game files.
- **Answers and hints are server-only.** At integration, Akash moves your `answers.js` and `hints.js` to the server; they are never sent to players' browsers. Never import them from `index.js` or `content.js`; only `preview.html` reads them, for local testing.

## 3. Folder layout

```
games/
  GEMINI.md                ← this file (rules), do not edit
  _shared/                 ← owned by Akash, do not edit
    theme.css              ← colour/font tokens + shared base classes
  <game-id>/               ← one folder per game, kebab-case id, e.g. memory-match
    index.js               ← REQUIRED: exports `meta` and `mount`
    game.css               ← REQUIRED: all styles, scoped under .game-<game-id>
    content.js             ← puzzle data (cards, words, riddles, levels…)
    answers.js             ← correct answers ONLY (moved to the server at integration)
    hints.js               ← Black Box games only: exactly 3 hint texts (moved to the server too)
    preview.html           ← REQUIRED: standalone page to play/test the game alone
    assets/                ← images/sounds this game uses (optional)
    README.md              ← REQUIRED: see §7
```

`games/_shared/theme.css` already exists in the repo; §11 of this file documents it and holds the same content. If the file is ever missing, recreate it by copying §11 **exactly**. This is the only file outside your game folder you may create, and you must not change it afterwards. If you need a change to the theme, write it under "Requests for Akash".

## 4. The game interface (contract)

Every `index.js` must look like this:

```js
import { CONTENT } from './content.js';

export const meta = {
  id: 'memory-match',              // must equal the folder name
  kind: 'mini',                    // 'mini' (50 pts) or 'blackbox' (100 pts, has hints)
  title: 'Circuit ↔ Real World',   // shown by the framework as the H1
  answerKeys: ['pairs'],           // EVERY key you will pass to ctx.checkAnswer; the game is complete when all are solved
  estimatedMinutes: 5,
};

/**
 * Render the game into `root` and start it.
 * @param {HTMLElement} root  an empty container the framework gives you
 * @param {object} ctx        provided by the framework (see below)
 * @returns {{ unmount(): void }}
 */
export function mount(root, ctx) {
  root.classList.add('game-memory-match');
  root.innerHTML = `...`;

  // Every listener uses ctx.signal so the framework can clean up
  root.querySelector('.submit').addEventListener('click', onSubmit, { signal: ctx.signal });

  const saved = ctx.progress.get();          // {} on first load, or what you saved before
  // ...restore from `saved` so a page refresh resumes where the player was

  async function onSubmit() {
    const ok = await ctx.checkAnswer('final', input.value);
    if (ok) ctx.complete();                  // call exactly ONCE, when fully solved
  }

  return {
    unmount() { /* clear every setTimeout/setInterval/requestAnimationFrame you started */ },
  };
}
```

### What `ctx` gives you

| Member | What it does |
|---|---|
| `ctx.complete()` | Call **once** when the whole game is solved. The framework then shows the volunteer overlay and moves on. Do not show your own "you won, continue" screen. A short success message/animation before calling it is fine (keep it under ~1.5s). |
| `ctx.checkAnswer(key, value)` | Returns `Promise<boolean>`. `key` must be listed in `meta.answerKeys`. The answer for each key lives in your `answers.js`. The real site sends it to the **server**, which replies only correct/wrong and may refuse for a few seconds after many wrong tries (it then resolves `false`). Always `await` it; never compare answers yourself in `index.js`. Disable the submit button while waiting. |
| `ctx.buyHint()` | **Black Box games only.** Returns `Promise<{ ok: boolean, hint?: string, index?: number, cost?: number, reason?: 'no-points' \| 'no-hints-left' }>`. Buys the next hint (1, 2, then 3); the server deducts that hint's cost and returns its text. Always ask the player to confirm first with your own in-game confirm box (not `confirm()`), showing the price from `ctx.hintCosts`, e.g. "Spend 25 points for hint 2?". Save bought hint texts with `ctx.progress.set` so they show again after a refresh. |
| `ctx.hintCosts` | **Black Box games only.** Read-only array of hint prices in order, currently `[15, 25, 35]`. Use `ctx.hintCosts[n - 1]` for the price of hint `n`; never hard-code the numbers. |
| `ctx.progress.get()` / `ctx.progress.set(obj)` | Save and restore partial progress (e.g. which riddles are solved, current level) so a refresh does not reset the game. `obj` must be plain JSON. Call `set` after every meaningful step. |
| `ctx.signal` | An `AbortSignal`. Pass `{ signal: ctx.signal }` to every `addEventListener`. |

`answers.js` format. Text answers are normalised on both sides (trim + uppercase):

```js
export const ANSWERS = {
  'password': 'NEXUS',
  'riddle-1': ['LED', 'LIGHT EMITTING DIODE'],   // an array = several accepted answers
};
```

**Action-based games** (card matching, spot the difference, sequences, clicking the right part of a circuit) also use `ctx.checkAnswer`. The browser must not contain the solution, so send the player's **action** as the value and let the server decide:

```js
// card matching: ask the server whether two card ids are a pair
const ok = await ctx.checkAnswer('pair', [cardA.id, cardB.id]);

// spot the difference: send the click position as fractions of the image size (0–1)
const ok = await ctx.checkAnswer('diff-2', { x: 0.42, y: 0.18 });

// sequence: send the whole sequence the player entered
const ok = await ctx.checkAnswer('level-1', ['red', 'blue', 'blue', 'green']);
```

Describe exactly how each action key should be judged in `answers.js` as data, e.g.:

```js
export const ANSWERS = {
  'pair':   { type: 'pairs',  pairs: [['c1', 'c8'], ['c2', 'c5'] /* … */] },   // any listed pair is correct
  'diff-2': { type: 'circle', x: 0.40, y: 0.20, r: 0.06 },                      // click within radius r
  'level-1':{ type: 'exact',  value: ['red', 'blue', 'blue', 'green'] },
};
```

Supported `type`s: `'text'` (default for plain strings/arrays), `'exact'` (deep equality), `'pairs'`, `'circle'`. If you need another type, add it under "Requests for Akash". For multi-step keys like `'pair'`, list the key once in `meta.answerKeys`; Akash's server tracks that all pairs were found.

Where the game must show something that is part of the puzzle (card texts, an LED sequence to memorise), it can live in `content.js`. Just never put the **mapping to the solution** (which ids pair, where the difference is) in `content.js` or `index.js`.

`hints.js` format (Black Box games only, exactly 3, from gentle to strong):

```js
export const HINTS = [
  'Look at which inputs actually reach gate G3.',
  'The NOT gate only affects input A.',
  'Y = (A\' · C · D + B · C · D)\'  — now simplify it.',
];
```

## 5. Design rules (summary; full spec in `CLAUDE.md`)

- Use only the CSS variables from `theme.css`: `var(--purple)`, `var(--teal)`, `var(--card)`, `var(--border)`, `var(--text)`, `var(--muted)`, `var(--amber)`, `var(--red)`, `var(--green)`, `var(--font)`, `var(--mono)`. Do not invent new colours. (Exception: the terminal greens and the LED colours listed in `CLAUDE.md`.)
- **Boxes = tinted fill + matching thin border + rounded corners**, e.g. `background: rgba(124,92,252,.08); border: 1px solid rgba(124,92,252,.25); border-radius: 14px;`.
- Each game screen, top to bottom: amber timed/hint badge (optional) → muted subtitle → **instructions box** with emoji-led rule rows → stats/progress pips → the puzzle → a **feedback message** line (success green / error red / warning amber / info teal).
- Feedback on every action: wrong answer = red border + `shake`; wrong click = `flashRed`; correct = green border/glow or `markerPop`; inputs get the purple focus ring. Reuse the animation names and timings from `CLAUDE.md`.
- Purple = circuit/abstract, teal = real-world/answer. Space Grotesk for text, JetBrains Mono for codes, numbers and terminals.
- Layout: the game fills its container (max ~860px wide). It must work at 1280px desktop width and not break on narrow screens.
- **Reuse the shared `bb-` classes and animations from `theme.css` (§11) first** (instruction boxes, badges, feedback messages, buttons, inputs, stat chips, pips, progress bars, `bb-shake`, `bb-flash-red` …). Only write custom CSS in `game.css` for what is unique to your game.
- **Scope every selector** in `game.css`: `.game-memory-match .card { … }`. Your own keyframe names must also be prefixed: `@keyframes memory-match-flip`. Never use the `bb-` prefix for your own classes; it is reserved for the shared theme.

## 6. Run & test a game locally

ES modules need a local server (opening the file directly will not work). From the **repo root**:

```bash
python -m http.server 8000
# or:  npx serve .
```

Then open `http://localhost:8000/games/<game-id>/preview.html`.

`preview.html` template (stub `ctx` that behaves like the framework):

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Preview — memory-match</title>
  <link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="../_shared/theme.css" />
  <link rel="stylesheet" href="./game.css" />
  <style>body{margin:0;background:var(--bg);color:var(--text);font-family:var(--font)} #root{max-width:860px;margin:40px auto;padding:0 20px}</style>
</head>
<body>
  <button id="reset">Reset progress</button>
  <div id="root"></div>
  <script type="module">
    import { meta, mount } from './index.js';
    import { ANSWERS } from './answers.js';
    const HINTS = meta.kind === 'blackbox' ? (await import('./hints.js')).HINTS : [];
    const KEY = 'preview:' + meta.id;
    const norm = v => String(v).trim().toUpperCase();
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    // Local imitation of the server's judging rules (the real site checks on the server)
    function judge(rule, value) {
      if (rule == null) { console.warn('No answer for this key'); return false; }
      if (typeof rule === 'string' || Array.isArray(rule)) return [].concat(rule).map(norm).includes(norm(value));
      switch (rule.type) {
        case 'text':   return [].concat(rule.value).map(norm).includes(norm(value));
        case 'exact':  return same(rule.value, value);
        case 'pairs':  return rule.pairs.some(p => same([...p].sort(), [...value].sort()));
        case 'circle': return Math.hypot(value.x - rule.x, value.y - rule.y) <= rule.r;
        default: console.warn('Unknown answer type', rule.type); return false;
      }
    }
    const ctrl = new AbortController();
    let hintsBought = 0;
    const HINT_COSTS = [15, 25, 35];
    const ctx = {
      signal: ctrl.signal,
      hintCosts: HINT_COSTS,
      complete: () => { console.log('✅ COMPLETE'); alert('Game complete — ctx.complete() called'); },
      checkAnswer: async (key, value) => {
        if (!meta.answerKeys?.includes(key)) console.warn(`Key "${key}" is missing from meta.answerKeys`);
        await new Promise(r => setTimeout(r, 150));   // imitate network delay
        return judge(ANSWERS[key], value);
      },
      buyHint: async () => {
        if (meta.kind !== 'blackbox') return { ok: false, reason: 'no-hints-left' };
        if (hintsBought >= HINTS.length) return { ok: false, reason: 'no-hints-left' };
        hintsBought++;
        const cost = HINT_COSTS[hintsBought - 1];
        console.log(`💡 Hint ${hintsBought} bought (−${cost} points)`);
        return { ok: true, index: hintsBought, cost, hint: HINTS[hintsBought - 1] };
      },
      progress: {
        get: () => JSON.parse(sessionStorage.getItem(KEY) || '{}'),
        set: obj => sessionStorage.setItem(KEY, JSON.stringify(obj)),
      },
    };
    document.title = 'Preview — ' + meta.title;
    mount(document.getElementById('root'), ctx);
    document.getElementById('reset').onclick = () => { sessionStorage.removeItem(KEY); location.reload(); };
  </script>
</body>
</html>
```

Before saying a game is done, test it in the browser: play it to completion, test wrong answers, refresh mid-game (progress must restore), and check there are no console errors.

## 7. Each game's README.md

Keep it short:
- **What it is:** one paragraph, plus the mechanic and the win condition.
- **Kind:** mini or Black Box, and which checkpoint (1–3) you intend it for.
- **Answer keys** used with `ctx.checkAnswer`, what each one checks, and its answer `type`.
- **What `ctx.progress` stores.**
- **Penalties/timers** inside the game (e.g. "3 wrong = 15s cooldown").
- **Hidden hints** (if any) and where they are.
- **Requests for Akash:** anything you need from the framework (can be empty).

## 8. Git workflow

One-time setup (Akash must first add you as a collaborator on GitHub: repo → Settings → Collaborators):

```bash
git clone https://github.com/Thsky-21/black-box.git
cd black-box
git config user.name "<your name>"
git config user.email "<your GitHub email>"
```

For **each game**, on its own branch:

```bash
git checkout main
git pull origin main
git checkout -b game/<game-id>          # e.g. game/memory-match

# ...work, then commit small steps often:
git add games/<game-id>
git commit -m "memory-match: add card flip and matching"

git pull --rebase origin main           # pick up Akash's latest changes
git push -u origin game/<game-id>       # first push; later just: git push
```

Then open a **pull request** from `game/<game-id>` into `main` on GitHub. Akash reviews and merges it.

- **Never push directly to `main`.** Never force-push to `main`.
- Only `git add games/<game-id>`, never `git add .`, so you don't commit stray files.
- Push at least once per work session, even if the game is unfinished (mark the PR as Draft). Don't wait until the end to push everything.
- Commit messages start with the game id: `<game-id>: what changed`.

## 9. Done checklist (for every game, before opening the PR as "Ready")

- [ ] Files only inside `games/<game-id>/`; folder name = `meta.id`
- [ ] `index.js` exports `meta` and `mount(root, ctx)` and returns `{ unmount }`
- [ ] `ctx.complete()` is called exactly once, only when fully solved
- [ ] `meta.kind` is `'mini'` or `'blackbox'`, and `meta.answerKeys` lists every key used
- [ ] All answers are in `answers.js` and checked only through `ctx.checkAnswer`; no solution or solution mapping (pairs, coordinates, sequences) in `index.js` or `content.js`
- [ ] Black Box only: `hints.js` has exactly 3 hints, bought via `ctx.buyHint()` with an in-game confirm, and bought hints restore after a refresh
- [ ] Progress restores after a refresh through `ctx.progress`
- [ ] Every listener uses `ctx.signal`; `unmount()` clears all timers
- [ ] All CSS and keyframes are scoped/prefixed with the game id; only theme variables are used
- [ ] Next.js rules (§2): relative `.js` imports only, named exports only, nothing runs at import time, no `window`/`document` at top level, assets via `new URL('./assets/…', import.meta.url)`, no `fetch` of local files, `index.js` never imports `answers.js`
- [ ] Looks like the reference site (boxes, glows, feedback animations)
- [ ] Played start-to-finish in `preview.html` with no console errors
- [ ] `README.md` filled in

## 10. Working efficiently in Antigravity

- **One game per agent conversation**, on its own branch. Start each task by telling the agent: *"Follow games/GEMINI.md. Build the game `<game-id>` in `games/<game-id>/` only."*
- For a new game, use the agent's **planning mode** and review its implementation plan before it writes code. Check the plan against §2 (boundaries) and §4 (interface). For small tweaks, the faster mode is fine.
- Ask the agent to **open `preview.html` in the browser and play-test it** after each change (start the local server from §6 first) and to show you a screenshot or recording.
- Before you push, ask the agent to run through the §9 checklist.
- If the agent wants to edit a file outside `games/<game-id>/`, stop it, and add the need to "Requests for Akash" instead.
- **Open the whole repo folder (`black-box/`) in Antigravity, not just `games/`,** so the agent can read `CLAUDE.md` and the reference doc and run git. Because this file is inside `games/` (not the repo root), Antigravity may not load it automatically. Add it as a workspace rule, or start every conversation with *"Read games/GEMINI.md first and follow it."*

## 11. Shared theme — `games/_shared/theme.css`

Copy this block **exactly** into `games/_shared/theme.css` if the file does not exist yet. Every game and every `preview.html` loads it. The values are taken from the reference site, so using these classes gives the same look automatically.

**Shared classes you can use in your game's HTML:**

| Class | What it is |
|---|---|
| `bb-subtitle` | muted, centred intro paragraph |
| `bb-label` | small uppercase purple label |
| `bb-badge` (+ `bb-badge--clickable`) | amber timed/hint badge |
| `bb-instructions` + `bb-rule` | purple instructions box with emoji-led rule rows (`<div class="bb-rule"><span>🎯</span><span>text</span></div>`) |
| `bb-feedback` + `is-success` / `is-error` / `is-warning` / `is-info` | feedback message line (hidden until a state class is added) |
| `bb-btn` + `bb-btn--primary` / `--green` / `--gradient` / `--ghost` | buttons |
| `bb-input` (+ `is-correct` / `is-wrong`) | text input with purple focus ring; `is-wrong` shakes it red |
| `bb-card` (+ `is-solved`) | neutral card / diagram wrapper; solved = green border and glow |
| `bb-stats` + `bb-stat` (`bb-stat__val`, `bb-stat__lbl`) | stat chips row |
| `bb-pips` + `bb-pip` (+ `is-done`) | round progress pips (levels / scenes) |
| `bb-progress` + `bb-progress__fill` | progress bar (set `style="width:40%"` on the fill) |
| `bb-penalty` (+ `is-show`) with `bb-penalty__title`, `bb-penalty__count` | red cooldown banner |
| `bb-flash` (+ `is-flash`) | red overlay for wrong clicks (place inside a `position:relative` parent) |
| `bb-hidden-hint` | invisible text that appears on hover / selection |
| `bb-mono` | JetBrains Mono text |

To replay an animation class (e.g. `is-wrong`, `is-flash`), remove it, then add it again on the next frame or after the animation ends.

**Shared animations:** `bb-shake`, `bb-flash-red`, `bb-wpulse`, `bb-marker-pop`, `bb-wrong-mark`, `bb-led-flare`, `bb-slot-reveal`, `bb-glitch`, `bb-modal-scale`, `bb-cnt-beat`, `bb-blink`, `bb-pulse`, `bb-bounce`, `bb-spin`. Use them as `animation: bb-shake .35s;`. Easing variables: `var(--ease-spring)` for pop-ins, `var(--ease-move)` for flips and moves. For tinted fills use the rgb triplets: `rgba(var(--purple-rgb), .08)`.

```css
/* ═══ BlackBox shared theme (games/_shared/theme.css). Owned by Akash: do not edit from a game. ═══ */

:root {
  /* colours */
  --bg: #0a0a0f;
  --surface: #13131a;
  --card: #1a1a24;
  --border: #2a2a3a;
  --purple: #7c5cfc;
  --purple-light: #a68dff;
  --teal: #00d4aa;
  --amber: #f5a623;
  --red: #ff4757;
  --green: #2ecc71;
  --text: #e8e8f0;
  --muted: #6e6e8a;

  /* rgb triplets for tinted fills: rgba(var(--purple-rgb), .08) */
  --purple-rgb: 124, 92, 252;
  --teal-rgb: 0, 212, 170;
  --amber-rgb: 245, 166, 35;
  --red-rgb: 255, 71, 87;
  --green-rgb: 46, 204, 113;

  /* terminal & LED palette */
  --term-bg: #000;
  --term-bar: #001200;
  --term-bright: #00ff41;
  --term-text: #00d438;
  --term-dim: #006620;
  --led-on: #00ff88;

  /* type */
  --font: 'Space Grotesk', sans-serif;
  --mono: 'JetBrains Mono', monospace;

  /* motion */
  --ease-spring: cubic-bezier(.34, 1.56, .64, 1);
  --ease-move: cubic-bezier(.4, 0, .2, 1);
}

/* ── text ── */
.bb-subtitle { color: var(--muted); font-size: 15px; line-height: 1.6; text-align: center; max-width: 600px; margin: 0 auto 32px; }
.bb-mono { font-family: var(--mono); }
.bb-label { font-size: 11px; font-weight: 600; letter-spacing: 2px; text-transform: uppercase; color: var(--purple-light); }

/* ── amber badge ── */
.bb-badge {
  display: flex; align-items: center; justify-content: center; gap: 10px;
  width: 100%; max-width: 560px; margin: 0 auto 20px; padding: 10px 20px;
  background: rgba(var(--amber-rgb), .10); border: 1px solid rgba(var(--amber-rgb), .35);
  border-radius: 10px; color: var(--amber); font-size: 14px; font-weight: 600;
}
.bb-badge--clickable { cursor: pointer; transition: all .2s; }
.bb-badge--clickable:hover { background: rgba(var(--amber-rgb), .20); border-color: rgba(var(--amber-rgb), .60); transform: translateY(-1px); }

/* ── instructions box ── */
.bb-instructions {
  width: 100%; margin-bottom: 24px; padding: 20px 24px;
  background: rgba(var(--purple-rgb), .08); border: 1px solid rgba(var(--purple-rgb), .25);
  border-radius: 14px; font-size: 14px; line-height: 1.9; color: var(--text);
}
.bb-instructions strong { color: var(--purple-light); }
.bb-rule { display: flex; align-items: flex-start; gap: 10px; margin-bottom: 2px; }

/* ── feedback message ── */
.bb-feedback { display: none; margin-top: 12px; padding: 10px 18px; border-radius: 8px; font-size: 14px; text-align: center; }
.bb-feedback.is-success { display: block; background: rgba(var(--green-rgb), .12); border: 1px solid rgba(var(--green-rgb), .30); color: var(--green); }
.bb-feedback.is-error   { display: block; background: rgba(var(--red-rgb), .12);   border: 1px solid rgba(var(--red-rgb), .30);   color: #ff6b78; }
.bb-feedback.is-warning { display: block; background: rgba(var(--amber-rgb), .12); border: 1px solid rgba(var(--amber-rgb), .30); color: var(--amber); }
.bb-feedback.is-info    { display: block; background: rgba(var(--teal-rgb), .10);  border: 1px solid rgba(var(--teal-rgb), .30);  color: var(--teal); }

/* ── buttons ── */
.bb-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  padding: 13px 32px; border: none; border-radius: 10px; cursor: pointer;
  font-family: var(--font); font-size: 15px; font-weight: 600; transition: all .2s;
}
.bb-btn:disabled { opacity: .4; cursor: not-allowed; }
.bb-btn--primary { background: var(--purple); color: #fff; }
.bb-btn--primary:hover:not(:disabled) { background: var(--purple-light); }
.bb-btn--green { background: var(--green); color: #000; }
.bb-btn--green:hover:not(:disabled) { background: #27ae60; }
.bb-btn--gradient { background: linear-gradient(135deg, var(--purple), #5b2ee8); color: #fff; transition: opacity .2s, transform .15s; }
.bb-btn--gradient:hover:not(:disabled) { opacity: .88; transform: translateY(-1px); }
.bb-btn--ghost { background: rgba(var(--purple-rgb), .18); border: 1px solid rgba(var(--purple-rgb), .38); color: var(--purple-light); }
.bb-btn--ghost:hover:not(:disabled) { background: rgba(var(--purple-rgb), .35); border-color: var(--purple-light); }

/* ── inputs ── */
.bb-input {
  width: 100%; padding: 13px 16px; outline: none;
  background: rgba(10, 10, 15, .65); border: 1.5px solid rgba(var(--purple-rgb), .30); border-radius: 10px;
  color: var(--text); font-family: var(--mono); font-size: 15px;
  transition: border-color .2s, box-shadow .2s;
}
.bb-input:focus { border-color: var(--purple); box-shadow: 0 0 0 3px rgba(var(--purple-rgb), .15); }
.bb-input.is-correct { border-color: var(--green); background: rgba(var(--green-rgb), .08); }
.bb-input.is-wrong { border-color: var(--red); box-shadow: 0 0 0 3px rgba(var(--red-rgb), .18); animation: bb-shake .35s; }
.bb-input:disabled { opacity: .45; cursor: not-allowed; }

/* ── cards, stats, pips, progress ── */
.bb-card { background: var(--card); border: 1px solid var(--border); border-radius: 16px; padding: 20px; transition: border-color .2s, box-shadow .2s; }
.bb-card.is-solved { border-color: rgba(var(--green-rgb), .7); box-shadow: 0 4px 32px rgba(var(--green-rgb), .12); }

.bb-stats { display: flex; flex-wrap: wrap; justify-content: center; gap: 16px; margin-bottom: 20px; }
.bb-stat { background: var(--card); border: 1px solid var(--border); border-radius: 10px; padding: 10px 20px; text-align: center; }
.bb-stat__val { font-family: var(--mono); font-size: 24px; font-weight: 700; }
.bb-stat__lbl { margin-top: 2px; font-size: 11px; color: var(--muted); text-transform: uppercase; letter-spacing: 1px; }

.bb-pips { display: flex; gap: 8px; align-items: center; }
.bb-pip {
  width: 32px; height: 32px; display: flex; align-items: center; justify-content: center;
  border-radius: 50%; border: 2px solid var(--border); background: var(--card);
  font-family: var(--mono); font-size: 13px; font-weight: 600; transition: all .3s;
}
.bb-pip.is-done { border-color: var(--green); background: rgba(var(--green-rgb), .15); color: var(--green); }

.bb-progress { width: 100%; height: 6px; background: var(--border); border-radius: 4px; overflow: hidden; }
.bb-progress__fill { height: 100%; width: 0; background: linear-gradient(90deg, var(--purple), var(--teal)); border-radius: 4px; transition: width .5s var(--ease-spring); }

/* ── penalty banner ── */
.bb-penalty {
  display: none; width: 100%; margin-bottom: 16px; padding: 16px 24px; text-align: center;
  background: rgba(var(--red-rgb), .12); border: 1px solid rgba(var(--red-rgb), .30); border-radius: 12px;
}
.bb-penalty.is-show { display: block; }
.bb-penalty__title { color: var(--red); font-weight: 700; font-size: 16px; margin-bottom: 4px; }
.bb-penalty__count { color: var(--red); font-family: var(--mono); font-size: 40px; font-weight: 700; }

/* ── wrong-click flash overlay ── */
.bb-flash { position: absolute; inset: 0; border-radius: 12px; background: rgba(var(--red-rgb), .18); opacity: 0; pointer-events: none; }
.bb-flash.is-flash { animation: bb-flash-red .4s; }

/* ── hidden hint text ── */
.bb-hidden-hint { font-family: var(--mono); font-size: 9px; letter-spacing: 1.5px; color: transparent; text-align: center; cursor: help; transition: color .3s; user-select: text; }
.bb-hidden-hint:hover { color: var(--muted); }
.bb-hidden-hint::selection { color: var(--teal); background: rgba(var(--teal-rgb), .18); }

/* ── animations ── */
@keyframes bb-shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-6px); } 75% { transform: translateX(6px); } }
@keyframes bb-flash-red { 0%, 100% { opacity: 0; } 50% { opacity: 1; } }
@keyframes bb-wpulse { 0%, 100% { opacity: 1; } 50% { opacity: .15; } }
@keyframes bb-marker-pop { 0% { transform: translate(-50%, -50%) scale(0); opacity: 0; } 100% { transform: translate(-50%, -50%) scale(1); opacity: 1; } }
@keyframes bb-wrong-mark { 0% { transform: translate(-50%, -50%) scale(.5); opacity: 0; } 50% { transform: translate(-50%, -50%) scale(1.2); } 100% { transform: translate(-50%, -50%) scale(1); opacity: 1; } }
@keyframes bb-led-flare { 0%, 100% { filter: brightness(1) drop-shadow(0 0 0 currentColor); } 50% { filter: brightness(2.2) drop-shadow(0 0 25px currentColor); } }
@keyframes bb-slot-reveal { 0% { transform: rotateY(90deg) scale(.5); opacity: 0; } 100% { transform: rotateY(0) scale(1); opacity: 1; } }
@keyframes bb-glitch {
  0%, 100% { filter: none; transform: none; }
  20% { filter: hue-rotate(90deg) brightness(1.4); transform: translateX(3px); }
  40% { filter: hue-rotate(-90deg) brightness(.7); transform: translateX(-3px) skewX(1.5deg); }
  60% { filter: saturate(3) brightness(1.2); transform: translateX(2px); }
  80% { filter: invert(.05); transform: translateX(-1px); }
}
@keyframes bb-modal-scale { from { opacity: 0; transform: scale(.9) translateY(20px); } to { opacity: 1; transform: scale(1) translateY(0); } }
@keyframes bb-cnt-beat { from { transform: scale(1); text-shadow: 0 0 0 transparent; } to { transform: scale(1.1); text-shadow: 0 0 40px rgba(var(--purple-rgb), .6); } }
@keyframes bb-blink { 50% { opacity: .4; } }
@keyframes bb-pulse { 0%, 100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.1); opacity: .8; } }
@keyframes bb-bounce { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-30px); } }
@keyframes bb-spin { from { transform: rotate(0); } to { transform: rotate(360deg); } }
```
