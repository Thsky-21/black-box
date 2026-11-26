import { CONTENT } from './content.js';

export const meta = {
  id: '09-hex-core-bypass',
  kind: 'mini',
  title: 'Hex-Core Bypass',
  answerKeys: ['hex_rotation_state'],
  estimatedMinutes: 8,
};

// Exact edge midpoints on a 104x120 pointy-top hexagon centered at (52, 60)
const EDGE_POINTS = [
  { x: 78, y: 15 },  // 0: Upper-Right
  { x: 104, y: 60 }, // 1: Right
  { x: 78, y: 105 }, // 2: Lower-Right
  { x: 26, y: 105 }, // 3: Lower-Left
  { x: 0, y: 60 },   // 4: Left
  { x: 26, y: 15 },  // 5: Upper-Left
];

/**
 * Return rotated edge set for a hex given baseWires and angle (multiples of 60).
 */
function getRotatedEdgeSet(baseWires, angleDeg) {
  const steps = (((Math.round(angleDeg / 60)) % 6) + 6) % 6;
  return new Set(baseWires.map((e) => (e + steps) % 6));
}

/**
 * Count matched shared edges across the 7-hex cluster (for live visual telemetry).
 */
function countMatchedConnections(tiles, angles) {
  const edgeSets = tiles.map((t, i) => getRotatedEdgeSet(t.baseWires, angles[i]));
  let matched = 0;
  let activeLinks = 0;

  for (const [a, ea, b, eb] of CONTENT.adjacencies) {
    const hasA = edgeSets[a].has(ea);
    const hasB = edgeSets[b].has(eb);
    if (hasA && hasB) activeLinks += 1;
    if (hasA === hasB) matched += 1;
  }

  return { matched, activeLinks, totalPairs: CONTENT.adjacencies.length };
}

/**
 * True only when every shared edge agrees AND no tile has a dangling outer wire.
 */
function isClusterClosed(tiles, angles) {
  const edgeSets = tiles.map((t, i) => getRotatedEdgeSet(t.baseWires, angles[i]));
  const sharedMasks = tiles.map(() => new Set());
  for (const [a, ea, b, eb] of CONTENT.adjacencies) {
    sharedMasks[a].add(ea);
    sharedMasks[b].add(eb);
  }
  for (let i = 0; i < tiles.length; i++) {
    for (const e of edgeSets[i]) {
      if (!sharedMasks[i].has(e)) return false;
    }
  }
  const { matched, totalPairs } = countMatchedConnections(tiles, angles);
  return matched === totalPairs;
}

/**
 * Render inner SVG circuit wires for a hexagon at its base (0 deg) orientation.
 */
function renderHexSvg(baseWires) {
  const lines = baseWires
    .map((e) => {
      const pt = EDGE_POINTS[e];
      return `
        <line class="hc-wire-casing" x1="52" y1="60" x2="${pt.x}" y2="${pt.y}" />
        <line class="hc-wire-line" x1="52" y1="60" x2="${pt.x}" y2="${pt.y}" />
        <circle class="hc-wire-tip" cx="${pt.x}" cy="${pt.y}" r="3.5" />
      `;
    })
    .join('');

  return `
    <svg class="hc-hex-svg" viewBox="0 0 104 120" aria-hidden="true">
      <g class="hc-wire-group">
        ${lines}
        <circle class="hc-wire-hub" cx="52" cy="60" r="6" />
      </g>
    </svg>
  `;
}

/**
 * Render the Hex-Core Bypass puzzle into `root` and start it.
 * @param {HTMLElement} root
 * @param {object} ctx
 * @returns {{ unmount(): void }}
 */
