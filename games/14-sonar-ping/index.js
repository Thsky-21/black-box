import { CONTENT } from './content.js';

export const meta = {
  id: '14-sonar-ping',
  kind: 'mini',
  title: 'Sonar Ping',
  answerKeys: ['sonar_navigation'],
  estimatedMinutes: 8,
};

/**
 * Render the Sonar Ping blind echolocation maze into `root` and start it.
 * @param {HTMLElement} root
 * @param {object} ctx
 * @returns {{ unmount(): void }}
 */
export function mount(root, ctx) {
  root.classList.add('game-14-sonar-ping');

  const maze = CONTENT.maze;
  const rows = maze.length;
  const cols = maze[0].length;
  const saved = (ctx.progress && typeof ctx.progress.get === 'function' ? ctx.progress.get() : null) || {};

  let pos =
    saved.pos && typeof saved.pos.x === 'number' && typeof saved.pos.y === 'number'
      ? { x: saved.pos.x, y: saved.pos.y }
      : { ...CONTENT.start };
  let pings = typeof saved.pings === 'number' ? saved.pings : 0;
  let wallHits = typeof saved.wallHits === 'number' ? saved.wallHits : 0;
  let solved = Boolean(saved.solved);
  let verifying = false;
  let pingTimeoutId = null;

  const activeTimers = new Set();

  function trackTimeout(fn, ms) {
    const id = setTimeout(() => {
      activeTimers.delete(id);
      fn();
    }, ms);
    activeTimers.add(id);
    return id;
  }

  function clearAllTimers() {
    if (pingTimeoutId !== null) {
      clearTimeout(pingTimeoutId);
      pingTimeoutId = null;
    }
    activeTimers.forEach((id) => clearTimeout(id));
    activeTimers.clear();
  }

  let cellsHtml = '';
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const val = maze[r][c];
      const cls = val === 1 ? 'is-wall' : val === 2 ? 'is-exit' : 'is-path';
      cellsHtml += `<div class="sp-cell ${cls}" data-r="${r}" data-c="${c}"></div>`;
    }
  }

  root.innerHTML = `
    <p class="bb-subtitle">${CONTENT.subtitle}</p>
    <div class="bb-badge">${CONTENT.badgeText}</div>

    <div class="bb-instructions">
      ${CONTENT.rules
        .map(
          (r) => `
        <div class="bb-rule">
          <span>${r.icon}</span>
          <span>${r.html}</span>
        </div>
      `
        )
        .join('')}
    </div>

    <div class="bb-stats">
      <div class="bb-stat">
        <div class="bb-stat__val" data-stat="pings">${pings}</div>
        <div class="bb-stat__lbl">Sonar Pings</div>
      </div>
      <div class="bb-stat">
        <div class="bb-stat__val" data-stat="hits">${wallHits}</div>
        <div class="bb-stat__lbl">Wall Bumps</div>
      </div>
      <div class="bb-stat">
        <div class="bb-stat__val" data-stat="status">${solved ? 'ESCAPED' : 'BLIND'}</div>
        <div class="bb-stat__lbl">Nav Status</div>
      </div>
    </div>

    <div class="sp-stage-shell${solved ? ' is-solved' : ''}" data-stage-shell>
      <div class="sp-flash-overlay" aria-hidden="true"></div>
      <div class="sp-board" data-board tabindex="0" aria-label="13 by 13 Blind Sonar Maze">
        <div class="sp-radar-wave" data-radar-wave aria-hidden="true"></div>
        <div class="sp-grid">${cellsHtml}</div>
        <div class="sp-player" data-player>
          <div class="sp-player-dot"></div>
        </div>
      </div>
    </div>

    <div class="bb-feedback" data-feedback></div>

    <div class="sp-controls">
      <div class="sp-dpad" aria-label="Directional movement controls">
        <button type="button" class="sp-dpad-btn sp-dpad-up" data-dir="0,-1" aria-label="Move Up">▲</button>
        <button type="button" class="sp-dpad-btn sp-dpad-left" data-dir="-1,0" aria-label="Move Left">◄</button>
        <button type="button" class="sp-dpad-btn sp-dpad-down" data-dir="0,1" aria-label="Move Down">▼</button>
        <button type="button" class="sp-dpad-btn sp-dpad-right" data-dir="1,0" aria-label="Move Right">►</button>
      </div>

      <button type="button" class="bb-btn bb-btn--gradient sp-ping-btn" data-action="ping">
        📡 PING
      </button>

      <button type="button" class="bb-btn bb-btn--ghost" data-action="reset">
        Reset
      </button>
    </div>
  `;

  const stageShell = root.querySelector('[data-stage-shell]');
  const boardEl = root.querySelector('[data-board]');
  const playerEl = root.querySelector('[data-player]');
  const cellEls = Array.from(root.querySelectorAll('.sp-cell'));
  const statPingsEl = root.querySelector('[data-stat="pings"]');
  const statHitsEl = root.querySelector('[data-stat="hits"]');
  const statStatusEl = root.querySelector('[data-stat="status"]');
  const feedbackEl = root.querySelector('[data-feedback]');
  const pingBtn = root.querySelector('[data-action="ping"]');
  const resetBtn = root.querySelector('[data-action="reset"]');
  const dpadBtns = Array.from(root.querySelectorAll('[data-dir]'));

  function setFeedback(type, message) {
    feedbackEl.className = 'bb-feedback';
    if (!message) {
      feedbackEl.textContent = '';
      return;
    }
    feedbackEl.classList.add(`is-${type}`);
    feedbackEl.textContent = message;
  }

  function saveProgress() {
    if (ctx.progress && typeof ctx.progress.set === 'function') {
      ctx.progress.set({ pos, pings, wallHits, solved });
    }
  }

  function triggerWallFlash() {
    stageShell.classList.remove('is-wall-hit');
    void stageShell.offsetWidth;
    stageShell.classList.add('is-wall-hit');
    trackTimeout(() => stageShell.classList.remove('is-wall-hit'), 400);
  }

  function renderUI() {
    playerEl.style.left = `${(pos.x / cols) * 100}%`;
    playerEl.style.top = `${(pos.y / rows) * 100}%`;

    statPingsEl.textContent = String(pings);
    statHitsEl.textContent = String(wallHits);
    statStatusEl.textContent = solved ? 'ESCAPED' : 'BLIND';

    stageShell.classList.toggle('is-solved', solved);
    pingBtn.disabled = solved || verifying;
    resetBtn.disabled = solved || verifying;
    dpadBtns.forEach((b) => (b.disabled = solved || verifying));
  }

  function emitPing() {
    if (solved || verifying) return;

    pings += 1;
    saveProgress();
    renderUI();

    if (pingTimeoutId !== null) {
      clearTimeout(pingTimeoutId);
      pingTimeoutId = null;
    }

    // Center radar radial gradient on player coordinates
    const pxPct = ((pos.x + 0.5) / cols) * 100;
    const pyPct = ((pos.y + 0.5) / rows) * 100;
    boardEl.style.setProperty('--ping-x', `${pxPct}%`);
    boardEl.style.setProperty('--ping-y', `${pyPct}%`);

    boardEl.classList.remove('ping-active');
    cellEls.forEach((cell) => {
      const r = Number(cell.dataset.r);
      const c = Number(cell.dataset.c);
      const dist = Math.hypot(c - pos.x, r - pos.y);
      cell.classList.toggle('is-pinged', dist <= CONTENT.pingRadius);
    });

    void boardEl.offsetWidth;
    boardEl.classList.add('ping-active');
    setFeedback('info', `Sonar Ping #${pings} emitted (${CONTENT.pingDurationMs / 1000}s echo)...`);

    pingTimeoutId = setTimeout(() => {
      pingTimeoutId = null;
      boardEl.classList.remove('ping-active');
      cellEls.forEach((cell) => cell.classList.remove('is-pinged'));
    }, CONTENT.pingDurationMs);
  }

  async function validateEscape() {
    if (solved || verifying) return;
    verifying = true;
    renderUI();

    const exitToken = `maze_exit_${pos.x}_${pos.y}`;
    try {
      const ok = await ctx.checkAnswer('sonar_navigation', exitToken);
      if (ok) {
        solved = true;
        if (pingTimeoutId !== null) {
          clearTimeout(pingTimeoutId);
          pingTimeoutId = null;
        }
        boardEl.classList.remove('ping-active');
        saveProgress();
        renderUI();
        setFeedback('success', `Exit reached in ${pings} pings! Full labyrinth map illuminated.`);

        trackTimeout(() => {
          ctx.complete();
        }, 900);
      }
    } finally {
      verifying = false;
      renderUI();
    }
  }

  function movePlayer(dx, dy) {
    if (solved || verifying) return;
    const nx = pos.x + dx;
    const ny = pos.y + dy;

    if (nx < 0 || nx >= cols || ny < 0 || ny >= rows || maze[ny][nx] === 1) {
      wallHits += 1;
      triggerWallFlash();
      setFeedback('error', 'Wall impact! Bounced back into corridor.');
      saveProgress();
      renderUI();
      return;
    }

    pos = { x: nx, y: ny };
    setFeedback('', '');
    saveProgress();
    renderUI();

    if (maze[ny][nx] === 2) {
      validateEscape();
    }
  }

  // Keyboard navigation & Spacebar Ping
  root.ownerDocument.addEventListener(
    'keydown',
    (e) => {
      if (solved || verifying) return;
      const tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          e.preventDefault();
          movePlayer(0, -1);
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          e.preventDefault();
          movePlayer(0, 1);
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          e.preventDefault();
          movePlayer(-1, 0);
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          e.preventDefault();
          movePlayer(1, 0);
          break;
        case ' ':
        case 'Spacebar':
          e.preventDefault();
          if (!e.repeat) emitPing();
          break;
      }
    },
    { signal: ctx.signal }
  );

  dpadBtns.forEach((btn) => {
    const [dx, dy] = btn.dataset.dir.split(',').map(Number);
    btn.addEventListener(
      'click',
      () => {
        movePlayer(dx, dy);
      },
      { signal: ctx.signal }
    );
  });

  pingBtn.addEventListener(
    'click',
    () => {
      emitPing();
      boardEl.focus();
    },
    { signal: ctx.signal }
  );

  resetBtn.addEventListener(
    'click',
    () => {
      if (solved || verifying) return;
      clearAllTimers();
      boardEl.classList.remove('ping-active');
      cellEls.forEach((c) => c.classList.remove('is-pinged'));
      pos = { ...CONTENT.start };
      pings = 0;
      wallHits = 0;
      setFeedback('info', 'Position and sonar counter reset.');
      saveProgress();
      renderUI();
    },
    { signal: ctx.signal }
  );

  renderUI();
  if (!solved && maze[pos.y][pos.x] === 2) {
    validateEscape();
  }

  return {
    unmount: () => {
      clearAllTimers();
    },
  };
}
