import { CONTENT } from './content.js';

export const meta = {
  id: '06-codebreaker',
  kind: 'mini',
  title: 'Codebreaker',
  answerKeys: ['codebreaker_pin'],
  estimatedMinutes: 10,
};

/**
 * Evaluate Mastermind Green (exact) & Amber (partial) peg counts against masked target.
 * Final win validation is always performed via ctx.checkAnswer('codebreaker_pin', guess).
 */
function evaluatePegs(guessStr) {
  const mask = CONTENT.pinMask;
  const key = CONTENT.maskKey;
  const len = CONTENT.codeLength;

  const targetDigits = mask.map((m) => String.fromCharCode(m ^ key));
  const guessDigits = guessStr.split('');

  let exact = 0;
  let partial = 0;
  const targetRemaining = [];
  const guessRemaining = [];

  for (let i = 0; i < len; i++) {
    if (guessDigits[i] === targetDigits[i]) {
      exact += 1;
    } else {
      targetRemaining.push(targetDigits[i]);
      guessRemaining.push(guessDigits[i]);
    }
  }

  for (const g of guessRemaining) {
    const idx = targetRemaining.indexOf(g);
    if (idx !== -1) {
      partial += 1;
      targetRemaining.splice(idx, 1);
    }
  }

  return { exact, partial };
}

/**
 * Render the Codebreaker puzzle into `root` and start it.
 * @param {HTMLElement} root
 * @param {object} ctx
 * @returns {{ unmount(): void }}
 */
