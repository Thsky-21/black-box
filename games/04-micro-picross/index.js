import { CONTENT } from './content.js';

export const meta = {
  id: '04-micro-picross',
  kind: 'mini',
  title: 'Micro Picross',
  answerKeys: ['picross_state'],
  estimatedMinutes: 10,
};

/**
 * Serialize the NxN cell state array into an N*N-char binary string ('1' = filled, '0' = empty/marked).
 */
function serializePicrossState(cells) {
  return cells.map((v) => (v === 1 ? '1' : '0')).join('');
}

/** Run lengths of filled cells (value 1) in a line, e.g. [1,1,0,1] -> [2, 1]. */
function lineRuns(line) {
  const out = [];
  let run = 0;
  for (const v of line) {
    if (v === 1) run += 1;
    else if (run) {
      out.push(run);
      run = 0;
    }
  }
  if (run) out.push(run);
  return out;
}

/** True when every row and column matches its public clue (computed from the clues only). */
function cluesSatisfied(cells, size) {
  const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  for (let r = 0; r < size; r++) {
    if (!same(lineRuns(cells.slice(r * size, r * size + size)), CONTENT.rowClues[r])) return false;
  }
  for (let c = 0; c < size; c++) {
    const col = Array.from({ length: size }, (_, r) => cells[r * size + c]);
    if (!same(lineRuns(col), CONTENT.colClues[c])) return false;
  }
  return true;
}

/**
 * Render the Micro Picross game into `root` and start it.
 * @param {HTMLElement} root
 * @param {object} ctx
 * @returns {{ unmount(): void }}
 */
