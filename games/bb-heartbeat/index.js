import { CONTENT, step, bits } from './content.js';

export const meta = {
  id: 'bb-heartbeat',
  kind: 'blackbox',
  title: 'The Heartbeat Box',
  answerKeys: ['press'],
  estimatedMinutes: 7,
};

const SCREWS = '<i class="hb-screw hb-screw--tl"></i><i class="hb-screw hb-screw--tr"></i><i class="hb-screw hb-screw--bl"></i><i class="hb-screw hb-screw--br"></i>';

const TRACE_SVG = `
<svg class="hb-trace" viewBox="0 0 400 200" preserveAspectRatio="none" aria-hidden="true">
  <g fill="none" stroke="currentColor" stroke-width="1.5">
    <path d="M0 40 H90 L110 60 H220 L240 40 H400"/>
    <path d="M0 160 H60 L80 140 H180 L200 160 H330 L350 140 H400"/>
    <path d="M140 0 V30 L160 50 V90"/>
    <path d="M300 200 V170 L280 150 V110"/>
  </g>
  <g fill="currentColor"><circle cx="110" cy="60" r="3"/><circle cx="240" cy="40" r="3"/><circle cx="160" cy="90" r="3"/><circle cx="280" cy="110" r="3"/><circle cx="200" cy="160" r="3"/></g>
</svg>`;

