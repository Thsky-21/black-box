import { CONTENT } from './content.js';

export const meta = {
  id: '02-data-escape',
  kind: 'mini',
  title: 'Data Escape',
  answerKeys: ['escape_state'],
  estimatedMinutes: 8,
};

/**
 * Serialize all block coordinates into a deterministic validation string.
 */
function serializeState(blocks) {
  return blocks.map((b) => `${b.id}:${b.x},${b.y}`).join('|');
}

/**
 * Compute the valid [min, max] coordinate range along a block's slide axis.
 */
function getSlideBounds(blocks, blockIndex, gridSize) {
  const target = blocks[blockIndex];
  const grid = Array.from({ length: gridSize }, () => Array(gridSize).fill(-1));

  for (let i = 0; i < blocks.length; i++) {
    if (i === blockIndex) continue;
    const b = blocks[i];
    for (let k = 0; k < b.length; k++) {
      const cx = b.orientation === 'H' ? b.x + k : b.x;
      const cy = b.orientation === 'V' ? b.y + k : b.y;
      if (cx >= 0 && cx < gridSize && cy >= 0 && cy < gridSize) {
        grid[cy][cx] = i;
      }
    }
  }

  const pos = target.orientation === 'H' ? target.x : target.y;
  const maxLimit = target.isTarget ? 5 : gridSize - target.length;

  let minCoord = pos;
  for (let np = pos - 1; np >= 0; np--) {
    const cx = target.orientation === 'H' ? np : target.x;
    const cy = target.orientation === 'V' ? np : target.y;
    if (grid[cy][cx] !== -1) break;
    minCoord = np;
  }

  let maxCoord = pos;
  for (let np = pos + 1; np <= maxLimit; np++) {
    const end = np + target.length - 1;
    const cx = target.orientation === 'H' ? end : target.x;
    const cy = target.orientation === 'V' ? end : target.y;
    if (cx < gridSize && cy < gridSize && grid[cy][cx] !== -1) break;
    maxCoord = np;
  }

  return { minCoord, maxCoord };
}

/**
 * Render the Data Escape puzzle into `root` and start it.
 * @param {HTMLElement} root
 * @param {object} ctx
 * @returns {{ unmount(): void }}
 */