export function mount(root, ctx) {
  root.classList.add('game-04-micro-picross');

  const size = CONTENT.gridSize;
  const totalCells = size * size;
  const saved = (ctx.progress && typeof ctx.progress.get === 'function' ? ctx.progress.get() : null) || {};

  // Cell state: 0 = empty, 1 = filled, 2 = helper X mark
  let cells = Array.isArray(saved.cells) && saved.cells.length === totalCells
    ? saved.cells.map((v) => (v === 1 || v === 2 ? v : 0))
    : Array(totalCells).fill(0);

  let moves = typeof saved.moves === 'number' ? saved.moves : 0;
  let solved = Boolean(saved.solved);
  let markMode = false;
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

  // Build the (N+1)x(N+1) grid: top-left corner + N col clues, then N rows of [row clue + N cells]
  let matrixHtml = `<div class="mp-corner">${size}×${size}</div>`;

  for (let c = 0; c < size; c++) {
    const nums = CONTENT.colClues[c].map((n) => `<span>${n}</span>`).join('');
    matrixHtml += `<div class="mp-col-clue" data-col-clue="${c}">${nums}</div>`;
  }

  for (let r = 0; r < size; r++) {
    const nums = CONTENT.rowClues[r].map((n) => `<span>${n}</span>`).join('');
    matrixHtml += `<div class="mp-row-clue" data-row-clue="${r}">${nums}</div>`;

    for (let c = 0; c < size; c++) {
      const idx = r * size + c;
      matrixHtml += `
        <button
          type="button"
          class="mp-cell"
          data-cell-idx="${idx}"
          data-r="${r}"
          data-c="${c}"
          aria-label="Row ${r + 1} Column ${c + 1}"
        ></button>
      `;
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
        <div class="bb-stat__val" data-stat="filled">0</div>
        <div class="bb-stat__lbl">Filled Bits</div>
      </div>
      <div class="bb-stat">
        <div class="bb-stat__val" data-stat="moves">${moves}</div>
        <div class="bb-stat__lbl">Toggles</div>
      </div>
      <div class="bb-stat">
        <div class="bb-stat__val" data-stat="mode">FILL</div>
        <div class="bb-stat__lbl">Brush Mode</div>
      </div>
    </div>

    <div class="mp-stage-shell${solved ? ' is-solved' : ''}" data-stage-shell>
      <div class="mp-matrix" role="grid" aria-label="${size} by ${size} Micro Picross Grid">
        ${matrixHtml}
      </div>
    </div>

    <div class="bb-feedback" data-feedback></div>

    <div class="mp-controls">
      <button type="button" class="bb-btn bb-btn--ghost mp-mode-btn" data-action="toggle-mode">
        Mode: Fill Pixel
      </button>
      <button type="button" class="bb-btn bb-btn--ghost" data-action="clear">
        Clear Grid
      </button>
    </div>
  `;

  const stageShell = root.querySelector('[data-stage-shell]');
  const feedbackEl = root.querySelector('[data-feedback]');
  const statFilledEl = root.querySelector('[data-stat="filled"]');
  const statMovesEl = root.querySelector('[data-stat="moves"]');
  const statModeEl = root.querySelector('[data-stat="mode"]');
  const modeBtn = root.querySelector('[data-action="toggle-mode"]');
  const clearBtn = root.querySelector('[data-action="clear"]');
  const cellEls = Array.from(root.querySelectorAll('[data-cell-idx]'));
  const rowClueEls = Array.from(root.querySelectorAll('[data-row-clue]'));
  const colClueEls = Array.from(root.querySelectorAll('[data-col-clue]'));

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
      ctx.progress.set({ cells, moves, solved });
    }
  }

  function renderGrid() {
    let filledCount = 0;

    cells.forEach((val, idx) => {
      const btn = cellEls[idx];
      btn.classList.toggle('is-filled', val === 1);
      btn.classList.toggle('is-marked', val === 2);
      btn.textContent = val === 2 ? '×' : '';
      btn.disabled = solved;
      btn.setAttribute('aria-pressed', val === 1 ? 'true' : 'false');
      if (val === 1) filledCount += 1;
    });

    statFilledEl.textContent = String(filledCount);
    statMovesEl.textContent = String(moves);
    statModeEl.textContent = markMode ? 'MARK ×' : 'FILL';
    modeBtn.textContent = markMode ? 'Mode: Mark ×' : 'Mode: Fill Pixel';
    modeBtn.classList.toggle('is-active', markMode);

    if (solved) {
      stageShell.classList.add('is-solved');
      modeBtn.disabled = true;
      clearBtn.disabled = true;
    } else {
      stageShell.classList.remove('is-solved');
      modeBtn.disabled = false;
      clearBtn.disabled = false;
    }
  }

  async function validateGrid() {
    if (solved || verifying) return;
    // Only ask the server when the grid already satisfies every clue, so ordinary
    // clicks never count as wrong answers (5 in a row would lock the key).
    if (!cluesSatisfied(cells, size)) return;
    verifying = true;

    const serializedState = serializePicrossState(cells);

    try {
      const ok = await ctx.checkAnswer('picross_state', serializedState);
      if (ok) {
        solved = true;
        saveProgress();
        renderGrid();
        setFeedback('success', 'Rogue sprite reconstructed! Process isolated.');
        trackTimeout(() => {
          ctx.complete();
        }, 900);
      } else {
        setFeedback('error', 'Sector not confirmed — wait a moment, then mark any empty cell with × to retry.');
      }
    } finally {
      verifying = false;
    }
  }

  function clearClueHighlights() {
    rowClueEls.forEach((el) => el.classList.remove('is-hover'));
    colClueEls.forEach((el) => el.classList.remove('is-hover'));
  }

  cellEls.forEach((btn) => {
    const idx = Number(btn.dataset.cellIdx);
    const r = Number(btn.dataset.r);
    const c = Number(btn.dataset.c);

    btn.addEventListener(
      'click',
      () => {
        if (solved || verifying) return;

        if (markMode) {
          cells[idx] = cells[idx] === 2 ? 0 : 2;
        } else {
          cells[idx] = cells[idx] === 1 ? 0 : 1;
        }

        moves += 1;
        setFeedback('', '');
        saveProgress();
        renderGrid();
        validateGrid();
      },
      { signal: ctx.signal }
    );

    btn.addEventListener(
      'contextmenu',
      (e) => {
        e.preventDefault();
        if (solved || verifying) return;
        cells[idx] = cells[idx] === 2 ? 0 : 2;
        moves += 1;
        setFeedback('', '');
        saveProgress();
        renderGrid();
        validateGrid();
      },
      { signal: ctx.signal }
    );

    btn.addEventListener(
      'pointerenter',
      () => {
        clearClueHighlights();
        if (rowClueEls[r]) rowClueEls[r].classList.add('is-hover');
        if (colClueEls[c]) colClueEls[c].classList.add('is-hover');
      },
      { signal: ctx.signal }
    );

    btn.addEventListener('pointerleave', clearClueHighlights, { signal: ctx.signal });
  });

  modeBtn.addEventListener(
    'click',
    () => {
      if (solved) return;
      markMode = !markMode;
      renderGrid();
    },
    { signal: ctx.signal }
  );

  clearBtn.addEventListener(
    'click',
    () => {
      if (solved || verifying) return;
      cells = Array(totalCells).fill(0);
      moves = 0;
      setFeedback('info', 'Bitmap grid cleared.');
      saveProgress();
      renderGrid();
    },
    { signal: ctx.signal }
  );

  renderGrid();
  if (!solved) {
    validateGrid();
  }

  return {
    unmount() {
      activeTimers.forEach((id) => clearTimeout(id));
      activeTimers.clear();
    },
  };
}