export function mount(root, ctx) {
  root.classList.add('game-bb-heartbeat');
  const timers = new Set();
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };
  let tick = null;

  // ── state (restored from ctx.progress) ──
  const saved = ctx.progress.get() || {};
  const st = {
    state: Number.isInteger(saved.state) && saved.state >= 1 && saved.state <= 15 ? saved.state : CONTENT.resetState,
    presses: Number.isInteger(saved.presses) && saved.presses >= 0 ? saved.presses : 0,
    charge: Number.isInteger(saved.charge) && saved.charge >= 0 && saved.charge <= CONTENT.battery ? saved.charge : CONTENT.battery,
    rechargeUntil: typeof saved.rechargeUntil === 'number' ? saved.rechargeUntil : 0,
    hints: Array.isArray(saved.hints) ? saved.hints.filter((h) => typeof h === 'string') : [],
    draft: typeof saved.draft === 'string' ? saved.draft : '',
    solved: saved.solved === true,
  };
  const save = () => ctx.progress.set({ ...st });

  const costs = Array.isArray(ctx.hintCosts) ? ctx.hintCosts : [];
  const ruleRows = CONTENT.rules.map(([e, t]) => `<div class="bb-rule"><span>${e}</span><span>${t}</span></div>`).join('');
  const leds = CONTENT.labels.map((l, i) => `
      <div class="hb-led-wrap">
        <div class="hb-led" data-i="${i}"></div>
        <div class="hb-led-lbl bb-mono">${l}</div>
      </div>`).join('');

  root.innerHTML = `
    <div class="hb-hintbar"></div>
    <p class="bb-subtitle">${CONTENT.subtitle}</p>
    <div class="bb-instructions">${ruleRows}</div>

    <div class="hb-box">
      ${SCREWS}
      ${TRACE_SVG}
      <div class="hb-box-head">
        <span class="bb-label">Sealed unit · HB-4</span>
        <span class="hb-pulse-dot" aria-hidden="true"></span>
      </div>
      <div class="hb-leds">${leds}</div>
      <div class="hb-silk bb-hidden-hint">${CONTENT.silkscreen}</div>

      <div class="hb-controls">
        <div class="hb-clock-wrap">
          <button type="button" class="hb-clock">CLOCK</button>
          <div class="hb-recharge bb-mono" aria-live="polite"></div>
        </div>
        <div class="hb-side">
          <div class="bb-stat hb-stat">
            <div class="bb-stat__val hb-count">0</div>
            <div class="bb-stat__lbl">Presses since reset</div>
          </div>
          <div class="hb-battery">
            <div class="hb-battery__top"><span class="bb-label">Battery</span><span class="hb-battery__txt bb-mono"></span></div>
            <div class="hb-battery__bar"><div class="hb-battery__fill"></div></div>
          </div>
          <button type="button" class="bb-btn bb-btn--ghost hb-reset">↺ RESET</button>
        </div>
      </div>
    </div>

    <div class="hb-question">
      <div class="bb-label hb-q-label">The question</div>
      <p class="hb-q-text">${CONTENT.question}</p>
      <div class="hb-answer-row">
        <div class="hb-input-wrap">
          <input class="bb-input hb-input" inputmode="numeric" autocomplete="off" maxlength="9" placeholder="Press number…" />
          <div class="bb-flash"></div>
        </div>
        <button type="button" class="bb-btn bb-btn--gradient hb-submit">Submit</button>
      </div>
      <div class="bb-feedback hb-feedback"></div>
    </div>

    <div class="hb-hints"></div>

    <div class="hb-modal" hidden>
      <div class="hb-modal__panel">
        <button type="button" class="hb-modal__x" aria-label="Close">×</button>
        <div class="hb-modal__emoji">💡</div>
        <div class="hb-modal__title"></div>
        <p class="hb-modal__text"></p>
        <div class="hb-modal__actions">
          <button type="button" class="bb-btn bb-btn--ghost hb-modal__no">Cancel</button>
          <button type="button" class="bb-btn bb-btn--primary hb-modal__yes">Buy hint</button>
        </div>
      </div>
    </div>`;

  const $ = (s) => root.querySelector(s);
  const ledEls = [...root.querySelectorAll('.hb-led')];
  const clockBtn = $('.hb-clock');
  const resetBtn = $('.hb-reset');
  const countEl = $('.hb-count');
  const rechargeEl = $('.hb-recharge');
  const batTxt = $('.hb-battery__txt');
  const batFill = $('.hb-battery__fill');
  const input = $('.hb-input');
  const submitBtn = $('.hb-submit');
  const flash = $('.bb-flash');
  const feedback = $('.hb-feedback');
  const hintBar = $('.hb-hintbar');
  const hintList = $('.hb-hints');
  const modal = $('.hb-modal');
  const modalTitle = $('.hb-modal__title');
  const modalText = $('.hb-modal__text');
  const modalYes = $('.hb-modal__yes');

  input.value = st.draft;

  // ── rendering ──
  function renderLeds(flare) {
    const b = bits(st.state);
    ledEls.forEach((el, i) => {
      const on = b[i] === 1;
      const was = el.classList.contains('is-on');
      el.classList.toggle('is-on', on);
      if (flare && on && !was) replay(el, 'is-flare');
    });
    countEl.textContent = String(st.presses);
  }

  function recharging() { return st.rechargeUntil > Date.now(); }

  function renderBattery() {
    if (st.charge <= 0 && st.rechargeUntil && !recharging()) {
      st.charge = CONTENT.battery; st.rechargeUntil = 0; save();
    }
    const busy = st.charge <= 0;
    batTxt.textContent = `${st.charge} / ${CONTENT.battery}`;
    batFill.style.width = `${(st.charge / CONTENT.battery) * 100}%`;
    batFill.classList.toggle('is-low', st.charge <= 5);
    clockBtn.disabled = busy || st.solved;
    if (busy) {
      const s = Math.max(0, Math.ceil((st.rechargeUntil - Date.now()) / 1000));
      rechargeEl.textContent = `🔋 Recharging… ${s} s`;
      rechargeEl.classList.add('is-show');
      if (!tick) tick = setInterval(renderBattery, 250);
    } else {
      rechargeEl.textContent = '';
      rechargeEl.classList.remove('is-show');
      if (tick) { clearInterval(tick); tick = null; }
    }
  }

  function renderHints() {
    const n = st.hints.length;
    if (n >= costs.length || st.solved) {
      hintBar.className = 'hb-hintbar bb-badge';
      hintBar.textContent = n ? `💡 ${n} of ${costs.length} hints used` : '💡 Hints';
      if (st.solved) hintBar.textContent = '✅ Box decoded';
    } else {
      hintBar.className = 'hb-hintbar bb-badge bb-badge--clickable';
      hintBar.innerHTML = `💡 Stuck? Buy hint ${n + 1} of ${costs.length} <span class="bb-mono">(−${costs[n]} pts)</span>`;
    }
    hintList.innerHTML = st.hints.map((h, i) => `
      <div class="hb-hint"><span class="bb-label">Hint ${i + 1}</span><p></p></div>`).join('');
    hintList.querySelectorAll('.hb-hint p').forEach((p, i) => { p.textContent = st.hints[i]; });
  }

  function showFeedback(kind, text) {
    feedback.className = `bb-feedback hb-feedback is-${kind}`;
    feedback.textContent = text;
  }

  function replay(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  function lockSolved() {
    input.disabled = true; submitBtn.disabled = true; clockBtn.disabled = true; resetBtn.disabled = true;
    input.classList.add('is-correct');
    $('.hb-question').classList.add('is-solved');
    showFeedback('success', '✅ Heartbeat decoded. The box is open.');
  }

  // ── actions ──
  function onClock() {
    if (st.solved || st.charge <= 0) return;
    st.state = step(st.state);
    st.presses += 1;
    st.charge -= 1;
    if (st.charge <= 0) st.rechargeUntil = Date.now() + CONTENT.rechargeMs;
    save();
    replay(clockBtn, 'is-flare');
    renderLeds(true);
    renderBattery();
  }

  function onReset() {
    if (st.solved) return;
    st.state = CONTENT.resetState;
    st.presses = 0;
    save();
    renderLeds(true);
  }

  let busy = false;
  async function onSubmit() {
    if (busy || st.solved) return;
    const value = input.value.trim();
    if (!/^\d+$/.test(value)) {
      showFeedback('warning', 'Enter a whole number (digits only).');
      replay(input, 'is-wrong');
      return;
    }
    busy = true; submitBtn.disabled = true;
    let ok = false;
    try { ok = await ctx.checkAnswer('press', value); } catch { ok = false; }
    if (ctx.signal.aborted) return;
    busy = false;
    if (ok) {
      st.solved = true; save();
      lockSolved(); renderHints();
      later(() => ctx.complete(), 1200);
    } else {
      submitBtn.disabled = false;
      input.classList.remove('is-correct');
      replay(input, 'is-wrong');
      replay(flash, 'is-flash');
      showFeedback('error', 'Not quite.');
    }
  }

  // hint purchase with in-game confirm
  function openHintModal() {
    const n = st.hints.length;
    if (st.solved || n >= costs.length) return;
    modalTitle.textContent = `Buy hint ${n + 1} of ${costs.length}?`;
    modalText.textContent = `Spend ${costs[n]} points for hint ${n + 1}? The points are taken off your score straight away.`;
    modalYes.disabled = false;
    modal.hidden = false;
  }
  function closeModal() { modal.hidden = true; }
  async function buyHint() {
    modalYes.disabled = true;
    let res;
    try { res = await ctx.buyHint(); } catch { res = { ok: false }; }
    if (ctx.signal.aborted) return;
    closeModal();
    if (res && res.ok && typeof res.hint === 'string') {
      st.hints[(res.index || st.hints.length + 1) - 1] = res.hint;
      st.hints = st.hints.filter((h) => typeof h === 'string');
      save();
      renderHints();
      showFeedback('info', `💡 Hint ${res.index || st.hints.length} unlocked below.`);
    } else if (res && res.reason === 'no-points') {
      showFeedback('warning', 'Not enough points for that hint yet.');
    } else if (res && res.reason === 'no-hints-left') {
      showFeedback('warning', 'No hints left for this box.');
    } else {
      showFeedback('warning', 'Could not buy the hint. Try again.');
    }
  }

  const on = (el, ev, fn) => el.addEventListener(ev, fn, { signal: ctx.signal });
  on(clockBtn, 'click', onClock);
  on(resetBtn, 'click', onReset);
  on(submitBtn, 'click', onSubmit);
  on(input, 'keydown', (e) => { if (e.key === 'Enter') onSubmit(); });
  on(input, 'input', () => {
    input.value = input.value.replace(/[^\d]/g, '');
    input.classList.remove('is-wrong');
    st.draft = input.value; save();
  });
  on(hintBar, 'click', openHintModal);
  on(modalYes, 'click', buyHint);
  on($('.hb-modal__no'), 'click', closeModal);
  on($('.hb-modal__x'), 'click', closeModal);
  on(modal, 'click', (e) => { if (e.target === modal) closeModal(); });
  [input, flash, clockBtn, ...ledEls].forEach((el) =>
    on(el, 'animationend', () => el.classList.remove('is-wrong', 'is-flash', 'is-flare')));

  // initial paint
  renderLeds(false);
  renderBattery();
  renderHints();
  // Solved before a refresh (e.g. reloaded during the success animation): hand back to the framework once.
  if (st.solved) { lockSolved(); later(() => ctx.complete(), 300); }

  return {
    unmount() {
      timers.forEach(clearTimeout); timers.clear();
      if (tick) { clearInterval(tick); tick = null; }
    },
  };
}
