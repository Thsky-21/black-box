# BlackBox — Round 2: Design & Idea Reference

> Source: https://blackbox-round2.vercel.app/ (analysed 2026-11-25)
> Purpose: a reference for designing a similar timed, multi-checkpoint puzzle event site.

---

## 1. Concept in one paragraph

A **single-page, offline-style puzzle gauntlet** for an in-person tech-fest event. Each participant (or team) sits at a computer and works through **8 sequential checkpoints** within **45 minutes**. The puzzles have an electronics, circuits and hacker theme. After each checkpoint the screen locks behind a "Raise your hand" overlay. A **human volunteer** walks over and hands the player a **physical puzzle piece**, then the player clicks *Continue*. After all 8 pieces, the player raises their hand again to claim a **final reward**. The site combines a digital puzzle game with physical, volunteer-moderated progression. It also has aggressive client-side **anti-cheat**: fullscreen is enforced, tab switching is detected, and devtools are blocked.

---

## 2. Overall user flow

```
Lobby (rules)  ──[Start Round 2]──►  fullscreen + 45:00 timer starts
   │
   ▼
CP1 Memory card match ─► Volunteer overlay ─► CP2 Logic gates ─► Volunteer ─►
CP3 Spot the difference ─► Volunteer ─► CP4 LED memory sequence ─► Volunteer ─►
CP5 Forbidden terminal ─► Volunteer ─► CP6 Anagrams ─► Volunteer ─►
CP7 Morse riddles ─► Volunteer ─► CP8 Binary LED decode ─► Volunteer ─►
Thank-you / "YOU DID IT!" page (shows time remaining)

Failure states: Timer hits 00:00 → "TIME'S UP! ELIMINATED"
                3rd cheat violation → "CHEATING DETECTED – ELIMINATED"
```

- **Strictly linear.** There is no navigation back, and the browser back button is disabled with `history.pushState` + `popstate`.
- **Progress survives a refresh** through `sessionStorage` (key `bbRound2State_v4`). It stores the stage, the done flags for each checkpoint, the timer end timestamp, partial progress (C3 scene, C5 fragments, C7 solved riddles) and the elimination flag.
- An eliminated player who reloads sees **"ALREADY ELIMINATED"**.

---

## 3. Global layout & UI chrome

### Header (sticky)
- Left: logo **`Black`<span purple>`Box`</span> · Round 2**.
- Right: **countdown timer** `⏱ 45:00` (hidden until start). It turns **amber in the last 5 min** and **red in the last 1 min**. Next to it are **8 progress pills** (28×5px rounded bars): grey = pending, purple = active, green = done.

### Page container
- Centered column, `max-width: 860px`. Each checkpoint is a `.page` div, and only one has `.active`, so this is a SPA with no routing.
- Standard checkpoint header pattern:
  1. **Section label** with small caps and letter-spacing: `CHECKPOINT 3 OF 8`
  2. **H1 title** (30px bold)
  3. **Amber "timed" badge**: a pill with an amber tint and amber border
  4. **Subtitle** paragraph
  5. **Instructions box** made of emoji-led rule rows (🎯 🧠 🚨 ✅)
  6. Progress pips / stats chips
  7. The puzzle itself
  8. A **feedback message** line (success = green, error = red, warning = amber, info)
  9. A hidden **"Checkpoint Completed!"** banner

### Overlays
- **Shuffle overlay**: "👀 Study the cards!" with a big 3-2-1 countdown and a draining progress bar.
- **Volunteer overlay** (full screen): 🙋 icon, title, subtitle, a big 🧩, and the note "Piece #N — do NOT click Continue until the volunteer hands it to you." It has a green button labelled **"✅ Got the piece — Continue"**.
- **Guide modals**: a Morse key (A–Z) and an ASCII decimal table (A=65 … Z=90). They are **hidden behind easter-egg clicks**, so they don't open from obvious buttons.
- **Penalty banner**: a red cooldown with a big countdown number.
- **Elimination / cheat screens**: full-viewport blur overlays with a pulsing emoji.

---

## 4. Visual design system

### Color tokens (dark theme only)
| Token | Hex | Use |
|---|---|---|
| `--bg` | `#0a0a0f` | page background (near-black, blue tint) |
| `--surface` | `#13131a` | header |
| `--card` | `#1a1a24` | cards/boxes |
| `--border` | `#2a2a3a` | hairlines |
| `--purple` | `#7c5cfc` | primary brand / "circuit" |
| `--purple-light` | `#a68dff` | labels, accents |
| `--teal` | `#00d4aa` | secondary / "real-world system" / highlights |
| `--amber` | `#f5a623` | timer warnings, timed badges |
| `--red` | `#ff4757` | errors, elimination |
| `--green` | `#2ecc71` | success, done pips |
| `--text` | `#e8e8f0` | body text |
| `--muted` | `#6e6e8a` | secondary text |
| Terminal green | `#00ff41` / `#00d438` | hacker terminal (CP5) |
| LED on | `#00ff88` | binary LEDs (CP8) |

