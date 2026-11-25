import { CONTENT } from './content.js';

export const meta = {
  id: '03-laser-bounce',
  kind: 'mini',
  title: 'Laser Bounce',
  estimatedMinutes: 10,
  answerKeys: ['mirror_config'],
};

// Directions: 0=Up, 1=Right, 2=Down, 3=Left
const DR = [-1, 0, 1, 0];
const DC = [0, 1, 0, -1];
const DIR_ARROWS = ['▲', '►', '▼', '◄'];

// Single-sided 45-degree mirror reflection map by rotation (0..3)
const REFLECT = [
  { 1: 0, 2: 3 }, // rot 0: '/' facing NW
  { 2: 1, 3: 0 }, // rot 1: '\' facing NE
  { 3: 2, 0: 1 }, // rot 2: '/' facing SE
  { 0: 3, 1: 2 }, // rot 3: '\' facing SW
];

/**
 * Raycast the laser beam across the 7x7 grid and return path points + hit status.
 */
function traceLaser(size, emitter, receiver, obsSet, mirrorMap) {
  let r = emitter.r;
  let c = emitter.c;
  let d = emitter.dir;

  const points = [{ x: c * 100 + 50, y: r * 100 + 50 }];
  const litMirrors = new Set();
  const seen = new Set();
  let hitReceiver = false;
  let endStatus = 'wall'; // 'receiver' | 'obstacle' | 'back' | 'wall' | 'loop'

  for (let step = 0; step < 64; step++) {
    const nr = r + DR[d];
    const nc = c + DC[d];

    if (nr < 0 || nr >= size || nc < 0 || nc >= size) {
      // Extend beam to outer border of the current cell
      points.push({
        x: c * 100 + 50 + DC[d] * 50,
        y: r * 100 + 50 + DR[d] * 50,
      });
      endStatus = 'wall';
      break;
    }

    r = nr;
    c = nc;
    const key = `${r},${c}`;

    if (r === receiver.r && c === receiver.c) {
      points.push({ x: c * 100 + 50, y: r * 100 + 50 });
      hitReceiver = true;
      endStatus = 'receiver';
      break;
    }

    if (obsSet.has(key)) {
      // Stop right at the edge of the obstacle block
      points.push({
        x: c * 100 + 50 - DC[d] * 40,
        y: r * 100 + 50 - DR[d] * 40,
      });
      endStatus = 'obstacle';
      break;
    }

    if (mirrorMap.has(key)) {
      const m = mirrorMap.get(key);
      const nextD = REFLECT[m.rot][d];
      points.push({ x: c * 100 + 50, y: r * 100 + 50 });

      if (nextD === undefined) {
        endStatus = 'back';
        break;
      }

      litMirrors.add(key);
      d = nextD;
    }

    const stateKey = `${r},${c},${d}`;
    if (seen.has(stateKey)) {
      endStatus = 'loop';
      break;
    }
    seen.add(stateKey);
  }

  return { points, hitReceiver, litMirrors, endStatus };
}

/**
 * Serialize all mirrors currently on the grid sorted row-major by (r * size + c).
 */
function serializeMirrorConfig(mirrorList, size) {
  return [...mirrorList]
    .sort((a, b) => a.r * size + a.c - (b.r * size + b.c))
    .map((m) => `${m.r},${m.c}:${((m.rot % 4) + 4) % 4}`)
    .join('|');
}

function renderMirrorGraphic(displayRot) {
  return `
    <div class="lb-mirror-rotor" style="transform: rotate(${displayRot * 90}deg)">
      <svg class="lb-mirror-svg" viewBox="0 0 100 100" aria-hidden="true">
        <polygon class="lb-mirror-back" points="86,18 86,86 18,86" />
        <line class="lb-mirror-face" x1="16" y1="84" x2="84" y2="16" />
      </svg>
    </div>
  `;
}

/**
 * Render the Laser Bounce game into `root` and start it.
 * @param {HTMLElement} root
 * @param {object} ctx
 * @returns {{ unmount(): void }}
 */