export function mount(root, ctx) {
  root.classList.add('game-06-codebreaker');

  const maxAttempts = CONTENT.maxAttempts;
  const codeLength = CONTENT.codeLength;
  const saved = (ctx.progress && typeof ctx.progress.get === 'function' ? ctx.progress.get() : null) || {};

  let history = Array.isArray(saved.history) ? saved.history : [];
  let solved = Boolean(saved.solved);
  let lockedOut = false;
  let lockoutSec = 0;
  let verifying = false;

  const activeTimers = new Set();
  const activeIntervals = new Set();

  function trackTimeout(fn, ms) {
    const id = setTimeout(() => {
      activeTimers.delete(id);
      fn();
    }, ms);
    activeTimers.add(id);
    return id;
  }

  function trackInterval(fn, ms) {
    const id = setInterval(fn, ms);
    activeIntervals.add(id);
    return id;
  }

  function clearAllTimers() {
    activeTimers.forEach((id) => clearTimeout(id));
    activeTimers.clear();
    activeIntervals.forEach((id) => clearInterval(id));
    activeIntervals.clear();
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
        <div class="bb-stat__val" data-stat="attempts">${maxAttempts - history.length} / ${maxAttempts}</div>
        <div class="bb-stat__lbl">Attempts Left</div>
      </div>
      <div class="bb-stat">
        <div class="bb-stat__val" data-stat="guesses">${history.length}</div>
        <div class="bb-stat__lbl">Probes Sent</div>
      </div>
      <div class="bb-stat">
        <div class="bb-stat__val" data-stat="status">${solved ? 'CRACKED' : 'LOCKED'}</div>
        <div class="bb-stat__lbl">Vault Status</div>
      </div>
    </div>

    <div class="cb-layout">
      <!-- Left: Input Panel & Keypad -->
      <div class="cb-panel${solved ? ' is-solved' : ''}" data-input-panel>
        <div>
          <div class="cb-panel-hdr">
            <span>Cipher Input Vector</span>
            <span>4 DIGITS · 0–9</span>
          </div>

          <div class="cb-slots" data-slots>
            ${Array.from({ length: codeLength }, (_, i) => `
              <input
                type="text"
                inputmode="numeric"
                maxlength="1"
                class="cb-slot${solved ? ' is-correct' : ''}"
                data-slot-idx="${i}"
                aria-label="Digit ${i + 1}"
              />
            `).join('')}
          </div>

          <div class="cb-keypad" data-keypad>
            ${['1', '2', '3', '4', '5', '6', '7', '8', '9', '0']
              .map(
                (d) => `
              <button type="button" class="cb-key" data-digit="${d}">${d}</button>
            `
              )
              .join('')}
          </div>
        </div>

        <div>
          <div class="cb-submit-row">
            <button type="button" class="bb-btn bb-btn--ghost" data-action="backspace">
              ⌫ Clear
            </button>
            <button type="button" class="bb-btn bb-btn--primary" data-action="submit">
              Submit Code
            </button>
          </div>
        </div>
      </div>

      <!-- Right: Scrollable History Log -->
      <div class="cb-panel${solved ? ' is-solved' : ''}" data-history-panel>
        <div class="cb-panel-hdr">
          <span>Decryption Log</span>
          <span data-log-count>${history.length} / ${maxAttempts}</span>
        </div>

        <div class="cb-history-box" data-history-box aria-live="polite"></div>

        <div class="cb-legend">
          <div class="cb-legend-item">
            <span class="cb-peg is-exact"></span>
            <span>Exact Position</span>
          </div>
          <div class="cb-legend-item">
            <span class="cb-peg is-partial"></span>
            <span>Wrong Position</span>
          </div>
        </div>
      </div>
    </div>

    <div class="bb-feedback" data-feedback></div>
  `;

  const inputPanel = root.querySelector('[data-input-panel]');
  const historyPanel = root.querySelector('[data-history-panel]');
  const slotsWrap = root.querySelector('[data-slots]');
  const slotInputs = Array.from(root.querySelectorAll('[data-slot-idx]'));
  const keypadBtns = Array.from(root.querySelectorAll('[data-digit]'));
  const backspaceBtn = root.querySelector('[data-action="backspace"]');
  const submitBtn = root.querySelector('[data-action="submit"]');
  const historyBox = root.querySelector('[data-history-box]');
  const logCountEl = root.querySelector('[data-log-count]');
  const statAttemptsEl = root.querySelector('[data-stat="attempts"]');
  const statGuessesEl = root.querySelector('[data-stat="guesses"]');
  const statStatusEl = root.querySelector('[data-stat="status"]');
  const feedbackEl = root.querySelector('[data-feedback]');

  let focusedSlotIdx = 0;

  function setFeedback(type, message) {
    feedbackEl.className = 'bb-feedback';
    if (!message) {
      feedbackEl.textContent = '';
      return;
    }
    feedbackEl.classList.add(`is-${type}`);
    feedbackEl.textContent = message;
  }

  function triggerShake() {
    slotsWrap.classList.remove('is-shake');
    void slotsWrap.offsetWidth;
    slotsWrap.classList.add('is-shake');
    trackTimeout(() => slotsWrap.classList.remove('is-shake'), 380);
  }

  function saveProgress() {
    if (ctx.progress && typeof ctx.progress.set === 'function') {
      ctx.progress.set({ history, solved });
    }
  }

  function renderPegs(exact, partial) {
    const pegs = [];
    for (let i = 0; i < exact; i++) pegs.push('<span class="cb-peg is-exact" title="Exact match"></span>');
    for (let i = 0; i < partial; i++) pegs.push('<span class="cb-peg is-partial" title="Wrong position"></span>');
    while (pegs.length < codeLength) {
      pegs.push('<span class="cb-peg" title="Miss"></span>');
    }
    return pegs.join('');
  }

  function renderUI() {
    const remaining = Math.max(0, maxAttempts - history.length);

    statAttemptsEl.textContent = lockedOut ? `${lockoutSec}s` : `${remaining} / ${maxAttempts}`;
    statGuessesEl.textContent = String(history.length);
    statStatusEl.textContent = solved ? 'CRACKED' : lockedOut ? 'RESETTING' : 'LOCKED';
    logCountEl.textContent = `${history.length} / ${maxAttempts}`;

    const disabled = solved || lockedOut;
    slotInputs.forEach((inp) => {
      inp.disabled = disabled;
      inp.classList.toggle('is-correct', solved);
    });
    keypadBtns.forEach((b) => (b.disabled = disabled));
    backspaceBtn.disabled = disabled;
    submitBtn.disabled = disabled;

    inputPanel.classList.toggle('is-solved', solved);
    historyPanel.classList.toggle('is-solved', solved);
    inputPanel.classList.toggle('is-locked', lockedOut);
    historyPanel.classList.toggle('is-locked', lockedOut);

    if (history.length === 0) {
      historyBox.innerHTML = `<div class="cb-history-empty">No attempts logged yet.<br/>Enter 4 digits and click Submit Code.</div>`;
    } else {
      historyBox.innerHTML = history
        .map((entry, idx) => {
          const digitsHtml = entry.guess
            .split('')
            .map((d) => `<span class="cb-row-digit">${d}</span>`)
            .join('');
          const isWinRow = entry.exact === codeLength;
          return `
            <div class="cb-history-row${isWinRow ? ' is-win' : ''}">
              <span class="cb-row-idx">#${idx + 1}</span>
              <div class="cb-row-digits">${digitsHtml}</div>
              <div class="cb-pegs">${renderPegs(entry.exact, entry.partial)}</div>
            </div>
          `;
        })
        .join('');
      historyBox.scrollTop = historyBox.scrollHeight;
    }
  }

  function clearInputs() {
    slotInputs.forEach((inp) => {
      inp.value = '';
    });
    focusedSlotIdx = 0;
    if (!solved && !lockedOut && slotInputs[0]) {
      slotInputs[0].focus();
    }
  }

  function startLockoutReset() {
    lockedOut = true;
    lockoutSec = Math.ceil(CONTENT.lockoutMs / 1000);
    setFeedback('error', `8 attempts exhausted! Security wipe in ${lockoutSec} seconds...`);
    renderUI();

    const intervalId = trackInterval(() => {
      lockoutSec -= 1;
      if (lockoutSec <= 0) {
        clearInterval(intervalId);
        activeIntervals.delete(intervalId);
        lockedOut = false;
        history = [];
        clearInputs();
        setFeedback('info', 'Cipher buffer reset — 8 fresh attempts restored.');
        saveProgress();
        renderUI();
      } else {
        renderUI();
      }
    }, 1000);
  }

  async function submitGuess() {
    if (solved || lockedOut || verifying) return;

    const guessString = slotInputs.map((inp) => inp.value.trim()).join('');
    if (!/^\d{4}$/.test(guessString)) {
      triggerShake();
      setFeedback('warning', 'Enter all 4 digits (0–9) before submitting.');
      const firstEmpty = slotInputs.find((inp) => !/^\d$/.test(inp.value.trim()));
      if (firstEmpty) firstEmpty.focus();
      return;
    }

    verifying = true;

    try {
      const { exact, partial } = evaluatePegs(guessString);

      if (exact === codeLength) {
        const ok = await ctx.checkAnswer('codebreaker_pin', guessString);
        if (ok) {
          solved = true;
          history = [...history, { guess: guessString, exact: codeLength, partial: 0 }];
          saveProgress();
          renderUI();
          setFeedback('success', `Vault PIN ${guessString} cracked! Security clearance granted.`);

          trackTimeout(() => {
            ctx.complete();
          }, 500);
          return;
        }
      }

      history = [...history, { guess: guessString, exact, partial }];
      triggerShake();

      if (history.length >= maxAttempts) {
        saveProgress();
        startLockoutReset();
      } else {
        const remaining = maxAttempts - history.length;
        setFeedback(
          'info',
          `Probe ${guessString}: ${exact} Exact (Green), ${partial} Misplaced (Amber). ${remaining} attempt${remaining === 1 ? '' : 's'} left.`
        );
        saveProgress();
        clearInputs();
        renderUI();
      }
    } finally {
      verifying = false;
    }
  }

  // Input slot keyboard handling
  slotInputs.forEach((inp, idx) => {
    inp.addEventListener(
      'focus',
      () => {
        focusedSlotIdx = idx;
      },
      { signal: ctx.signal }
    );

    inp.addEventListener(
      'input',
      (e) => {
        if (solved || lockedOut) return;
        const digit = e.target.value.replace(/\D/g, '').slice(-1);
        e.target.value = digit;
        if (digit && idx < codeLength - 1) {
          slotInputs[idx + 1].focus();
        }
      },
      { signal: ctx.signal }
    );

    inp.addEventListener(
      'keydown',
      (e) => {
        if (solved || lockedOut) return;
        if (e.key === 'Backspace' && !inp.value && idx > 0) {
          e.preventDefault();
          slotInputs[idx - 1].value = '';
          slotInputs[idx - 1].focus();
        } else if (e.key === 'ArrowLeft' && idx > 0) {
          e.preventDefault();
          slotInputs[idx - 1].focus();
        } else if (e.key === 'ArrowRight' && idx < codeLength - 1) {
          e.preventDefault();
          slotInputs[idx + 1].focus();
        } else if (e.key === 'Enter') {
          e.preventDefault();
          submitGuess();
        }
      },
      { signal: ctx.signal }
    );
  });

  // On-screen keypad buttons
  keypadBtns.forEach((btn) => {
    btn.addEventListener(
      'click',
      () => {
        if (solved || lockedOut) return;
        const d = btn.dataset.digit;
        const targetIdx =
          slotInputs[focusedSlotIdx] && !slotInputs[focusedSlotIdx].value
            ? focusedSlotIdx
            : slotInputs.findIndex((inp) => !inp.value);

        const idx = targetIdx !== -1 ? targetIdx : focusedSlotIdx;
        slotInputs[idx].value = d;
        const nextIdx = Math.min(codeLength - 1, idx + 1);
        focusedSlotIdx = nextIdx;
        slotInputs[nextIdx].focus();
      },
      { signal: ctx.signal }
    );
  });

  backspaceBtn.addEventListener(
    'click',
    () => {
      if (solved || lockedOut) return;
      clearInputs();
      setFeedback('', '');
    },
    { signal: ctx.signal }
  );

  submitBtn.addEventListener('click', submitGuess, { signal: ctx.signal });

  // If restoring a solved session, populate winning digits into slots
  if (solved && history.length > 0) {
    const winGuess = history[history.length - 1].guess;
    winGuess.split('').forEach((ch, i) => {
      if (slotInputs[i]) slotInputs[i].value = ch;
    });
  }

  renderUI();

  return {
    unmount() {
      clearAllTimers();
    },
  };
}