### Typography
- **Space Grotesk** (400–700) for the UI and headings.
- **JetBrains Mono** (400/600) for code, timers, terminal text, Morse, labels and stats.

### Signature visual motifs
- **Purple vs teal duality.** It is used consistently: purple = circuit/abstract, teal = real world/answer.
- **Glow effects.** Box-shadows in brand colors mark matched states and LEDs.
- **Custom inline SVG art.** Circuit-trace line art goes on purple cards and a globe/wireframe on teal cards. The logic circuit is a hand-drawn SVG with gate bodies, NOT bubbles, junction dots and an arrowhead output.
- **CRT terminal.** Black background, a green 2px border, a green outer glow, **scanlines** (repeating-linear-gradient), a **vignette**, a macOS-style traffic-light title bar and a pulsing status dot.
- `user-select: none` on the whole body (anti-copy).
- **Animations** (keyframes): `bounce`, `pulse`, `shake`, `glitch`/`tGlitch` (terminal error), `flashRed`, `ledFlare`, `markerPop`, `wrongMarkAnim`, `rippleWave`, `slotReveal`, `fragmentGlow`, `cursorBlink`, `modalScale`, `hintAppear`, `statusPulse`, `cntbeat`, `spin`.

### Responsive
- The flip grid goes from 7 columns to 4 below 680px. The logic SVG has `min-width:560px` inside a scroll wrapper. The site is really built for event desktops, though.

---

## 5. The 8 checkpoints in detail

### CP1 — "Circuit ↔ Real World" (memory matching)
- **Mechanic:** a 14-card memory game (7 pairs). **Purple cards** describe a circuit/LED behavior and **teal cards** describe a real-world system. The player flips one purple and then one teal, and correct pairs stay face-up.
- **Twist:** all cards **deal in** with a staggered scale-up, are **revealed for 3 seconds**, and then fly into the center and **shuffle with animation** before play.
- **Rules:** picking two cards of the same color gives a warning. **3 wrong in a row means a 15-second cooldown.** Live stat chips show Matched / Wrong streak / Remaining.
- **Pairs:**
  | Circuit behavior | Real-world system |
  |---|---|
  | LED ON only if ONE switch is ON (not both) | Staircase lighting (two-way switch) — *XOR* |
  | LED toggles its state every button press | Caps Lock / Power button — *T flip-flop* |
  | LED delays before turning OFF | Lift door closing delay |
  | LED responds to environment change | Auto brightness in phones — *LDR/sensor* |
  | LED pulses slowly and rhythmically | Heartbeat monitor |
  | LED turns ON only after holding button | Phone power ON (hold to start) |
  | LED pattern repeats after a delay | Washing machine cycle |
- **Card design:** 3:4 aspect ratio with a 3D `rotateY(180deg)` flip. The front shows an icon (⚡ CIRCUIT / 🌐 SYSTEM) and the back shows SVG art, a tag, the text and an icon.

### CP2 — "Logic Gates" (boolean expression)
- **Mechanic:** an SVG circuit with inputs A, B, C, D and five gates:
  G1 = NOT A, G2 = B·C, G3 = G1 + G2 (OR), G4 = C·D, **Y = NAND(G3, G4)**.
- The player types a **simplified boolean expression** (syntax hint: `*` AND, `+` OR, `'` NOT).
- **Answer:** `Y = ((A' + BC)·CD)'` = `(A'CD + BCD)'`.
- **Checking:** the input is normalised (case, spaces, `·×∧.*` stripped, `∨`→`+`, `!`→`'`) and compared against a list of accepted forms plus loose heuristics. A wrong answer shows the gate-by-gate trace as a hint.

### CP3 — "Spot the Difference" (5 images)
- **Mechanic:** an Original painting and a Copy sit side by side. The player clicks the **single difference** on the right image. There are 5 scenes in sequence with scene pips.
- **Hit detection:** the click is converted to the image's natural pixel coordinates and tested against a circle (`{x, y, r:35}`).
- **Feedback:** a correct hit draws a circle marker on **both** images. A wrong click flashes red with an X marker. Attempts are unlimited.
- Images are hotlinked from an external "counterfeit" game CDN. For your version, **use your own images**.

