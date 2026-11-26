import { CONTENT } from './content.js';

export const meta = {
  id: '08-towers-of-hanoi',
  kind: 'mini',
  title: 'Data Migration',
  answerKeys: ['hanoi_state'],
  estimatedMinutes: 10,
};

const TOTAL_DISKS = CONTENT.initialPegs.reduce((n, p) => n + p.length, 0);

// "BLK-1 · 128MB" -> the size part is hidden on narrow screens (game.css)
function diskLabelHtml(label) {
  const [name, size] = String(label).split(' · ');
  return size ? `${name}<span class="th-disk-size"> · ${size}</span>` : name;
}

function serializePegs(pegs) {
  return pegs.map((peg) => `[${peg.join(',')}]`).join(',');
}

/**
 * Render the Towers of Hanoi (Data Migration) puzzle into `root` and start it.
 * @param {HTMLElement} root
 * @param {object} ctx
 * @returns {{ unmount(): void }}
 */
export function mount(root, ctx) {
  root.classList.add('game-08-towers-of-hanoi');

  const saved = (ctx.progress && typeof ctx.progress.get === 'function' ? ctx.progress.get() : null) || {};

  const savedOk =
    Array.isArray(saved.pegs) &&
    saved.pegs.length === 3 &&
    saved.pegs.every(Array.isArray) &&
    saved.pegs.reduce((n, p) => n + p.length, 0) === TOTAL_DISKS;
  let pegs = savedOk
    ? saved.pegs.map((p) => p.map(Number))
    : CONTENT.initialPegs.map((p) => [...p]);

  let moves = savedOk && typeof saved.moves === 'number' ? saved.moves : 0;
  let solved = savedOk && Boolean(saved.solved);
  let selectedPeg = null;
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
        <div class="bb-stat__val" data-stat="moves">${moves}</div>
        <div class="bb-stat__lbl">Moves (Best: ${CONTENT.optimalMoves})</div>
      </div>
      <div class="bb-stat">
        <div class="bb-stat__val" data-stat="migrated">0 / ${TOTAL_DISKS}</div>
        <div class="bb-stat__lbl">Rack C Stack</div>
      </div>
      <div class="bb-stat">
        <div class="bb-stat__val" data-stat="held">NONE</div>
        <div class="bb-stat__lbl">Selected Block</div>
      </div>
    </div>

    <div class="th-stage-shell${solved ? ' is-solved' : ''}" data-stage-shell>
      <div class="th-racks">
        ${CONTENT.rackNames
          .map(
            (name, idx) => `
          <button
            type="button"
            class="th-rack${idx === 2 ? ' is-dest' : ''}"
            data-rack-idx="${idx}"
            aria-label="${name}"
          >
            <div class="th-spine" aria-hidden="true"></div>
            <div class="th-stack" data-stack="${idx}"></div>
            <div class="th-base" aria-hidden="true"></div>
            <span class="th-rack-label">${name}</span>
          </button>
        `
          )
          .join('')}
      </div>
    </div>

    <div class="bb-feedback" data-feedback></div>

    <div class="th-actions">
      <button type="button" class="bb-btn bb-btn--ghost" data-action="reset">
        Reset Migration
      </button>
    </div>
  `;

  const stageShell = root.querySelector('[data-stage-shell]');
  const rackBtns = Array.from(root.querySelectorAll('[data-rack-idx]'));
  const stackEls = Array.from(root.querySelectorAll('[data-stack]'));
  const statMovesEl = root.querySelector('[data-stat="moves"]');
  const statMigratedEl = root.querySelector('[data-stat="migrated"]');
  const statHeldEl = root.querySelector('[data-stat="held"]');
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

  function triggerRackShake(rackIdx) {
    const rack = rackBtns[rackIdx];
    if (!rack) return;
    rack.classList.remove('is-shake');
    void rack.offsetWidth;
    rack.classList.add('is-shake');
    trackTimeout(() => rack.classList.remove('is-shake'), 380);
  }

  function saveProgress() {
    if (ctx.progress && typeof ctx.progress.set === 'function') {
      ctx.progress.set({ pegs, moves, solved });
    }
  }

  function renderUI() {
    pegs.forEach((peg, rIdx) => {
      const rackBtn = rackBtns[rIdx];
      const stackEl = stackEls[rIdx];
      const isSelected = selectedPeg === rIdx;

      rackBtn.classList.toggle('is-selected', isSelected);
      rackBtn.disabled = solved;

      stackEl.innerHTML = peg
        .map((diskId, posIdx) => {
          const info = CONTENT.diskMeta[diskId];
          const isTop = posIdx === 0;
          const isLifted = isSelected && isTop;
          return `
            <div
              class="th-disk${isTop ? ' is-top' : ''}${isLifted ? ' is-lifted' : ''}"
              style="width: ${info.widthPct}%"
            >${diskLabelHtml(info.label)}</div>
          `;
        })
        .join('');
    });

    statMovesEl.textContent = String(moves);
    statMigratedEl.textContent = `${pegs[2].length} / ${TOTAL_DISKS}`;

    if (selectedPeg !== null && pegs[selectedPeg].length > 0) {
      statHeldEl.textContent = `BLK-${pegs[selectedPeg][0]}`;
    } else {
      statHeldEl.textContent = 'NONE';
    }

    stageShell.classList.toggle('is-solved', solved);
    resetBtn.disabled = solved;
  }

  async function validateMigration() {
    if (solved || verifying) return;
    verifying = true;

    const serializedState = serializePegs(pegs);

    try {
      const ok = await ctx.checkAnswer('hanoi_state', serializedState);
      if (ok) {
        solved = true;
        selectedPeg = null;
        saveProgress();
        renderUI();
        setFeedback('success', `Migration complete in ${moves} moves! Rack C verified.`);

        trackTimeout(() => {
          ctx.complete();
        }, 400);
      }
    } finally {
      verifying = false;
    }
  }

  function onRackClick(idx) {
    if (solved || verifying) return;

    // First click: pick up top block from a non-empty rack
    if (selectedPeg === null) {
      if (pegs[idx].length === 0) {
        triggerRackShake(idx);
        setFeedback('info', `${CONTENT.rackNames[idx]} is empty. Select a rack containing data blocks.`);
        return;
      }
      selectedPeg = idx;
      setFeedback('', '');
      renderUI();
      return;
    }

    // Clicking the same rack cancels selection
    if (selectedPeg === idx) {
      selectedPeg = null;
      setFeedback('', '');
      renderUI();
      return;
    }

    // Attempting to move top block from selectedPeg -> idx
    const movingDisk = pegs[selectedPeg][0];
    const destTop = pegs[idx][0];

    if (destTop !== undefined && movingDisk > destTop) {
      triggerRackShake(idx);
      setFeedback(
        'error',
        `Invalid move! BLK-${movingDisk} cannot be placed on top of smaller BLK-${destTop}.`
      );
      return;
    }

    // Valid transfer
    pegs[selectedPeg].shift();
    pegs[idx].unshift(movingDisk);
    selectedPeg = null;
    moves += 1;

    setFeedback('', '');
    saveProgress();
    renderUI();

    if (pegs[2].length === TOTAL_DISKS) {
      validateMigration();
    }
  }

  rackBtns.forEach((btn, idx) => {
    btn.addEventListener('click', () => onRackClick(idx), { signal: ctx.signal });
  });

  resetBtn.addEventListener(
    'click',
    () => {
      if (solved || verifying) return;
      pegs = CONTENT.initialPegs.map((p) => [...p]);
      selectedPeg = null;
      moves = 0;
      setFeedback('info', 'Server racks reset to initial state.');
      saveProgress();
      renderUI();
    },
    { signal: ctx.signal }
  );

  renderUI();
  if (!solved && pegs[2].length === TOTAL_DISKS) {
    validateMigration();
  }

  return {
    unmount() {
      activeTimers.forEach((id) => clearTimeout(id));
      activeTimers.clear();
    },
  };
}