export function mount(root, ctx) {
  root.classList.add('game-09-hex-core-bypass');

  const tiles = CONTENT.tiles;
  const saved = (ctx.progress && typeof ctx.progress.get === 'function' ? ctx.progress.get() : null) || {};

  let angles =
    Array.isArray(saved.angles) && saved.angles.length === tiles.length
      ? saved.angles.map((a) => (((Math.round(Number(a) / 60) * 60) % 360) + 360) % 360)
      : tiles.map((t) => t.initialAngle);

  let displayAngles = [...angles];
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

    <div class="bb-stats">
      <div class="bb-stat">
        <div class="bb-stat__val" data-stat="links">0</div>
        <div class="bb-stat__lbl">Linked Edges</div>
      </div>
      <div class="bb-stat">
        <div class="bb-stat__val" data-stat="moves">${moves}</div>
        <div class="bb-stat__lbl">Rotations</div>
      </div>
      <div class="bb-stat">
        <div class="bb-stat__val" data-stat="status">${solved ? 'BYPASSED' : 'SCRAMBLED'}</div>
        <div class="bb-stat__lbl">Core State</div>
      </div>
    </div>

    <div class="hc-stage-shell${solved ? ' is-solved' : ''}" data-stage-shell>
      <div class="hc-cluster" role="group" aria-label="7-Hexagon Honeycomb Cluster">
        ${tiles
          .map(
            (tile, idx) => `
          <div
            class="hc-hex-slot"
            data-hex-slot="${idx}"
            style="left: ${tile.cx}px; top: ${tile.cy}px;"
          >
            <button
              type="button"
              class="hc-hex-btn"
              data-hex-btn="${idx}"
              aria-label="Hexagon ${tile.label}, angle ${angles[idx]} degrees"
              style="transform: rotate(${displayAngles[idx]}deg)"
            >
              <div class="hc-hex-face">
                ${renderHexSvg(tile.baseWires)}
              </div>
            </button>
          </div>
        `
          )
          .join('')}
      </div>
    </div>

    <div class="bb-feedback" data-feedback></div>

    <div class="hc-actions">
      <button type="button" class="bb-btn bb-btn--ghost" data-action="reset">
        Reset Cluster
      </button>
    </div>
  `;

  const stageShell = root.querySelector('[data-stage-shell]');
  const hexSlotEls = Array.from(root.querySelectorAll('[data-hex-slot]'));
  const hexBtns = Array.from(root.querySelectorAll('[data-hex-btn]'));
  const statLinksEl = root.querySelector('[data-stat="links"]');
  const statMovesEl = root.querySelector('[data-stat="moves"]');
  const statStatusEl = root.querySelector('[data-stat="status"]');
  const feedbackEl = root.querySelector('[data-feedback]');
  const resetBtn = root.querySelector('[data-action="reset"]');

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
      ctx.progress.set({ angles, moves, solved });
    }
  }

  function renderUI() {
    const { activeLinks } = countMatchedConnections(tiles, angles);

    // Highlight hexes that currently have zero dangling outer/unmatched wires
    const edgeSets = tiles.map((t, i) => getRotatedEdgeSet(t.baseWires, angles[i]));
    const sharedMasks = tiles.map(() => new Set());
    CONTENT.adjacencies.forEach(([a, ea, b, eb]) => {
      sharedMasks[a].add(ea);
      sharedMasks[b].add(eb);
    });

    tiles.forEach((tile, idx) => {
      const btn = hexBtns[idx];
      const slot = hexSlotEls[idx];
      btn.style.transform = `rotate(${displayAngles[idx]}deg)`;
      btn.setAttribute('aria-label', `Hexagon ${tile.label}, angle ${angles[idx]} degrees`);
      btn.disabled = solved;

      // Check if all edges on this hex point inward to a shared neighbor edge
      const noOuterDangle = [...edgeSets[idx]].every((e) => sharedMasks[idx].has(e));
      slot.classList.toggle('is-linked', noOuterDangle && activeLinks > 0);
    });

    statLinksEl.textContent = String(activeLinks);
    statMovesEl.textContent = String(moves);
    statStatusEl.textContent = solved ? 'BYPASSED' : 'SCRAMBLED';

    stageShell.classList.toggle('is-solved', solved);
    resetBtn.disabled = solved;
  }

  async function validateCluster() {
    if (solved || verifying) return;
    verifying = true;

    const serializedState = angles.join(',');

    try {
      const ok = await ctx.checkAnswer('hex_rotation_state', serializedState);
      if (ok) {
        solved = true;
        saveProgress();
        renderUI();
        setFeedback('success', 'Hex-core circuit closed! All 7 nodes synchronized.');

        trackTimeout(() => {
          ctx.complete();
        }, 900);
      }
    } finally {
      verifying = false;
    }
  }

  function onHexClick(idx) {
    if (solved || verifying) return;

    angles[idx] = (angles[idx] + 60) % 360;
    displayAngles[idx] += 60;
    moves += 1;

    setFeedback('', '');
    saveProgress();
    renderUI();

    if (isClusterClosed(tiles, angles)) {
      validateCluster();
    }
  }

  hexBtns.forEach((btn, idx) => {
    btn.addEventListener('click', () => onHexClick(idx), { signal: ctx.signal });
  });

  resetBtn.addEventListener(
    'click',
    () => {
      if (solved || verifying) return;
      angles = tiles.map((t) => t.initialAngle);
      displayAngles = [...angles];
      moves = 0;
      setFeedback('info', 'Honeycomb cluster reset to initial scramble.');
      saveProgress();
      renderUI();
    },
    { signal: ctx.signal }
  );

  renderUI();
  if (!solved && isClusterClosed(tiles, angles)) {
    validateCluster();
  }

  return {
    unmount() {
      activeTimers.forEach((id) => clearTimeout(id));
      activeTimers.clear();
    },
  };
}