### CP4 — "Memory LED Sequence" (Simon-style)
- **Mechanic:** a 2×2 grid of big round LED buttons (red, green, blue, yellow, with radial-gradient glossy fills). Watch the sequence and repeat it.
- **Levels:** 3 levels with **5, 8 and 12** steps. The sequence is random, with fewer immediate repeats, and each step flashes about 700ms apart.
- **Penalty:** a wrong click gives a **5-second penalty**, then the sequence replays.

### CP5 — "☠️ The Forbidden Terminal" (hacker terminal)
- **Mechanic:** a fake CRT terminal (`BLACKBOX SECURE TERMINAL v2.4.1 — CLASSIFIED`, prompt `root@blackbox:~#`). It types out a boot banner in an ASCII box frame.
- Players run **fruit-named commands**: `APPLE`, `MANGO`, `CHERRY`, `GRAPE`, `BANANA`. They can type them or click the "known command" chips. Each one prints a staggered, log-style "code dump".
- Each dump **hides one letter in brackets** inside plausible tech jargon:
  - APPLE → `Baud rate setting: 9600 [N]`
  - MANGO → `Parity bit detected: [E]`
  - CHERRY → `Primary Work Register: [X]`
  - GRAPE → `Boot Partition: [U]-BOOT_v5`
  - BANANA → `Security Bit Status: [S]`
- A progress bar reads `SYSTEM PROBES: n / 5`. After all 5 probes an **ENTER PASSWORD** field appears.
- **Answer:** `NEXUS`.
- Unknown commands return random error lines and trigger a **glitch animation** on the terminal. Repeated commands print "already probed".

### CP6 — "Anagramania" (3 words)
- **Mechanic:** scrambled letters appear in a large spaced display with a category tag. Each word is re-shuffled randomly on load.
- **Delayed help:** after **20 seconds** the first letter and a themed hint appear.
- **Words:**
  | Category | Answer | Hint |
  |---|---|---|
  | Particle Physics | NEUTRINO | nearly massless particle; billions pass through you per second |
  | Sci-Fi Technology | HOLOGRAM | 3D light projection (Star Wars message) |
  | BlackBox Concepts | SINGULARITY | AI surpasses humans / center of a black hole |

### CP7 — "The Riddle Cipher" (10 Morse riddles)
- **Mechanic:** a grid of 10 riddle cards. Each holds a **4-line poem** about an electronic component plus a **Morse code string** as an extra clue. Each card has its own input and Submit button, and solved cards glow green.
- **Hidden helper:** clicking the amber badge "⚡ There are hidden hints on the page, LOOK CAREFULLY!" opens the **Morse key modal**.
- **Answers** (the Morse spells an abbreviation or the full word):
  | # | Morse | Decodes to | Answer |
  |---|---|---|---|
  | 1 | `.-.. . -..` | LED | LED |
  | 2 | `.-. . ...` | RES | RESISTOR |
  | 3 | `-.-. .- .--.` | CAP | CAPACITOR |
  | 4 | `... .-- .. - -.-. ....` | SWITCH | SWITCH |
  | 5 | `-... .- - - . .-. -.--` | BATTERY | BATTERY |
  | 6 | `-- --- - --- .-.` | MOTOR | MOTOR |
  | 7 | `-... ..- --.. --.. . .-.` | BUZZER | BUZZER |
  | 8 | `-.. .. --- -.. .` | DIODE | DIODE |
  | 9 | `.-- .. .-. .` | WIRE | WIRE |
  | 10 | `..-. ..- ... .` | FUSE | FUSE |
- Answers are stored **obfuscated**, not as plain text. Each one goes through a position-dependent Caesar shift (`char + index + 7 mod 26`), and the input is checked by encoding it the same way. This is only light obfuscation.

### CP8 — "Signal Decode" (binary LEDs → ASCII)
- **Mechanic:** a panel of **5 rows × 8 LEDs** (green glowing = 1, dark = 0). Each row is an 8-bit ASCII character.
- Rows decode to `67 65 76 75 66` = **C A L K B**. These letters are scrambled, and the player must reorder them into **BLACK**.
- **Hidden hints:**
  - The word "**broadcasting**" in the subtitle is secretly clickable and opens the **ASCII table modal**.
  - The riddle "*I speak in two, yet say so much. / Light and dark, no middle touch.*" (= binary) and the line "*Signals arrive distorted. Meaning requires order.*" (= unscramble) use **transparent text**. It appears only on hover or text selection.
- The answer is checked with the same shift-cipher hash (`ITJMV` = BLACK).

