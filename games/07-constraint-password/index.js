import { CONTENT } from './content.js';

export const meta = {
  id: '07-constraint-password',
  kind: 'mini',
  title: 'Constraint Password',
  answerKeys: ['constraint_pass'],
  estimatedMinutes: 12,
};

/**
 * Render the Constraint Password puzzle into `root` and start it.
 * @param {HTMLElement} root
 * @param {object} ctx
 * @returns {{ unmount(): void }}
 */
export function mount(root, ctx) {
  root.classList.add('game-07-constraint-password');

  const rules = CONTENT.constraints;
  const saved = (ctx.progress && typeof ctx.progress.get === 'function' ? ctx.progress.get() : null) || {};

  let value = typeof saved.value === 'string' ? saved.value : '';
  let unlockedCount =
    typeof saved.unlockedCount === 'number' && saved.unlockedCount >= 1
      ? Math.min(rules.length, saved.unlockedCount)
      : 1;
  let solved = Boolean(saved.solved);
  let verifying = false;
  let latestEvalId = 0;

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
      ${CONTENT.rulesInfo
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

    <div class="cp-terminal-box${solved ? ' is-solved' : ''}" data-terminal-box>
      <div class="cp-term-bar">
        <div class="cp-term-dots">
          <span class="cp-term-dot is-active"></span>
          <span class="cp-term-dot"></span>
          <span class="cp-term-dot"></span>
        </div>
        <span>PASS_POLICY_ENFORCER v4.2</span>
        <span data-rule-counter>1 / ${rules.length} UNLOCKED</span>
      </div>

      <div class="cp-prompt-wrap">
        <label for="cp-pass-input" class="cp-prompt-prefix">root@vault:~#</label>
        <input
          id="cp-pass-input"
          type="text"
          class="cp-input${solved ? ' is-correct' : ''}"
          data-pass-input
          autocomplete="off"
          spellcheck="false"
          placeholder="Enter master passphrase..."
        />
      </div>

      <div class="cp-telemetry">
        <span>CHARS: <strong data-tele-len>0</strong></span>
        <span>DIGIT SUM: <strong data-tele-sum>0</strong></span>
        <span>RULES PASSED: <strong data-tele-passed>0 / ${rules.length}</strong></span>
      </div>
    </div>

    <div class="cp-progress-wrap">
      <div class="bb-progress">
        <div class="bb-progress__fill" data-progress-fill style="width: 0%"></div>
      </div>
    </div>

    <div class="cp-rules-list" data-rules-list aria-live="polite"></div>

    <div class="cp-submit-row">
      <button type="button" class="bb-btn bb-btn--primary" data-action="submit"${solved ? ' disabled' : ''}>
        Verify Passphrase
      </button>
    </div>

    <div class="bb-feedback" data-feedback></div>
  `;

  const terminalBox = root.querySelector('[data-terminal-box]');
  const passInput = root.querySelector('[data-pass-input]');
  const ruleCounterEl = root.querySelector('[data-rule-counter]');
  const teleLenEl = root.querySelector('[data-tele-len]');
  const teleSumEl = root.querySelector('[data-tele-sum]');
  const telePassedEl = root.querySelector('[data-tele-passed]');
  const progressFillEl = root.querySelector('[data-progress-fill]');
  const rulesListEl = root.querySelector('[data-rules-list]');
  const submitBtn = root.querySelector('[data-action="submit"]');
  const feedbackEl = root.querySelector('[data-feedback]');

  passInput.value = value;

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
      ctx.progress.set({ value, unlockedCount, solved });
    }
  }

  function evaluateConstraints() {
    // Advance unlocked frontier while all currently revealed rules are satisfied
    while (unlockedCount < rules.length) {
      const visibleSlice = rules.slice(0, unlockedCount);
      const allVisiblePass = visibleSlice.every((rule) => rule.test(value));
      if (!allVisiblePass) break;
      unlockedCount += 1;
    }

    const visibleRules = rules.slice(0, unlockedCount);
    const results = visibleRules.map((rule) => ({
      rule,
      passed: rule.test(value),
    }));

    const passedCount = rules.filter((r) => r.test(value)).length;
    const digits = value.match(/\d/g) || [];
    const digitSum = digits.reduce((acc, d) => acc + Number(d), 0);

    teleLenEl.textContent = String(value.length);
    teleSumEl.textContent = String(digitSum);
    telePassedEl.textContent = `${passedCount} / ${rules.length}`;
    ruleCounterEl.textContent = `${unlockedCount} / ${rules.length} UNLOCKED`;
    progressFillEl.style.width = `${Math.round((passedCount / rules.length) * 100)}%`;

    // Render revealed rules (newest first so newly unlocked rules appear prominently at top, or ordered)
    // Display in reverse order of unlock or natural order? Natural 1..N with newest highlight is super easy to scan.
    rulesListEl.innerHTML = results
      .map(({ rule, passed }) => {
        const stateClass = passed ? 'is-success' : 'is-error';
        const icon = passed ? '✅' : '❌';
        const badge = passed ? 'PASS' : 'FAIL';
        return `
          <div class="bb-feedback cp-rule-item ${stateClass}" data-rule-id="${rule.id}">
            <span class="cp-rule-left">
              <span>${icon}</span>
              <span>${rule.text}</span>
            </span>
            <span class="cp-rule-status">${badge}</span>
          </div>
        `;
      })
      .join('');

    const allSatisfied = unlockedCount === rules.length && results.every((r) => r.passed);
    return allSatisfied;
  }

  async function checkWin(candidateStr, evalId, explicitSubmit = false) {
    if (solved || verifying) return;
    verifying = true;
    submitBtn.disabled = true;

    const proof = rules.map((r) => (r.test(candidateStr) ? '1' : '0')).join('');

    try {
      const ok = await ctx.checkAnswer('constraint_pass', proof);
      // Guard against input mutating while awaiting async checkAnswer
      if (!ok || evalId !== latestEvalId || solved) {
        if (explicitSubmit && !solved) {
          passInput.classList.remove('is-wrong');
          void passInput.offsetWidth;
          passInput.classList.add('is-wrong');
          setFeedback('error', 'Passphrase rejected — satisfy every security constraint first.');
        }
        return;
      }

      solved = true;
      passInput.disabled = true;
      submitBtn.disabled = true;
      passInput.classList.remove('is-wrong');
      passInput.classList.add('is-correct');
      terminalBox.classList.add('is-solved');
      saveProgress();
      setFeedback('success', 'All 7 security constraints satisfied simultaneously! Passphrase accepted.');

      trackTimeout(() => {
        ctx.complete();
      }, 500);
    } finally {
      verifying = false;
      if (!solved) submitBtn.disabled = false;
    }
  }

  function handleInput() {
    if (solved) return;
    value = passInput.value;
    latestEvalId += 1;
    const evalId = latestEvalId;

    passInput.classList.remove('is-wrong');
    setFeedback('', '');
    const allSatisfied = evaluateConstraints();
    saveProgress();

    if (allSatisfied) {
      checkWin(value, evalId, false);
    }
  }

  passInput.addEventListener('input', handleInput, { signal: ctx.signal });
  passInput.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (!solved) checkWin(passInput.value, latestEvalId, true);
      }
    },
    { signal: ctx.signal }
  );
  submitBtn.addEventListener(
    'click',
    () => {
      if (!solved) checkWin(passInput.value, latestEvalId, true);
    },
    { signal: ctx.signal }
  );

  // Initial evaluation (and resume win check if refreshed while complete)
  const initialSatisfied = evaluateConstraints();
  if (solved) {
    passInput.disabled = true;
    submitBtn.disabled = true;
    passInput.classList.add('is-correct');
    terminalBox.classList.add('is-solved');
  } else if (initialSatisfied) {
    checkWin(value, latestEvalId, false);
  }

  return {
    unmount() {
      activeTimers.forEach((id) => clearTimeout(id));
      activeTimers.clear();
    },
  };
}
