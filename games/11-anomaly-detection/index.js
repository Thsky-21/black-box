import { CONTENT } from './content.js';

export const meta = {
  id: '11-anomaly-detection',
  kind: 'mini',
  title: 'Anomaly Detection',
  answerKeys: ['anomaly_status'],
  estimatedMinutes: 4,
};

function renderNodeIcon() {
  return `
    <svg class="ad-node-svg" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="6" y="6" width="12" height="12" rx="2" />
      <line x1="12" y1="2" x2="12" y2="6" />
      <line x1="12" y1="18" x2="12" y2="22" />
      <line x1="2" y1="12" x2="6" y2="12" />
      <line x1="18" y1="12" x2="22" y2="12" />
      <circle cx="12" cy="12" r="2" />
    </svg>
  `;
}

/**
 * Render the Anomaly Detection puzzle into `root` and start it.
 * @param {HTMLElement} root
 * @param {object} ctx
 * @returns {{ unmount(): void }}
 */
export function mount(root, ctx) {
  root.classList.add('game-11-anomaly-detection');

  const size = CONTENT.gridSize;
  const totalNodes = size * size;
  const saved = (ctx.progress && typeof ctx.progress.get === 'function' ? ctx.progress.get() : null) || {};

  const anomalyIndex =
    typeof saved.anomalyIndex === 'number' && saved.anomalyIndex >= 0 && saved.anomalyIndex < totalNodes
      ? saved.anomalyIndex
      : CONTENT.anomalyIndex;

  let falseClicks = typeof saved.falseClicks === 'number' ? saved.falseClicks : 0;
  let wrongStreak = typeof saved.wrongStreak === 'number' ? Math.min(saved.wrongStreak, CONTENT.maxWrongStreak - 1) : 0;
  let solved = Boolean(saved.solved);
  let lockedOut = false;
  let lockoutSec = 0;
  let verifying = false;

  const timeoutIds = [];
  const intervalIds = [];

  function scheduleTimeout(fn, ms) {
    const id = setTimeout(() => {
      const idx = timeoutIds.indexOf(id);
      if (idx !== -1) timeoutIds.splice(idx, 1);
      fn();
    }, ms);
    timeoutIds.push(id);
    return id;
  }

  function scheduleInterval(fn, ms) {
    const id = setInterval(fn, ms);
    intervalIds.push(id);
    return id;
  }

  function clearAllTimers() {
    while (timeoutIds.length > 0) clearTimeout(timeoutIds.pop());
    while (intervalIds.length > 0) clearInterval(intervalIds.pop());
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
        <div class="bb-stat__val" data-stat="nodes">${totalNodes}</div>
        <div class="bb-stat__lbl">Scanned Nodes</div>
      </div>
      <div class="bb-stat">
        <div class="bb-stat__val" data-stat="false">${falseClicks}</div>
        <div class="bb-stat__lbl">False Positives</div>
      </div>
      <div class="bb-stat">
        <div class="bb-stat__val" data-stat="status">${solved ? 'PURGED' : 'ACTIVE'}</div>
        <div class="bb-stat__lbl">Sector Status</div>
      </div>
    </div>

    <div class="ad-terminal${solved ? ' is-solved' : ''}" data-terminal>
      <div class="ad-flash-overlay" aria-hidden="true"></div>
      <div class="ad-grid" role="grid" aria-label="8 by 8 Terminal Node Grid">
        ${Array.from({ length: totalNodes }, (_, idx) => {
          const isAnom = idx === anomalyIndex;
          return `
            <button
              type="button"
              class="ad-node${isAnom ? ' is-anomaly' : ''}${solved && isAnom ? ' is-purged' : ''}"
              data-node-idx="${idx}"
              aria-label="Terminal node ${idx + 1}"
            >
              ${renderNodeIcon()}
              <span class="ad-node-code">${CONTENT.nodeLabel}</span>
            </button>
          `;
        }).join('')}
      </div>
    </div>

    <div class="ad-penalty-wrap">
      <div class="bb-penalty" data-penalty>
        <div class="bb-penalty__title">🚨 FALSE POSITIVE — MATRIX LOCKED</div>
        <div class="bb-penalty__count" data-penalty-count>15s</div>
      </div>
    </div>

    <div class="bb-feedback" data-feedback></div>
  `;

  const terminalEl = root.querySelector('[data-terminal]');
  const nodeBtns = Array.from(root.querySelectorAll('[data-node-idx]'));
  const statFalseEl = root.querySelector('[data-stat="false"]');
  const statStatusEl = root.querySelector('[data-stat="status"]');
  const penaltyEl = root.querySelector('[data-penalty]');
  const penaltyCountEl = root.querySelector('[data-penalty-count]');
  const feedbackEl = root.querySelector('[data-feedback]');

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
      ctx.progress.set({ anomalyIndex, falseClicks, wrongStreak, solved });
    }
  }

  function triggerErrorFlash() {
    terminalEl.classList.remove('is-flash-error');
    void terminalEl.offsetWidth;
    terminalEl.classList.add('is-flash-error');
    scheduleTimeout(() => terminalEl.classList.remove('is-flash-error'), 460);
  }

  function renderUI() {
    statFalseEl.textContent = String(falseClicks);
    statStatusEl.textContent = solved ? 'PURGED' : lockedOut ? `LOCKED (${lockoutSec}s)` : 'ACTIVE';

    terminalEl.classList.toggle('is-locked', lockedOut);
    terminalEl.classList.toggle('is-solved', solved);

    if (lockedOut) {
      penaltyEl.classList.add('is-show');
      penaltyCountEl.textContent = `${lockoutSec}s`;
    } else {
      penaltyEl.classList.remove('is-show');
    }

    nodeBtns.forEach((btn, idx) => {
      btn.disabled = solved || lockedOut;
      if (solved && idx === anomalyIndex) {
        btn.classList.add('is-purged');
      }
    });
  }

  function startPenaltyLockout(wrongIdx) {
    lockedOut = true;
    lockoutSec = Math.ceil(CONTENT.penaltyMs / 1000);
    const wrongBtn = nodeBtns[wrongIdx];
    if (wrongBtn) wrongBtn.classList.add('is-wrong-pick');

    triggerErrorFlash();
    setFeedback('error', `Healthy node clicked! ${lockoutSec}-second security cooldown activated.`);
    renderUI();

    const intId = scheduleInterval(() => {
      lockoutSec -= 1;
      if (lockoutSec <= 0) {
        clearInterval(intId);
        const pos = intervalIds.indexOf(intId);
        if (pos !== -1) intervalIds.splice(pos, 1);

        lockedOut = false;
        if (wrongBtn) wrongBtn.classList.remove('is-wrong-pick');
        setFeedback('info', 'Cooldown expired — resume scanning for the corrupted node.');
        renderUI();
      } else {
        renderUI();
      }
    }, 1000);
  }

  async function onNodeClick(idx) {
    if (solved || lockedOut || verifying) return;

    if (idx !== anomalyIndex) {
      falseClicks += 1;
      wrongStreak += 1;
      if (wrongStreak >= CONTENT.maxWrongStreak) {
        wrongStreak = 0;
        saveProgress();
        startPenaltyLockout(idx);
        return;
      }
      saveProgress();
      // Strike only: flash the wrong node red, no lock yet.
      const btn = nodeBtns[idx];
      if (btn) {
        btn.classList.add('is-wrong-pick');
        scheduleTimeout(() => btn.classList.remove('is-wrong-pick'), 700);
      }
      triggerErrorFlash();
      setFeedback('error', `Healthy node clicked! Strike ${wrongStreak}/${CONTENT.maxWrongStreak}: ${CONTENT.maxWrongStreak - wrongStreak === 1 ? 'one more' : (CONTENT.maxWrongStreak - wrongStreak) + ' more'} and the matrix locks for ${Math.ceil(CONTENT.penaltyMs / 1000)} s.`);
      renderUI();
      return;
    }

    verifying = true;
    try {
      const token = ['anomaly', idx === anomalyIndex ? 'cleared' : 'miss'].join('_');
      const ok = await ctx.checkAnswer('anomaly_status', token);
      if (ok) {
        solved = true;
        saveProgress();
        renderUI();
        setFeedback('success', `Anomaly node #${idx + 1} isolated and purged!`);

        scheduleTimeout(() => {
          ctx.complete();
        }, 500);
      }
    } finally {
      verifying = false;
    }
  }

  nodeBtns.forEach((btn, idx) => {
    btn.addEventListener('click', () => onNodeClick(idx), { signal: ctx.signal });
  });

  renderUI();

  return {
    unmount: () => {
      clearAllTimers();
    },
  };
}