### Finish — Thank-you page
- A gradient background (purple→teal at 10%), a bouncing 🎉 and a gradient-text **"YOU DID IT!"** heading.
- It shows "All 8 Checkpoints Complete! 🏆" and "You've collected all 8 Puzzle Pieces! 🧩".
- A teal box says "🙋 Raise Your Hand! A volunteer will collect your 8 puzzle pieces and hand you your FINAL REWARD."
- It also shows the **total time remaining**.

---

## 6. Anti-cheat system (client-side)

| Measure | Implementation |
|---|---|
| No right-click | `contextmenu` → `preventDefault` |
| Block devtools/view-source/save/print keys | F12, Ctrl+Shift+I/J/C/K, Ctrl+U/S/P blocked |
| No drag / no text selection | `dragstart` blocked, `user-select:none` |
| Silence console | all `console.*` methods replaced with no-ops |
| DevTools-open detection | polls every 1.5s; if outer−inner window size > 200px, page is **blurred + made unclickable** |
| Tab switch | `visibilitychange` → violation |
| Window blur (alt-tab) | `window.blur` → violation |
| Fullscreen exit | `fullscreenchange` → violation |
| Back button | trapped with `pushState` |
| **Strike system** | 2 amber "⚠️ ANTI-CHEAT WARNING — n warning(s) left" screens (with "Return to Game" which re-enters fullscreen), **3rd strike = eliminated** |

> Note: this is all bypassable by a determined user, since answers and logic live in the client JS. It works as a deterrent for a supervised, in-person event.

---

## 7. Game-design patterns worth reusing

1. **Physical + digital progression.** Volunteer-delivered puzzle pieces gate each stage and give the room a social, theatrical feel.
2. **Variety of puzzle types.** The round mixes memory, logic, visual perception, sequence recall, exploration/reading, wordplay, cipher decoding and binary/ASCII.
3. **Consistent theme.** Electronics and hacking run through every checkpoint (LEDs, gates, components, terminal, binary).
4. **Escalating difficulty plus hidden layers.** Later checkpoints rely on **hidden hints** (secret clickable words, invisible hover text, an easter-egg badge). Players who explore the page get rewarded.
5. **Soft penalties over hard fails.** Cooldowns (15s, 5s) and unlimited retries stop blind guessing without ending the run.
6. **Timed help.** CP6 reveals a hint after 20 seconds.
7. **Juicy feedback.** Card dealing and shuffling animations, glows, shakes, red flashes, terminal glitches and progress bars.
8. **Resilience.** The state machine plus sessionStorage restore means an accidental refresh doesn't wipe progress, and the timer uses an absolute end timestamp.
9. **Answer obfuscation.** Hashed or shifted answers instead of plaintext (though server-side checking is better).

---

## 8. Technical architecture (as built)

- **One static `index.html`** (~4,400 lines, ~175 KB): inline `<style>`, inline `<script>`, Google Fonts. No framework and no backend. Deployed on Vercel.
- **Navigation:** `showPage(id)` toggles `.page.active`, and `setDots(n)` updates the header pills.
- **State object:**
  ```js
  { stage, cp1Done…cp8Done, timerStarted, timerEnd, cardsRevealed,
    eliminated, cheatWarnings, c3Scene, c3SceneDone[], c4LevelsDone[],
    c5FragmentsFound[], c7Solved[] }
  ```
- **Checkpoint completion pattern:** `showVol(n, next)` opens the volunteer overlay, and the Continue button runs `next()`. That callback marks the stage done, saves, shows the next page and runs its `initCx()`.
- **Data-driven puzzles:** each puzzle's content sits in a constant array (`PAIRS`, `C3_SCENES`, `C4_LEVEL_LENGTHS`, `C5_COMMANDS`, `c6Words`, `C7_RIDDLES`, `C8_ROWS`), which makes the content easy to swap.

---

## 9. Suggestions for your own version

- **Validate answers on a server** (e.g. a Vercel serverless function) so they aren't readable in the JS bundle. Also log completion times per team for a **leaderboard**.
- Add a **team name / ID entry** in the lobby. The original has none, so results can't be tracked.
- Replace hotlinked images with **your own assets**, and change all puzzle content, names and branding to your fest's theme.
- Consider a **volunteer PIN** on the "Got the piece — Continue" button, so players can't skip the physical step.
- Clean up the CSS: the original duplicates several blocks (terminal, `.t-line` styles defined twice).
- Keep the same strong ingredients: a dark neon palette, a two-color duality, monospace accents, a CRT terminal, hidden hints, cooldown penalties and a celebratory finish screen.