export function mount(root, ctx) {
  root.classList.add('game-03-laser-bounce');

  const size = CONTENT.gridSize;
  const obsSet = new Set(CONTENT.obstacles.map((o) => `${o.r},${o.c}`));
  const saved = (ctx.progress && typeof ctx.progress.get === 'function' ? ctx.progress.get() : null) || {};

  // Pre-placed rotatable mirrors
  let prePlaced = CONTENT.prePlacedMirrors.map((m) => {
    const savedRot = saved.prePlaced && typeof saved.prePlaced[m.id] === 'number' ? saved.prePlaced[m.id] : m.initialRot;
    return {
      ...m,
      rot: ((savedRot % 4) + 4) % 4,
      displayRot: ((savedRot % 4) + 4) % 4,
      fixed: true,
    };
  });

  // Inventory mirrors (can sit in tray: r=null, c=null, or placed on grid)
  let inventory = CONTENT.inventoryMirrors.map((m) => {
    const savedInv = saved.inventory && saved.inventory[m.id];
    const rot = savedInv && typeof savedInv.rot === 'number' ? ((savedInv.rot % 4) + 4) % 4 : m.initialRot;
    return {
      id: m.id,
      r: savedInv && typeof savedInv.r === 'number' ? savedInv.r : null,
      c: savedInv && typeof savedInv.c === 'number' ? savedInv.c : null,
      rot,
      displayRot: rot,
      fixed: false,
    };
  });

  let selectedInvId = null;
  let moves = typeof saved.moves === 'number' ? saved.moves : 0;
  let solved = Boolean(saved.solved);
  let verifying = false;
  let dragCtx = null;
  const activeTimers = new Set();

  function trackTimeout(fn, ms) {
    const id = setTimeout(() => {
      activeTimers.delete(id);
      fn();
    }, ms);
    activeTimers.add(id);
    return id;
  }

  // Render static scaffold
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
        <div class="bb-stat__val" data-stat="bounces">0</div>
        <div class="bb-stat__lbl">Bounces</div>
      </div>
      <div class="bb-stat">
        <div class="bb-stat__val" data-stat="placed">0 / ${inventory.length}</div>
        <div class="bb-stat__lbl">Mirrors Placed</div>
      </div>
      <div class="bb-stat">
        <div class="bb-stat__val" data-stat="moves">${moves}</div>
        <div class="bb-stat__lbl">Actions</div>
      </div>
    </div>

    <div class="lb-stage-shell${solved ? ' is-solved' : ''}" data-stage-shell>
      <div class="lb-board" data-board>
        <div class="lb-grid" data-grid role="grid" aria-label="7 by 7 Laser Bounce Grid"></div>
        <svg class="lb-beam-overlay" viewBox="0 0 700 700" data-beam-svg aria-hidden="true"></svg>
      </div>
    </div>

    <div class="lb-tray" data-tray>
      <div class="lb-tray-info">
        <span class="lb-tray-title">Mirror Inventory</span>
        <span class="lb-tray-sub">Drag onto grid or click to select &amp; place</span>
      </div>
      <div class="lb-tray-slots" data-tray-slots></div>
    </div>

    <div class="bb-feedback" data-feedback></div>

    <div class="lb-actions">
      <button type="button" class="bb-btn bb-btn--ghost" data-action="reset">
        Reset Optics
      </button>
    </div>
  `;

  const stageShell = root.querySelector('[data-stage-shell]');
  const boardEl = root.querySelector('[data-board]');
  const gridEl = root.querySelector('[data-grid]');
  const beamSvg = root.querySelector('[data-beam-svg]');
  const trayEl = root.querySelector('[data-tray]');
  const traySlotsEl = root.querySelector('[data-tray-slots]');
  const feedbackEl = root.querySelector('[data-feedback]');
  const statBouncesEl = root.querySelector('[data-stat="bounces"]');
  const statPlacedEl = root.querySelector('[data-stat="placed"]');
  const statMovesEl = root.querySelector('[data-stat="moves"]');
  const resetBtn = root.querySelector('[data-action="reset"]');

  // Build 49 cells once and track references
  const cellEls = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const cell = document.createElement('div');
      cell.className = 'lb-cell';
      cell.dataset.r = String(r);
      cell.dataset.c = String(c);
      gridEl.appendChild(cell);
      cellEls.push(cell);
    }
  }

  function getCellEl(r, c) {
    return cellEls[r * size + c];
  }

  function getAllGridMirrors() {
    return [...prePlaced, ...inventory.filter((m) => m.r !== null && m.c !== null)];
  }

  function isCellEmpty(r, c) {
    if (r === CONTENT.emitter.r && c === CONTENT.emitter.c) return false;
    if (r === CONTENT.receiver.r && c === CONTENT.receiver.c) return false;
    if (obsSet.has(`${r},${c}`)) return false;
    if (prePlaced.some((m) => m.r === r && m.c === c)) return false;
    if (inventory.some((m) => m.r === r && m.c === c)) return false;
    return true;
  }

  function setFeedback(type, message) {
    feedbackEl.className = 'bb-feedback';
    if (!message) {
      feedbackEl.textContent = '';
      return;
    }
    feedbackEl.classList.add(`is-${type}`);
    feedbackEl.textContent = message;
  }

  function triggerCellShake(r, c) {
    const cell = getCellEl(r, c);
    if (!cell) return;
    cell.classList.remove('is-shake');
    void cell.offsetWidth;
    cell.classList.add('is-shake');
    trackTimeout(() => cell.classList.remove('is-shake'), 380);
  }

  function saveProgress() {
    if (ctx.progress && typeof ctx.progress.set === 'function') {
      const prePlacedObj = {};
      prePlaced.forEach((m) => {
        prePlacedObj[m.id] = m.rot;
      });
      const invObj = {};
      inventory.forEach((m) => {
        invObj[m.id] = { r: m.r, c: m.c, rot: m.rot };
      });
      ctx.progress.set({ prePlaced: prePlacedObj, inventory: invObj, moves, solved });
    }
  }

  async function validateReceiverHit() {
    if (solved || verifying) return;
    verifying = true;

    const currentStateString = serializeMirrorConfig(getAllGridMirrors(), size);

    try {
      const ok = await ctx.checkAnswer('mirror_config', currentStateString);
      if (ok) {
        solved = true;
        selectedInvId = null;
        saveProgress();
        renderAll();
        setFeedback('success', 'Optical link locked! Laser signal acquired by Data Receiver.');
        trackTimeout(() => {
          ctx.complete();
        }, 900);
      } else {
        setFeedback('warning', 'Beam struck receiver, but optical array config was not accepted.');
      }
    } catch {
      setFeedback('warning', 'Link check failed (network). Rotate a mirror away and back to retry.');
    } finally {
      verifying = false;
    }
  }

  function renderAll() {
    const gridMirrors = getAllGridMirrors();
    const mirrorMap = new Map(gridMirrors.map((m) => [`${m.r},${m.c}`, m]));
    const ray = traceLaser(size, CONTENT.emitter, CONTENT.receiver, obsSet, mirrorMap);

    // Update grid cells
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const cell = getCellEl(r, c);
        const key = `${r},${c}`;
        cell.innerHTML = '';
        cell.classList.remove('is-empty', 'is-drop-ready', 'is-drop-hover');

        if (r === CONTENT.emitter.r && c === CONTENT.emitter.c) {
          cell.innerHTML = `
            <div class="lb-emitter" aria-label="Laser Emitter">
              <span>EMIT</span>
              <span class="lb-emitter-arrow">${DIR_ARROWS[CONTENT.emitter.dir]}</span>
            </div>
          `;
        } else if (r === CONTENT.receiver.r && c === CONTENT.receiver.c) {
          cell.innerHTML = `
            <div class="lb-receiver${ray.hitReceiver ? ' is-hit' : ''}" aria-label="Data Receiver">
              RX
            </div>
          `;
        } else if (obsSet.has(key)) {
          cell.innerHTML = `<div class="lb-obstacle" aria-label="Firewall obstacle"></div>`;
        } else if (mirrorMap.has(key)) {
          const m = mirrorMap.get(key);
          const isLit = ray.litMirrors.has(key);
          const mirrorEl = document.createElement('div');
          mirrorEl.className = `lb-mirror${m.fixed ? ' is-fixed' : ''}${isLit ? ' is-lit' : ''}`;
          mirrorEl.dataset.mirrorId = m.id;
          mirrorEl.dataset.gridMirror = 'true';
          mirrorEl.innerHTML = `
            ${renderMirrorGraphic(m.displayRot)}
            ${m.fixed ? '<span class="lb-mirror-pin" title="Fixed mount"></span>' : '<button type="button" class="lb-mirror-remove" data-remove-id="' + m.id + '" title="Return to inventory" aria-label="Return mirror to inventory">×</button>'}
          `;
          cell.appendChild(mirrorEl);
        } else {
          cell.classList.add('is-empty');
          if (selectedInvId && !solved) {
            cell.classList.add('is-drop-ready');
          }
        }
      }
    }

    // Render SVG beam polyline
    const ptsStr = ray.points.map((p) => `${p.x},${p.y}`).join(' ');
    const endPt = ray.points[ray.points.length - 1];
    const impactClass = ray.endStatus === 'receiver' ? 'lb-beam-impact' : 'lb-beam-impact is-blocked';
    beamSvg.innerHTML = `
      <polyline class="lb-beam-glow" points="${ptsStr}" />
      <polyline class="lb-beam-core" points="${ptsStr}" />
      ${
        endPt
          ? `<circle class="${impactClass}" cx="${endPt.x}" cy="${endPt.y}" r="${ray.endStatus === 'receiver' ? 8 : 5}" />`
          : ''
      }
    `;

    // Render inventory tray
    traySlotsEl.innerHTML = '';
    inventory.forEach((m) => {
      const slot = document.createElement('div');
      const isInTray = m.r === null || m.c === null;
      slot.className = `lb-slot${isInTray && selectedInvId === m.id ? ' is-selected' : ''}`;

      if (isInTray) {
        const token = document.createElement('div');
        token.className = 'lb-mirror';
        token.dataset.mirrorId = m.id;
        token.dataset.trayMirror = 'true';
        token.innerHTML = renderMirrorGraphic(m.displayRot);
        slot.appendChild(token);
      } else {
        slot.innerHTML = `<span class="lb-slot-empty">GRID</span>`;
      }
      traySlotsEl.appendChild(slot);
    });

    // Update telemetry stats
    const placedCount = inventory.filter((m) => m.r !== null).length;
    statBouncesEl.textContent = String(ray.litMirrors.size);
    statPlacedEl.textContent = `${placedCount} / ${inventory.length}`;
    statMovesEl.textContent = String(moves);

    if (solved) {
      stageShell.classList.add('is-solved');
      resetBtn.disabled = true;
    } else {
      stageShell.classList.remove('is-solved');
      resetBtn.disabled = false;
    }

    return ray;
  }

  function findMirrorById(id) {
    return prePlaced.find((m) => m.id === id) || inventory.find((m) => m.id === id);
  }

  function rotateMirror(mirror) {
    if (solved || verifying || !mirror) return;
    mirror.rot = (mirror.rot + 1) % 4;
    mirror.displayRot += 1;
    moves += 1;
    setFeedback('', '');
    saveProgress();
    const ray = renderAll();
    if (ray.hitReceiver) {
      validateReceiverHit();
    }
  }

  function placeInventoryMirror(mirrorId, r, c) {
    if (solved || verifying) return;
    const mirror = inventory.find((m) => m.id === mirrorId);
    if (!mirror) return;

    if (!isCellEmpty(r, c)) {
      triggerCellShake(r, c);
      setFeedback('warning', 'Target cell is occupied or blocked by a firewall.');
      return;
    }

    mirror.r = r;
    mirror.c = c;
    selectedInvId = null;
    moves += 1;
    setFeedback('', '');
    saveProgress();
    const ray = renderAll();
    if (ray.hitReceiver) {
      validateReceiverHit();
    }
  }

  function returnMirrorToTray(mirrorId) {
    if (solved || verifying) return;
    const mirror = inventory.find((m) => m.id === mirrorId);
    if (!mirror || mirror.r === null) return;
    mirror.r = null;
    mirror.c = null;
    selectedInvId = null;
    moves += 1;
    setFeedback('', '');
    saveProgress();
    renderAll();
  }

  function removeDragGhost(drag = dragCtx) {
    if (drag && drag.ghost && drag.ghost.parentNode) {
      drag.ghost.parentNode.removeChild(drag.ghost);
    }
    // Safety net: never leave a stray ghost floating over the page.
    root.querySelectorAll('.lb-drag-ghost').forEach((g) => g.remove());
    cellEls.forEach((c) => c.classList.remove('is-drop-hover'));
  }

  function getGridCellFromPoint(clientX, clientY) {
    const rect = gridEl.getBoundingClientRect();
    if (
      clientX < rect.left ||
      clientX > rect.right ||
      clientY < rect.top ||
      clientY > rect.bottom
    ) {
      return null;
    }
    const c = Math.min(size - 1, Math.max(0, Math.floor(((clientX - rect.left) / rect.width) * size)));
    const r = Math.min(size - 1, Math.max(0, Math.floor(((clientY - rect.top) / rect.height) * size)));
    return { r, c };
  }

  // Unified pointer handling for clicking, rotating, and dragging mirrors
  root.addEventListener(
    'pointerdown',
    (e) => {
      if (solved || verifying) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      // Handle quick-remove button on placed inventory mirrors
      const removeBtn = e.target.closest('[data-remove-id]');
      if (removeBtn) {
        e.stopPropagation();
        returnMirrorToTray(removeBtn.dataset.removeId);
        return;
      }

      const mirrorEl = e.target.closest('[data-mirror-id]');
      if (mirrorEl) {
        const id = mirrorEl.dataset.mirrorId;
        const mirror = findMirrorById(id);
        if (!mirror) return;

        e.preventDefault();
        // Keep receiving pointermove/up even if the pointer leaves the game area.
        try { root.setPointerCapture(e.pointerId); } catch { /* ignore */ }
        dragCtx = {
          mirror,
          fromTray: Boolean(mirrorEl.dataset.trayMirror),
          startX: e.clientX,
          startY: e.clientY,
          dragging: false,
          ghost: null,
        };
        return;
      }

      // Click empty cell while an inventory mirror is selected
      const cellEl = e.target.closest('.lb-cell');
      if (cellEl && selectedInvId) {
        const r = Number(cellEl.dataset.r);
        const c = Number(cellEl.dataset.c);
        placeInventoryMirror(selectedInvId, r, c);
      }
    },
    { signal: ctx.signal }
  );

  root.addEventListener(
    'pointermove',
    (e) => {
      if (!dragCtx) return;
      const dist = Math.hypot(e.clientX - dragCtx.startX, e.clientY - dragCtx.startY);

      if (!dragCtx.dragging && dist > 7) {
        // Fixed pre-placed mirrors cannot be dragged — only clicked to rotate
        if (dragCtx.mirror.fixed) {
          triggerCellShake(dragCtx.mirror.r, dragCtx.mirror.c);
          setFeedback('info', 'Fixed optical mount — click to rotate 90° clockwise.');
          dragCtx = null;
          return;
        }

        dragCtx.dragging = true;
        const ghost = document.createElement('div');
        ghost.className = 'lb-drag-ghost lb-mirror';
        ghost.innerHTML = renderMirrorGraphic(dragCtx.mirror.displayRot);
        root.appendChild(ghost);
        dragCtx.ghost = ghost;
      }

      if (dragCtx.dragging && dragCtx.ghost) {
        dragCtx.ghost.style.left = `${e.clientX}px`;
        dragCtx.ghost.style.top = `${e.clientY}px`;

        cellEls.forEach((cell) => cell.classList.remove('is-drop-hover'));
        const hit = getGridCellFromPoint(e.clientX, e.clientY);
        if (hit && isCellEmpty(hit.r, hit.c)) {
          getCellEl(hit.r, hit.c).classList.add('is-drop-hover');
        }
      }
    },
    { signal: ctx.signal }
  );

  const onPointerFinish = (e) => {
    if (!dragCtx) return;
    const active = dragCtx;
    dragCtx = null;

    if (!active.dragging) {
      // Treated as a clean click
      if (active.fromTray) {
        selectedInvId = selectedInvId === active.mirror.id ? null : active.mirror.id;
        setFeedback(
          selectedInvId ? 'info' : '',
          selectedInvId ? 'Click any empty cell on the grid to place this mirror.' : ''
        );
        renderAll();
      } else {
        rotateMirror(active.mirror);
      }
      return;
    }

    removeDragGhost(active);
    const hit = getGridCellFromPoint(e.clientX, e.clientY);
    if (hit) {
      if (hit.r === active.mirror.r && hit.c === active.mirror.c) return;
      placeInventoryMirror(active.mirror.id, hit.r, hit.c);
    } else if (!active.fromTray) {
      // Dropped outside grid -> return to inventory tray
      const trayRect = trayEl.getBoundingClientRect();
      if (
        e.clientY >= trayRect.top - 40 ||
        e.clientX < boardEl.getBoundingClientRect().left ||
        e.clientX > boardEl.getBoundingClientRect().right
      ) {
        returnMirrorToTray(active.mirror.id);
      }
    }
  };

  root.addEventListener('pointerup', onPointerFinish, { signal: ctx.signal });
  root.addEventListener('pointercancel', onPointerFinish, { signal: ctx.signal });

  resetBtn.addEventListener(
    'click',
    () => {
      if (solved || verifying) return;
      prePlaced = CONTENT.prePlacedMirrors.map((m) => ({
        ...m,
        rot: m.initialRot,
        displayRot: m.initialRot,
        fixed: true,
      }));
      inventory = CONTENT.inventoryMirrors.map((m) => ({
        id: m.id,
        r: null,
        c: null,
        rot: m.initialRot,
        displayRot: m.initialRot,
        fixed: false,
      }));
      selectedInvId = null;
      moves = 0;
      setFeedback('info', 'Optical mirrors reset to initial layout.');
      saveProgress();
      renderAll();
    },
    { signal: ctx.signal }
  );

  const initialRay = renderAll();
  if (!solved && initialRay.hitReceiver) {
    validateReceiverHit();
  }

  return {
    unmount() {
      removeDragGhost();
      dragCtx = null;
      activeTimers.forEach((id) => clearTimeout(id));
      activeTimers.clear();
    },
  };
}
