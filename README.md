<div align="center">

<img src="docs/readme/hero.svg" alt="Black Box: TECHFEST 2026, Dept. of Electronics & Instrumentation Engineering" width="100%">

<br>

![Next.js](https://img.shields.io/badge/Next.js-16-0a0a0f?style=for-the-badge&logo=nextdotjs&logoColor=white&labelColor=7c5cfc)
![React](https://img.shields.io/badge/React-19-0a0a0f?style=for-the-badge&logo=react&logoColor=white&labelColor=7c5cfc)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-0a0a0f?style=for-the-badge&logo=typescript&logoColor=white&labelColor=7c5cfc)
![Upstash Redis](https://img.shields.io/badge/Upstash-Redis-0a0a0f?style=for-the-badge&logo=redis&logoColor=white&labelColor=00d4aa)
![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-0a0a0f?style=for-the-badge&logo=vercel&logoColor=white&labelColor=00d4aa)

**A timed, multi-checkpoint puzzle hunt built for TECHFEST 2026.**<br>
Teams race a 45-minute clock through 25 electronics-themed puzzles while a live leaderboard glows on the projector.

[**▶ Play**](https://black-box-beige-eight.vercel.app) · [**Control desk**](https://black-box-beige-eight.vercel.app/admin) · [**Projector**](https://black-box-beige-eight.vercel.app/admin#projector) · [**The Qualifier**](https://black-box-beige-eight.vercel.app/quiz)

</div>

---

## 🧊 What is it?

**Black Box** is the event website for the *Black Box* contest run by the Dept. of Electronics & Instrumentation Engineering at TECHFEST 2026. Teams of 2–4 register on their own laptops, enter fullscreen and climb through **5 checkpoints** of puzzles. Every answer is judged on the server, every point is awarded by the server, and the organisers watch it all from a single control desk.

> *You can't see inside, but you MUST figure it out.*

## 🪜 The climb

<img src="docs/readme/checkpoints.svg" alt="Five isometric checkpoint platforms rising left to right" width="100%">

| Checkpoint | Mini games · 50 pts each | Black Box · 100 pts |
|:---:|---|---|
| **1** | Server Routing · Data Escape · Laser Bounce · Micro Picross · Frequency Sync | 🟩 **The Sealed Gates** |
| **2** | Circuit ↔ Real World · LED Echo · The Riddle Wire · Logic Trace · Codebreaker | 🟩 **The Heartbeat Box** |
| **3** | Anomaly Detection · Memory Matrix · Data Migration · Hex-Core Bypass · Cipher Wheels | 🟩 **The Diwali Lights Box** |
| **4** | The Dead Terminal · Cryptographic Waveform · Constraint Password · Sonar Ping · Gravity Node | 🟩 **The Silent LED** |
| **5** | *finale* | 🟩 **Final Transmission** |

**20 mini games + 5 Black Box games = 25 games, 1500 points max.**

## 🎯 Rules of the game

| | |
|---|---|
| ⏱ **Timer** | 45 minutes per team, starting when the team presses Start. Enforced by the server; the on-screen clock only displays it. |
| 🧩 **Mini game** | 50 points. |
| 📦 **Black Box game** | 100 points. Up to 3 hints, bought in order for **15 / 25 / 35** points, deducted immediately. |
| 🏆 **Ranking** | Total points, then whoever reached that score first. |
| 🚨 **Anti-cheat** | Leaving fullscreen or switching tabs counts as a violation: warned on the 1st, **eliminated on the 2nd**. Only an organiser can reinstate a team. |
| 🔒 **Brute force** | 5 wrong answers in a row lock that question for 15 s. |

## ⚙️ How it's wired

<img src="docs/readme/architecture.svg" alt="Team laptops talk to Next.js on Vercel, which stores state in Upstash Redis" width="100%">

- **Answers and hints live only on the server** (`server/answers/`, guarded by `import "server-only"`). The browser sends a guess to `POST /api/answer` and gets back `{ correct: boolean }`, nothing more.
- **Only the server awards points.** A game completes when the server has seen every one of its answer keys solved. Writes are atomic and idempotent (HSETNX / SADD), so double clicks never double-count.
- **Team identity** is a random secret in an httpOnly, Secure, SameSite cookie. Admin access is one shared `ADMIN_KEY`, compared in constant time and rate-limited.
- **Games are plain ES modules** in `games/<id>/`, loaded with a dynamic `import()` and mounted with `mount(root, ctx)`. The contract lives in [`games/GEMINI.md`](games/GEMINI.md).

## 🖥️ Screens

| Route | Who | What |
|---|---|---|
| `/` | Teams | Lobby → briefing → fullscreen play → finish |
| `/admin` | Organisers | Ranked teams, one-tap reinstate, ± time, score fix, skip game, rejoin codes, CSV export |
| `/admin#projector` | The big screen | Live leaderboard, two columns above 12 teams |
| `/admin#test` | Organisers | 🎮 Sandbox: play any game against the real server answers, no score written |
| `/quiz` · `/quiz/admin` | Qualifier | A separate 20-question, 20-minute MCQ round with its own light theme and a read-only results desk |

## 🗂️ Project layout

```text
app/                 Next.js App Router: pages + /api route handlers
components/
  play/              Player app (state machine, GameHost, header, overlays)
  admin/             Control desk, projector, game sandbox
  quiz/              The Qualifier
games/
  <game-id>/         One folder per game: index.js, game.css, preview.html
  _shared/theme.css  Design tokens and bb- utility classes
  GEMINI.md          The games contract
lib/                 Shared config, play order (registry.ts), client API
server/              Server-only: Redis store, game rules, judge, answers
scripts/api-test.mjs End-to-end API test (local only)
```

## 🚀 Getting started

```bash
npm install
npm run dev          # http://localhost:3000, in-memory store when no Upstash vars are set
```

| Env var | Purpose |
|---|---|
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Production storage (Upstash Redis) |
| `ADMIN_KEY` | Password for `/admin` and `/quiz/admin` |

```bash
npm run build        # production build + type-check
npm run lint
ADMIN_KEY=test-admin-key-123 npx next dev -p 3123
node scripts/api-test.mjs http://localhost:3123   # end-to-end API checks
```

Pushing to `main` deploys to Vercel automatically.

## 🧩 Adding a game

1. Build it in `games/<id>/` following [`games/GEMINI.md`](games/GEMINI.md) (export `meta` + `mount`, CSS scoped under `.game-<id>`, call `ctx.complete()` once).
2. Put its id in a checkpoint in `lib/registry.ts`.
3. Add its loader and CSS import in `lib/client/games.ts`.
4. Move its answers to `server/answers/<id>.ts` and register them in `server/games.ts`.
5. Build, then confirm no answer text appears in `.next/static`.

## 🎨 Design

Dark neon, matching the reference look: **purple** for circuits and input focus, **teal** for real-world answers, amber for warnings, red for elimination, green for success. Space Grotesk for UI, JetBrains Mono for timers and codes. The images in this README are hand-built isometric SVGs in the same palette.

---

<div align="center">

**Decode • Innovate • Overcome**<br>
<sub>TECHFEST 2026 · Dept. of Electronics & Instrumentation Engineering · Built by Akash & Aayush</sub>

</div>