export function mount(root, ctx) {
  root.classList.add('game-02-data-escape');

  const size = CONTENT.gridSize;
  const saved = (ctx.progress && typeof ctx.progress.get === 'function' ? ctx.progress.get() : null) || {};

  // Clone initial blocks and restore saved positions if available
  let blocks = CONTENT.blocks.map((b) => {
    const savedPos = saved.coords && saved.coords[b.id];
    return {
      ...b,
      x: savedPos && typeof savedPos.x === 'number' ? savedPos.x : b.x,
      y: savedPos && typeof savedPos.y === 'number' ? savedPos.y : b.y,
    };
  });

  let moves = typeof saved.moves === 'number' ? saved.moves : 0;
  let solved = Boolean(saved.solved);
  let verifying = false;
  let dragState = null;
  const activeTimers = new Set();

  function trackTimeout(fn, ms) {
    const id = setTimeout(() => {
      activeTimers.delete(id);
      fn();
    }, ms);
    activeTimers.add(id);
    return id;
  }

  const cellsHtml = Array.from({ length: size * size }, (_, idx) => {
    const row = Math.floor(idx / size);
    const laneClass = row === CONTENT.exitRow ? ' is-exit-lane' : '';
    return `<div class="de-cell${laneClass}"></div>`;
  }).join('');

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
        <div class="bb-stat__val" data-stat="moves">${moves}</div>
        <div class="bb-stat__lbl">Moves</div>
      </div>
      <div class="bb-stat">
        <div class="bb-stat__val" data-stat="pos">X: ${blocks[0].x}</div>
        <div class="bb-stat__lbl">Packet Coord</div>
      </div>
      <div class="bb-stat">
        <div class="bb-stat__val" data-stat="status">${solved ? 'CLEAR' : 'TRAPPED'}</div>
        <div class="bb-stat__lbl">Buffer State</div>
      </div>
    </div>

    <div class="de-stage-wrap${solved ? ' is-solved' : ''}" data-stage-wrap>
      <div class="de-board" data-board role="application" aria-label="6 by 6 Data Escape Grid">
        <div class="de-cells">${cellsHtml}</div>
        <div class="de-exit-hatch" aria-hidden="true">EXIT</div>
        <div class="de-rail" data-rail></div>
        ${blocks
          .map((b, idx) => {
            const wPct = ((b.orientation === 'H' ? b.length : 1) / size) * 100;
            const hPct = ((b.orientation === 'V' ? b.length : 1) / size) * 100;
            const lPct = (b.x / size) * 100;
            const tPct = (b.y / size) * 100;
            const arrow = b.orientation === 'H' ? '◄ ►' : '▲ ▼';
            return `
              <div
                class="de-block${b.isTarget ? ' is-target' : ''}${solved && b.isTarget ? ' is-extracted' : ''}"
                data-block-idx="${idx}"
                tabindex="0"
                role="slider"
                aria-label="${b.label} ${b.orientation === 'H' ? 'horizontal' : 'vertical'} block length ${b.length}"
                style="left:${lPct}%;top:${tPct}%;width:${wPct}%;height:${hPct}%;"
              >
                <div class="de-block-inner">
                  <span class="de-block-label">${b.label}</span>
                  <span class="de-block-axis">${arrow}</span>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    </div>

    <div class="bb-feedback" data-feedback></div>

    <div class="de-actions">
      <button type="button" class="bb-btn bb-btn--ghost" data-action="reset">
        Reset Buffer
      </button>
    </div>
  `;

  const stageWrap = root.querySelector('[data-stage-wrap]');
  const boardEl = root.querySelector('[data-board]');
  const railEl = root.querySelector('[data-rail]');
  const feedbackEl = root.querySelector('[data-feedback]');
  const statMovesEl = root.querySelector('[data-stat="moves"]');
  const statPosEl = root.querySelector('[data-stat="pos"]');
  const statStatusEl = root.querySelector('[data-stat="status"]');
  const resetBtn = root.querySelector('[data-action="reset"]');
  const blockEls = Array.from(root.querySelectorAll('[data-block-idx]'));

  function setFeedback(type, message) {
    feedbackEl.className = 'bb-feedback';
    if (!message) {
      feedbackEl.textContent = '';
      return;
    }
    feedbackEl.classList.add(`is-${type}`);
    feedbackEl.textContent = message;
  }

  function triggerShake(el) {
    el.classList.remove('is-shake');
    void el.offsetWidth;
    el.classList.add('is-shake');
    trackTimeout(() => el.classList.remove('is-shake'), 360);
  }

  function saveProgress() {
    if (ctx.progress && typeof ctx.progress.set === 'function') {
      const coords = {};
      blocks.forEach((b) => {
        coords[b.id] = { x: b.x, y: b.y };
      });
      ctx.progress.set({ coords, moves, solved });
    }
  }

  function renderBlocks() {
    blocks.forEach((b, idx) => {
      const el = blockEls[idx];
      el.style.left = `${(b.x / size) * 100}%`;
      el.style.top = `${(b.y / size) * 100}%`;
      if (b.isTarget) {
        el.classList.toggle('is-extracted', solved);
      }
    });

    const target = blocks[0];
    statMovesEl.textContent = String(moves);
    statPosEl.textContent = `X: ${target.x}`;
    statStatusEl.textContent = solved ? 'ESCAPED' : target.x >= 4 ? 'HATCH OPEN' : 'TRAPPED';

    if (solved) {
      stageWrap.classList.add('is-solved');
      resetBtn.disabled = true;
    }
  }

  function showSlideRail(block, minCoord, maxCoord) {
    if (block.orientation === 'H') {
      railEl.style.left = `${(minCoord / size) * 100}%`;
      railEl.style.top = `${(block.y / size) * 100}%`;
      railEl.style.width = `${((maxCoord - minCoord + block.length) / size) * 100}%`;
      railEl.style.height = `${(1 / size) * 100}%`;
    } else {
      railEl.style.left = `${(block.x / size) * 100}%`;
      railEl.style.top = `${(minCoord / size) * 100}%`;
      railEl.style.width = `${(1 / size) * 100}%`;
      railEl.style.height = `${((maxCoord - minCoord + block.length) / size) * 100}%`;
    }
    railEl.classList.toggle('is-target-rail', block.isTarget);
    railEl.classList.add('is-active');
  }

  function hideSlideRail() {
    railEl.classList.remove('is-active');
  }

  async function validateEscape() {
    if (solved || verifying) return;
    verifying = true;

    const serializedState = serializeState(blocks);

    try {
      const ok = await ctx.checkAnswer('escape_state', serializedState);
      if (ok) {
        solved = true;
        saveProgress();
        renderBlocks();
        setFeedback('success', 'Corrupted Packet extracted! Row 3 firewall bypassed.');
        trackTimeout(() => {
          ctx.complete();
        }, 900);
      } else {
        triggerShake(stageWrap);
        setFeedback('error', 'Extraction not confirmed — wait a moment, then slide any segment to retry.');
      }
    } finally {
      verifying = false;
    }
  }

  function commitMove(blockIndex, newPos, collided) {
    const block = blocks[blockIndex];
    const prevPos = block.orientation === 'H' ? block.x : block.y;

    if (newPos !== prevPos) {
      if (block.orientation === 'H') {
        block.x = newPos;
      } else {
        block.y = newPos;
      }
      moves += 1;
      setFeedback('', '');
      saveProgress();
      renderBlocks();

      // Only ask the server once the packet sits in the exit (never on ordinary
      // moves), so normal play can't trip the wrong-answer lock. Re-checks after any
      // move while the packet is in the exit, in case an earlier check failed.
      if (blocks[0].x === 5) {
        validateEscape();
      }
    } else {
      renderBlocks();
      if (collided) {
        triggerShake(blockEls[blockIndex]);
        setFeedback('warning', `${block.label} blocked — clear obstacles along its path first.`);
      }
    }
  }

  // Pointer Events for smooth 1:1 sliding
  blockEls.forEach((el, idx) => {
    el.addEventListener(
      'pointerdown',
      (e) => {
        if (solved || verifying || e.button !== 0 && e.pointerType === 'mouse') return;
        e.preventDefault();

        const block = blocks[idx];
        const { minCoord, maxCoord } = getSlideBounds(blocks, idx, size);
        const startPos = block.orientation === 'H' ? block.x : block.y;
        const cellSize = boardEl.clientWidth / size || 60;

        dragState = {
          idx,
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          startPos,
          currentCoord: startPos,
          minCoord,
          maxCoord,
          cellSize,
          hitObstacle: false,
        };

        el.classList.add('is-dragging');
        showSlideRail(block, minCoord, maxCoord);

        try {
          el.setPointerCapture(e.pointerId);
        } catch {
          // Ignore if synthetic event without active pointer
        }
      },
      { signal: ctx.signal }
    );

    el.addEventListener(
      'pointermove',
      (e) => {
        if (!dragState || dragState.idx !== idx || dragState.pointerId !== e.pointerId) return;

        const block = blocks[idx];
        const deltaPx =
          block.orientation === 'H'
            ? e.clientX - dragState.startX
            : e.clientY - dragState.startY;
        const rawCoord = dragState.startPos + deltaPx / dragState.cellSize;

        if (rawCoord < dragState.minCoord - 0.16 || rawCoord > dragState.maxCoord + 0.16) {
          dragState.hitObstacle = true;
        }

        const clamped = Math.max(dragState.minCoord, Math.min(dragState.maxCoord, rawCoord));
        dragState.currentCoord = clamped;

        if (block.orientation === 'H') {
          el.style.left = `${(clamped / size) * 100}%`;
        } else {
          el.style.top = `${(clamped / size) * 100}%`;
        }
      },
      { signal: ctx.signal }
    );

    const finishDrag = (e) => {
      if (!dragState || dragState.idx !== idx || dragState.pointerId !== e.pointerId) return;
      const { currentCoord, minCoord, maxCoord, hitObstacle } = dragState;
      dragState = null;

      el.classList.remove('is-dragging');
      hideSlideRail();

      try {
        if (el.hasPointerCapture && el.hasPointerCapture(e.pointerId)) {
          el.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }

      const snapped = Math.max(minCoord, Math.min(maxCoord, Math.round(currentCoord)));
      commitMove(idx, snapped, hitObstacle);
    };

    el.addEventListener('pointerup', finishDrag, { signal: ctx.signal });
    el.addEventListener('pointercancel', finishDrag, { signal: ctx.signal });

    // Keyboard accessibility (Arrow keys to slide 1 unit)
    el.addEventListener(
      'keydown',
      (e) => {
        if (solved || verifying) return;
        const block = blocks[idx];
        let step = 0;

        if (block.orientation === 'H') {
          if (e.key === 'ArrowLeft') step = -1;
          else if (e.key === 'ArrowRight') step = 1;
        } else {
          if (e.key === 'ArrowUp') step = -1;
          else if (e.key === 'ArrowDown') step = 1;
        }

        if (step === 0) return;
        e.preventDefault();

        const { minCoord, maxCoord } = getSlideBounds(blocks, idx, size);
        const curPos = block.orientation === 'H' ? block.x : block.y;
        const nextPos = curPos + step;

        if (nextPos < minCoord || nextPos > maxCoord) {
          commitMove(idx, curPos, true);
        } else {
          commitMove(idx, nextPos, false);
        }
      },
      { signal: ctx.signal }
    );
  });

  resetBtn.addEventListener(
    'click',
    () => {
      if (solved || verifying) return;
      blocks = CONTENT.blocks.map((b) => ({ ...b }));
      moves = 0;
      setFeedback('info', 'Memory buffer reset to initial state.');
      saveProgress();
      renderBlocks();
    },
    { signal: ctx.signal }
  );

  renderBlocks();
  if (!solved && blocks[0].x === 5) {
    validateEscape();
  }

  return {
    unmount() {
      dragState = null;
      activeTimers.forEach((id) => clearTimeout(id));
      activeTimers.clear();
    },
  };
}
