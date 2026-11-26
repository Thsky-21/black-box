import { CONTENT } from './content.js';

export const meta = {
  id: '01-server-routing',
  kind: 'mini',
  title: 'Server Routing',
  answerKeys: ['grid_state'],
  estimatedMinutes: 5,
};

// Neighbor offsets for clockwise directions: 0=Top, 1=Right, 2=Bottom, 3=Left
const DIRS = [
  { dr: -1, dc: 0, opp: 2 },
  { dr: 0, dc: 1, opp: 3 },
  { dr: 1, dc: 0, opp: 0 },
  { dr: 0, dc: -1, opp: 1 },
];

/**
 * Compute active ports [Top, Right, Bottom, Left] for a tile at a given rotation.
 */
function getPorts(type, rot) {
  const base = CONTENT.basePorts[type] || [0, 0, 0, 0];
  const r = ((rot % 4) + 4) % 4;
  return [
    base[(0 - r + 4) % 4],
    base[(1 - r + 4) % 4],
    base[(2 - r + 4) % 4],
    base[(3 - r + 4) % 4],
  ];
}

/**
 * Compute all grid indices currently receiving live signal from the Mainframe.
 * Used purely for live visual telemetry (lighting up connected wires in teal).
 */
function computePoweredSet(tiles, rotations, size) {
  const powered = new Set();
  const mainframeIdx = tiles.findIndex((t) => t.type === 'M');
  if (mainframeIdx === -1) return powered;

  const queue = [mainframeIdx];
  powered.add(mainframeIdx);

  while (queue.length > 0) {
    const idx = queue.shift();
    const r = Math.floor(idx / size);
    const c = idx % size;
    const ports = getPorts(tiles[idx].type, rotations[idx]);

    for (let d = 0; d < 4; d++) {
      if (!ports[d]) continue;
      const nr = r + DIRS[d].dr;
      const nc = c + DIRS[d].dc;
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;

      const nIdx = nr * size + nc;
      if (powered.has(nIdx)) continue;

      const nPorts = getPorts(tiles[nIdx].type, rotations[nIdx]);
      if (nPorts[DIRS[d].opp]) {
        powered.add(nIdx);
        queue.push(nIdx);
      }
    }
  }

  return powered;
}

/**
 * Serialize current grid rotation values into the canonical state string
 * sent to ctx.checkAnswer('grid_state', ...).
 */
function buildGridStateString(tiles, rotations, size) {
  const rows = [];
  for (let r = 0; r < size; r++) {
    let rowStr = '';
    for (let c = 0; c < size; c++) {
      const idx = r * size + c;
      const tile = tiles[idx];
      const normRot = tile.type === 'I' ? rotations[idx] % 2 : rotations[idx] % 4;
      rowStr += String(normRot);
    }
    rows.push(rowStr);
  }
  return rows.join('-');
}

/**
 * Build SVG path markup for each tile type at base rotation (0).
 */
function renderTileSvg(type) {
  let paths = '';
  let junction = '';

  switch (type) {
    case 'M':
      paths = `
        <path class="sr-wire-casing" d="M 50 50 L 50 100" />
        <path class="sr-wire-core" d="M 50 50 L 50 100" />
        <path class="sr-wire-highlight" d="M 50 50 L 50 100" />
      `;
      break;
    case 'C':
      paths = `
        <path class="sr-wire-casing" d="M 50 0 L 50 50" />
        <path class="sr-wire-core" d="M 50 0 L 50 50" />
        <path class="sr-wire-highlight" d="M 50 0 L 50 50" />
      `;
      break;
    case 'I':
      paths = `
        <path class="sr-wire-casing" d="M 50 0 L 50 100" />
        <path class="sr-wire-core" d="M 50 0 L 50 100" />
        <path class="sr-wire-highlight" d="M 50 0 L 50 100" />
      `;
      break;
    case 'L':
      paths = `
        <path class="sr-wire-casing" d="M 50 0 L 50 38 Q 50 50 62 50 L 100 50" />
        <path class="sr-wire-core" d="M 50 0 L 50 38 Q 50 50 62 50 L 100 50" />
        <path class="sr-wire-highlight" d="M 50 0 L 50 38 Q 50 50 62 50 L 100 50" />
      `;
      break;
    case 'T':
      paths = `
        <path class="sr-wire-casing" d="M 0 50 L 100 50 M 50 0 L 50 50" />
        <path class="sr-wire-core" d="M 0 50 L 100 50 M 50 0 L 50 50" />
        <path class="sr-wire-highlight" d="M 0 50 L 100 50 M 50 0 L 50 50" />
      `;
      junction = `<circle class="sr-junction-dot" cx="50" cy="50" r="6" />`;
      break;
  }

  return `
    <svg class="sr-svg" viewBox="0 0 100 100" aria-hidden="true">
      ${paths}
      ${junction}
    </svg>
  `;
}

