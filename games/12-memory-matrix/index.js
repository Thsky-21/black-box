import { CONTENT } from './content.js';

export const meta = {
  id: '12-memory-matrix',
  kind: 'mini',
  title: 'Memory Matrix',
  answerKeys: ['matrix_status'],
  estimatedMinutes: 6,
};

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function createInitialDeck() {
  const doubled = [...CONTENT.pairs, ...CONTENT.pairs].map((p) => ({
    pairId: p.id,
    glyph: p.glyph,
    tag: p.tag,
    matched: false,
  }));
  return shuffleArray(doubled);
}

/**
 * Render the Memory Matrix puzzle into `root` and start it.
 * @param {HTMLElement} root
 * @param {object} ctx
 * @returns {{ unmount(): void }}
 */
export function mount(root, ctx) {
  root.classList.add('game-12-memory-matrix');

  const totalPairs = CONTENT.pairs.length;
  const saved = (ctx.progress && typeof ctx.progress.get === 'function' ? ctx.progress.get() : null) || {};

  let deck =
    Array.isArray(saved.deck) && saved.deck.length === totalPairs * 2
      ? saved.deck.map((c) => ({ ...c, matched: Boolean(c.matched) }))
      : createInitialDeck();

  let flippedIndices = [];
  let mismatchIndices = [];
  let streak = typeof saved.streak === 'number' ? saved.streak : 0;
  let moves = typeof saved.moves === 'number' ? saved.moves : 0;
  let scrambles = typeof saved.scrambles === 'number' ? saved.scrambles : 0;
  let solved = Boolean(saved.solved);
  let inputLocked = false;
  let verifying = false;

  const timeoutIds = [];

  function scheduleTimeout(fn, ms) {
    const id = setTimeout(() => {
      const idx = timeoutIds.indexOf(id);
      if (idx !== -1) timeoutIds.splice(idx, 1);
      fn();
    }, ms);
    timeoutIds.push(id);
    return id;
  }

  function clearAllTimeouts() {
    while (timeoutIds.length > 0) {
      clearTimeout(timeoutIds.pop());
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
        <div class="bb-stat__val" data-stat="pairs">0 / ${totalPairs}</div>
        <div class="bb-stat__lbl">Pairs Locked</div>
      </div>
      <div class="bb-stat">
        <div class="bb-stat__val" data-stat="moves">${moves}</div>
        <div class="bb-stat__lbl">Turns</div>
      </div>
      <div class="bb-stat">
        <div class="bb-stat__val" data-stat="scrambles">${scrambles}</div>
        <div class="bb-stat__lbl">Scrambles</div>
      </div>
    </div>

    <div class="mm-stage-shell${solved ? ' is-solved' : ''}" data-stage-shell>
      <div class="mm-grid" data-grid role="grid" aria-label="4 by 4 Memory Matrix">
        ${deck
          .map(
            (_, idx) => `
          <button
            type="button"
            class="mm-card"
            data-card-idx="${idx}"
            aria-label="Sector ${idx + 1}"
          >
            <div class="mm-card-inner">
              <div class="mm-face mm-face--back">
                <span class="mm-back-glyph">◈</span>
                <span class="mm-back-idx">SEC-${String(idx + 1).padStart(2, '0')}</span>
              </div>
              <div class="mm-face mm-face--front">
                <span class="mm-symbol" data-symbol="${idx}"></span>
                <span class="mm-tag" data-tag="${idx}"></span>
              </div>
            </div>
          </button>
        `
          )
          .join('')}
      </div>
    </div>

    <div class="mm-streak-bar">
      <span class="mm-streak-lbl">Mismatch Streak:</span>
      <div class="bb-pips">
        ${Array.from({ length: CONTENT.scrambleThreshold }, (_, i) => `
          <div class="bb-pip mm-pip-warn" data-streak-pip="${i}">!</div>
        `).join('')}
      </div>
    </div>

    <div class="bb-feedback" data-feedback></div>

    <div class="mm-actions">
      <button type="button" class="bb-btn bb-btn--ghost" data-action="reset">
        Reset Matrix
      </button>
    </div>
  `;

  const stageShell = root.querySelector('[data-stage-shell]');
  const cardBtns = Array.from(root.querySelectorAll('[data-card-idx]'));
  const symbolEls = Array.from(root.querySelectorAll('[data-symbol]'));
  const tagEls = Array.from(root.querySelectorAll('[data-tag]'));
  const streakPipEls = Array.from(root.querySelectorAll('[data-streak-pip]'));
  const statPairsEl = root.querySelector('[data-stat="pairs"]');
  const statMovesEl = root.querySelector('[data-stat="moves"]');
  const statScramblesEl = root.querySelector('[data-stat="scrambles"]');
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
      ctx.progress.set({ deck, streak, moves, scrambles, solved });
    }
  }

  function scrambleUnmatchedCards() {
    const unmatchedIndices = [];
    const unmatchedPayloads = [];

    deck.forEach((card, idx) => {
      if (!card.matched) {
        unmatchedIndices.push(idx);
        unmatchedPayloads.push({ ...card });
      }
    });

    const shuffled = shuffleArray(unmatchedPayloads);
    unmatchedIndices.forEach((boardIdx, k) => {
      deck[boardIdx] = shuffled[k];
    });

    scrambles += 1;
    stageShell.classList.remove('is-scrambling');
    void stageShell.offsetWidth;
    stageShell.classList.add('is-scrambling');
    scheduleTimeout(() => stageShell.classList.remove('is-scrambling'), 420);
  }

  function renderUI() {
    const matchedCount = deck.filter((c) => c.matched).length / 2;

    statPairsEl.textContent = `${matchedCount} / ${totalPairs}`;
    statMovesEl.textContent = String(moves);
    statScramblesEl.textContent = String(scrambles);

    streakPipEls.forEach((pip, i) => {
      pip.classList.toggle('is-danger', i < streak);
    });

    deck.forEach((card, idx) => {
      const btn = cardBtns[idx];
      const isFlipped = flippedIndices.includes(idx);
      const isMismatch = mismatchIndices.includes(idx);

      symbolEls[idx].textContent = card.glyph;
      tagEls[idx].textContent = card.tag;

      btn.classList.toggle('is-flipped', isFlipped);
      btn.classList.toggle('is-matched', card.matched);
      btn.classList.toggle('is-mismatch', isMismatch);
      btn.disabled = solved || card.matched || isFlipped || inputLocked;
    });

    stageShell.classList.toggle('is-solved', solved);
    resetBtn.disabled = solved;
  }

  async function validateVictory() {
    if (solved || verifying) return;
    verifying = true;

    try {
      const statusToken = ['matrix', deck.every((c) => c.matched) ? 'decrypted' : 'locked'].join('_');
      const ok = await ctx.checkAnswer('matrix_status', statusToken);
      if (ok) {
        solved = true;
        saveProgress();
        renderUI();
        setFeedback('success', 'All 8 symbol pairs decrypted! Memory Matrix synchronized.');
        scheduleTimeout(() => {
          ctx.complete();
        }, 500);
      }
    } finally {
      verifying = false;
    }
  }

  function onCardClick(idx) {
    if (solved || inputLocked || verifying) return;
    if (deck[idx].matched || flippedIndices.includes(idx)) return;

    flippedIndices = [...flippedIndices, idx];
    renderUI();

    if (flippedIndices.length < 2) return;

    const [aIdx, bIdx] = flippedIndices;
    const cardA = deck[aIdx];
    const cardB = deck[bIdx];
    moves += 1;

    if (cardA.pairId === cardB.pairId) {
      // Match!
      cardA.matched = true;
      cardB.matched = true;
      flippedIndices = [];
      streak = 0;
      setFeedback('success', `Sector pair [${cardA.tag}] locked!`);
      saveProgress();
      renderUI();

      const allMatched = deck.every((c) => c.matched);
      if (allMatched) {
        validateVictory();
      }
      return;
    }

    // Mismatch!
    inputLocked = true;
    mismatchIndices = [aIdx, bIdx];
    streak += 1;
    setFeedback(
      streak >= CONTENT.scrambleThreshold ? 'error' : 'warning',
      streak >= CONTENT.scrambleThreshold
        ? '3 consecutive mismatches! Scrambling remaining facedown sectors...'
        : `Mismatch (${streak}/${CONTENT.scrambleThreshold} before scramble)!`
    );
    renderUI();

    scheduleTimeout(() => {
      flippedIndices = [];
      mismatchIndices = [];
      inputLocked = false;

      if (streak >= CONTENT.scrambleThreshold) {
        streak = 0;
        scrambleUnmatchedCards();
        setFeedback('warning', 'Remaining facedown sectors scrambled! Re-map carefully.');
      }

      saveProgress();
      renderUI();
    }, CONTENT.mismatchDelayMs);
  }

  cardBtns.forEach((btn, idx) => {
    btn.addEventListener('click', () => onCardClick(idx), { signal: ctx.signal });
  });

  resetBtn.addEventListener(
    'click',
    () => {
      if (solved || verifying) return;
      clearAllTimeouts();
      deck = createInitialDeck();
      flippedIndices = [];
      mismatchIndices = [];
      streak = 0;
      moves = 0;
      scrambles = 0;
      inputLocked = false;
      setFeedback('info', 'Memory Matrix reshuffled.');
      saveProgress();
      renderUI();
    },
    { signal: ctx.signal }
  );

  renderUI();
  if (!solved && deck.every((c) => c.matched)) {
    validateVictory();
  }

  return {
    unmount: () => {
      clearAllTimeouts();
    },
  };
}