/**
 * Render the Server Routing game into `root` and start it.
 * @param {HTMLElement} root
 * @param {object} ctx
 * @returns {{ unmount(): void }}
 */
export function mount(root, ctx) {
  root.classList.add('game-01-server-routing');

  const size = CONTENT.gridSize;
  const tiles = CONTENT.tiles;
  const saved = (ctx.progress && typeof ctx.progress.get === 'function' ? ctx.progress.get() : null) || {};

  // Restore saved rotations or start from initial scrambled layout
  let rotations = Array.isArray(saved.rotations) && saved.rotations.length === tiles.length
    ? saved.rotations.map((val, i) => (tiles[i].locked ? tiles[i].initialRot : ((Number(val) % 4) + 4) % 4))
    : tiles.map((t) => t.initialRot);

  // Track cumulative clockwise degrees separately for smooth forward-only animation
  let displayRotations = [...rotations];
  let moves = typeof saved.moves === 'number' ? saved.moves : 0;
  let solved = Boolean(saved.solved);
  let verifying = false;
  const activeTimers = new Set();

  function trackTimeout(fn, ms) {
    const id = setTimeout(() => {
      activeTimers.delete(id);
      fn();
    }, ms);
    activeTimers.add(id);
    return id;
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

    <div class="sr-header-meta">
      <div class="bb-stats" style="margin-bottom:0">
        <div class="bb-stat">
          <div class="bb-stat__val" data-stat="clients">0 / 3</div>
          <div class="bb-stat__lbl">Clients Online</div>
        </div>
        <div class="bb-stat">
          <div class="bb-stat__val" data-stat="nodes">1 / ${tiles.length}</div>
          <div class="bb-stat__lbl">Active Nodes</div>
        </div>
        <div class="bb-stat">
          <div class="bb-stat__val" data-stat="moves">${moves}</div>
          <div class="bb-stat__lbl">Rotations</div>
        </div>
      </div>

      <div class="sr-clients-bar">
        <span class="sr-clients-label">Targets</span>
        <div class="bb-pips">
          <div class="bb-pip sr-pip-node" data-client-pip="1">C1</div>
          <div class="bb-pip sr-pip-node" data-client-pip="2">C2</div>
          <div class="bb-pip sr-pip-node" data-client-pip="3">C3</div>
        </div>
      </div>
    </div>

    <div class="sr-board-shell" data-board-shell>
      <div class="sr-grid" role="grid" aria-label="5 by 5 Server Routing Grid">
        ${tiles
          .map((tile, idx) => {
            const typeClass =
              tile.type === 'M'
                ? 'is-mainframe is-locked'
                : tile.type === 'C'
                  ? 'is-client is-locked'
                  : '';
            const badge = tile.label
              ? `<span class="sr-node-badge">${tile.label}</span>`
              : '';
            const ariaLabel = tile.locked
              ? `${tile.label} node (locked)`
              : `Wire tile row ${Math.floor(idx / size) + 1} column ${(idx % size) + 1}`;

            return `
              <button
                type="button"
                class="sr-tile ${typeClass}"
                data-tile-idx="${idx}"
                aria-label="${ariaLabel}"
              >
                <div class="sr-wire-rotor" data-rotor="${idx}" style="transform: rotate(${displayRotations[idx] * 90}deg)">
                  ${renderTileSvg(tile.type)}
                </div>
                ${badge}
              </button>
            `;
          })
          .join('')}
      </div>
    </div>

    <div class="sr-progress-wrap">
      <div class="bb-progress">
        <div class="bb-progress__fill" data-progress-fill style="width: 0%"></div>
      </div>
    </div>

    <div class="bb-feedback" data-feedback></div>

    <div class="sr-actions">
      <button type="button" class="bb-btn bb-btn--primary" data-action="verify">
        Verify Uplink
      </button>
      <button type="button" class="bb-btn bb-btn--ghost" data-action="reset">
        Reset Grid
      </button>
    </div>
  `;

  const boardShell = root.querySelector('[data-board-shell]');
  const feedbackEl = root.querySelector('[data-feedback]');
  const statClientsEl = root.querySelector('[data-stat="clients"]');
  const statNodesEl = root.querySelector('[data-stat="nodes"]');
  const statMovesEl = root.querySelector('[data-stat="moves"]');
  const progressFillEl = root.querySelector('[data-progress-fill]');
  const verifyBtn = root.querySelector('[data-action="verify"]');
  const resetBtn = root.querySelector('[data-action="reset"]');
  const tileEls = Array.from(root.querySelectorAll('[data-tile-idx]'));
  const rotorEls = Array.from(root.querySelectorAll('[data-rotor]'));
  const clientPipEls = {
    1: root.querySelector('[data-client-pip="1"]'),
    2: root.querySelector('[data-client-pip="2"]'),
    3: root.querySelector('[data-client-pip="3"]'),
  };

  function setFeedback(type, message) {
    feedbackEl.className = 'bb-feedback';
    if (!message) {
      feedbackEl.textContent = '';
      return;
    }
    feedbackEl.classList.add(`is-${type}`);
    feedbackEl.textContent = message;
  }

  function triggerShake(el, className) {
    el.classList.remove(className);
    // Force reflow so rapid consecutive invalid actions replay the shake
    void el.offsetWidth;
    el.classList.add(className);
    trackTimeout(() => el.classList.remove(className), 380);
  }

  function saveProgress() {
    if (ctx.progress && typeof ctx.progress.set === 'function') {
      ctx.progress.set({ rotations, moves, solved });
    }
  }

  function updateBoardView() {
    const powered = computePoweredSet(tiles, rotations, size);
    let clientsOnline = 0;

    tiles.forEach((tile, idx) => {
      const tileEl = tileEls[idx];
      const rotorEl = rotorEls[idx];
      const isOn = powered.has(idx);

      tileEl.classList.toggle('is-powered', isOn);
      rotorEl.style.transform = `rotate(${displayRotations[idx] * 90}deg)`;

      if (tile.type === 'C' && tile.clientIndex) {
        if (isOn) clientsOnline += 1;
        const pip = clientPipEls[tile.clientIndex];
        if (pip) pip.classList.toggle('is-done', isOn);
      }
    });

    statClientsEl.textContent = `${clientsOnline} / 3`;
    statNodesEl.textContent = `${powered.size} / ${tiles.length}`;
    statMovesEl.textContent = String(moves);

    const pct = Math.round((powered.size / tiles.length) * 100);
    progressFillEl.style.width = `${pct}%`;

    if (solved) {
      boardShell.classList.add('is-solved');
      verifyBtn.disabled = true;
      resetBtn.disabled = true;
    }

    return clientsOnline;
  }

  async function validateSolution({ silentOnFail = false } = {}) {
    if (solved || verifying) return;
    verifying = true;

    const currentStateString = buildGridStateString(tiles, rotations, size);

    try {
      const ok = await ctx.checkAnswer('grid_state', currentStateString);
      if (ok) {
        solved = true;
        saveProgress();
        boardShell.classList.add('is-solved');
        verifyBtn.disabled = true;
        resetBtn.disabled = true;
        setFeedback('success', 'All 3 Clients online! Uplink verified — routing stabilized.');
        trackTimeout(() => {
          ctx.complete();
        }, 500);
      } else if (silentOnFail) {
        setFeedback('info', 'All 3 Clients show signal. Press Verify Uplink to confirm the route.');
      } else {
        triggerShake(boardShell, 'is-shake');
        setFeedback('error', 'Routing incomplete — verify all 3 Clients receive unbroken signal from the Mainframe.');
      }
    } finally {
      verifying = false;
    }
  }

  function onTileClick(idx) {
    if (solved || verifying) return;
    const tile = tiles[idx];

    if (tile.locked) {
      triggerShake(tileEls[idx], 'is-tile-shake');
      setFeedback('info', `${tile.label} node is hardware-locked. Rotate the wire conduits around it.`);
      return;
    }

    rotations[idx] = (rotations[idx] + 1) % 4;
    displayRotations[idx] += 1;
    moves += 1;

    setFeedback('', '');
    saveProgress();
    const clientsOnline = updateBoardView();

    // Candidate check via framework answer validator when signal reaches all 3 clients
    if (clientsOnline === 3) {
      validateSolution({ silentOnFail: true });
    }
  }

  function onReset() {
    if (solved || verifying) return;
    rotations = tiles.map((t) => t.initialRot);
    displayRotations = [...rotations];
    moves = 0;
    setFeedback('info', 'Grid conduits reset to initial scramble.');
    saveProgress();
    updateBoardView();
  }

  tileEls.forEach((btn, idx) => {
    btn.addEventListener('click', () => onTileClick(idx), { signal: ctx.signal });
  });

  // Only a fully connected board is sent to the server: an incomplete one can never be
  // correct, and sending it would count toward the server's wrong-answer lockout.
  function onVerify() {
    if (solved || verifying) return;
    if (updateBoardView() < 3) {
      triggerShake(boardShell, 'is-shake');
      setFeedback('error', 'Routing incomplete — verify all 3 Clients receive unbroken signal from the Mainframe.');
      return;
    }
    validateSolution({ silentOnFail: false });
  }

  verifyBtn.addEventListener('click', onVerify, {
    signal: ctx.signal,
  });

  resetBtn.addEventListener('click', onReset, { signal: ctx.signal });

  // Initial render sync (and resume verification if saved state is already connected)
  const initialClients = updateBoardView();
  if (!solved && initialClients === 3) {
    validateSolution({ silentOnFail: true });
  }

  return {
    unmount() {
      activeTimers.forEach((id) => clearTimeout(id));
      activeTimers.clear();
    },
  };
}
