import { CONTENT, ledFor } from './content.js';

export const meta = {
  id: 'bb-sealed-gates',
  kind: 'blackbox',
  title: 'The Sealed Gates',
  answerKeys: ['gates'],
  estimatedMinutes: 4,
};

// ── gate symbols (inline SVG, purple outlines, teal output) ──
const IN = '<line x1="0" y1="12" x2="16" y2="12"/><line x1="0" y1="28" x2="16" y2="28"/>';
const BODY_AND = '<path d="M14 4 H30 A16 16 0 0 1 30 36 H14 Z"/>';
const BODY_OR = '<path d="M11 4 Q21 20 11 36 Q34 36 46 20 Q34 4 11 4 Z"/>';
const XOR_ARC = '<path d="M5 4 Q15 20 5 36" fill="none"/>';
const bubble = (cx) => `<circle cx="${cx}" cy="20" r="3.2"/>`;
const out = (x) => `<line class="out" x1="${x}" y1="20" x2="60" y2="20"/>`;

function gateSvg(id) {
  let body = '';
  switch (id) {
    case 'AND':  body = IN + BODY_AND + out(46); break;
    case 'NAND': body = IN + BODY_AND + bubble(49.2) + out(52.4); break;
    case 'OR':   body = IN + BODY_OR + out(46); break;
    case 'NOR':  body = IN + BODY_OR + bubble(49.2) + out(52.4); break;
    case 'XOR':  body = IN + XOR_ARC + BODY_OR + out(46); break;
    case 'XNOR': body = IN + XOR_ARC + BODY_OR + bubble(49.2) + out(52.4); break;
    case 'NOTA':
    case 'NOTB': {
      const y = id === 'NOTA' ? 12 : 28;
      const other = id === 'NOTA' ? 28 : 12;
      body = `<line x1="0" y1="${y}" x2="10" y2="${y}"/><path d="M10 ${y} V20 H16" fill="none"/>`
        + `<line class="nc" x1="0" y1="${other}" x2="6" y2="${other}"/><text class="nc-x" x="7" y="${other + 3}">×</text>`
        + '<path d="M16 7 L40 20 L16 33 Z"/>' + bubble(43.2) + out(46.4);
      break;
    }
    default: return '';
  }
  return `<svg class="gate-svg" viewBox="0 0 60 40" aria-hidden="true">${body}</svg>`;
}

const LID_TRACES = `<svg class="lid-traces" viewBox="0 0 200 160" preserveAspectRatio="none" aria-hidden="true">
  <path d="M0 30 H50 L70 50 H120 L135 35 H200"/><path d="M0 120 H40 L60 100 H110 L130 120 H200"/>
  <path d="M90 0 V30 L100 40 V80"/><path d="M160 160 V130 L150 120"/>
  <circle cx="70" cy="50" r="3"/><circle cx="120" cy="50" r="3"/><circle cx="100" cy="80" r="3"/><circle cx="60" cy="100" r="3"/><circle cx="150" cy="120" r="3"/>
</svg>`;

export function mount(root, ctx) {
  const P = 'game-bb-sealed-gates';
  root.classList.add(P);
  const boxes = CONTENT.boxes;
  const paletteById = Object.fromEntries(CONTENT.palette.map((g) => [g.id, g]));
  const timers = new Set();
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };

  // ── state (restored from ctx.progress) ──
  const saved = ctx.progress.get() || {};
  const state = {
    sw: Array.isArray(saved.sw) && saved.sw.length === boxes.length
      ? saved.sw.map((p) => [p?.[0] ? 1 : 0, p?.[1] ? 1 : 0])
      : boxes.map(() => [0, 0]),
    picks: Array.isArray(saved.picks) && saved.picks.length === boxes.length
      ? saved.picks.map((id) => (paletteById[id] ? id : null))
      : boxes.map(() => null),
    hints: Array.isArray(saved.hints) ? saved.hints.filter((h) => typeof h === 'string').slice(0, 3) : [],
  };
  const save = () => ctx.progress.set({ sw: state.sw, picks: state.picks, hints: state.hints });
  let busy = false;
  let solved = false;
  let completed = false;
  let openBox = -1;

  // ── markup ──
  root.innerHTML = `
    <div class="sg-hintbar bb-badge bb-badge--clickable" role="button" tabindex="0"></div>
    <p class="bb-subtitle">${CONTENT.subtitle}</p>
    <div class="bb-instructions">
      <div class="bb-rule"><span>🎯</span><span>Each sealed box hides <strong>one logic gate</strong>. Flip switches <strong>A</strong> and <strong>B</strong> and watch the LED.</span></div>
      <div class="bb-rule"><span>🧠</span><span>Click the teal <strong>?</strong> slot on a box to label the gate you think is inside.</span></div>
      <div class="bb-rule"><span>🔌</span><span><strong>NOT A</strong> / <strong>NOT B</strong> mean the other switch isn't connected to anything.</span></div>
      <div class="bb-rule"><span>🚨</span><span>You lock in <strong>all four at once</strong>. A wrong answer won't tell you which box is wrong.</span></div>
      <div class="bb-rule"><span>✅</span><span>Get all four right to open the checkpoint's Black Box.</span></div>
    </div>
    <div class="sg-hints"></div>
    <div class="sg-grid-wrap">
      <div class="sg-grid">
        ${boxes.map((b, i) => `
          <div class="sg-box" data-i="${i}">
            <span class="sg-screw tl"></span><span class="sg-screw tr"></span><span class="sg-screw bl"></span><span class="sg-screw br"></span>
            ${LID_TRACES}
            <div class="sg-box__top">
              <span class="sg-box__name">${b.name}</span>
              <span class="sg-led" aria-label="LED"></span>
            </div>
            <button class="sg-slot" type="button" data-i="${i}" aria-label="Choose the gate inside ${b.name}"></button>
            <div class="sg-switches">
              ${['A', 'B'].map((s, k) => `
                <button class="sg-switch" type="button" data-i="${i}" data-k="${k}" aria-label="Switch ${s}">
                  <span class="sg-switch__track"><span class="sg-switch__knob"></span></span>
                  <span class="sg-switch__lbl bb-mono"></span>
                </button>`).join('')}
            </div>
          </div>`).join('')}
      </div>
      <div class="bb-flash"></div>
    </div>
    <div class="sg-submit-row">
      <button class="bb-btn bb-btn--gradient sg-submit" type="button">🔒 Lock in all 4</button>
    </div>
    <div class="bb-feedback sg-feedback"></div>

    <div class="sg-modal" hidden>
      <div class="sg-modal__panel" role="dialog" aria-modal="true">
        <button class="sg-modal__close" type="button" aria-label="Close">×</button>
        <div class="bb-label sg-modal__label"></div>
        <div class="sg-modal__title">What's inside?</div>
        <div class="sg-palette">
          ${CONTENT.palette.map((g) => `
            <button class="sg-gate" type="button" data-id="${g.id}">
              ${gateSvg(g.id)}
              <span class="sg-gate__name bb-mono">${g.name}</span>
              ${g.note ? `<span class="sg-gate__note">${g.note}</span>` : ''}
            </button>`).join('')}
        </div>
        <button class="sg-clear" type="button">Clear this slot</button>
      </div>
    </div>

    <div class="sg-modal sg-confirm" hidden>
      <div class="sg-modal__panel sg-confirm__panel" role="dialog" aria-modal="true">
        <div class="sg-confirm__emoji">💡</div>
        <div class="sg-confirm__text"></div>
        <div class="sg-confirm__actions">
          <button class="bb-btn bb-btn--ghost sg-confirm__no" type="button">Cancel</button>
          <button class="bb-btn bb-btn--primary sg-confirm__yes" type="button">Buy hint</button>
        </div>
      </div>
    </div>
  `;

  const $ = (sel) => root.querySelector(sel);
  const $$ = (sel) => [...root.querySelectorAll(sel)];
  const boxEls = $$('.sg-box');
  const submitBtn = $('.sg-submit');
  const feedback = $('.sg-feedback');
  const flash = $('.bb-flash');
  const grid = $('.sg-grid');
  const modal = $('.sg-modal:not(.sg-confirm)');
  const confirmModal = $('.sg-confirm');
  const hintBar = $('.sg-hintbar');
  const hintList = $('.sg-hints');
  const on = (el, ev, fn) => el.addEventListener(ev, fn, { signal: ctx.signal });

  function setFeedback(kind, text) {
    feedback.className = 'bb-feedback sg-feedback' + (kind ? ' is-' + kind : '');
    feedback.textContent = text || '';
  }

  // ── render ──
  function renderBox(i, flare) {
    const el = boxEls[i];
    const [a, b] = state.sw[i];
    const lit = ledFor(boxes[i], a, b);
    const led = el.querySelector('.sg-led');
    const wasLit = led.classList.contains('is-on');
    led.classList.toggle('is-on', lit);
    if (flare && lit && !wasLit) {
      led.classList.remove('is-flare');
      void led.offsetWidth;
      led.classList.add('is-flare');
    }
    el.querySelectorAll('.sg-switch').forEach((sw, k) => {
      const v = state.sw[i][k];
      sw.classList.toggle('is-on', v === 1);
      sw.setAttribute('aria-pressed', String(v === 1));
      sw.querySelector('.sg-switch__lbl').textContent = `${k ? 'B' : 'A'}=${v}`;
    });
    const pick = state.picks[i];
    const slot = el.querySelector('.sg-slot');
    slot.classList.toggle('is-filled', !!pick);
    slot.innerHTML = pick
      ? `${gateSvg(pick)}<span class="sg-slot__name bb-mono">${paletteById[pick].name}</span>`
      : '<span class="sg-slot__q">?</span>';
  }
  function renderAll() { boxes.forEach((_, i) => renderBox(i, false)); renderSubmit(); renderHints(); }
  function renderSubmit() {
    submitBtn.disabled = busy || solved || state.picks.some((p) => !p);
  }
  function renderHints() {
    const n = state.hints.length;
    const costs = ctx.hintCosts || [];
    if (n >= costs.length) {
      hintBar.innerHTML = `💡 All ${costs.length} hints bought`;
      hintBar.classList.remove('bb-badge--clickable');
      hintBar.setAttribute('aria-disabled', 'true');
    } else {
      hintBar.innerHTML = `💡 Stuck? Buy hint ${n + 1} of ${costs.length} <span class="bb-mono">(−${costs[n]} pts)</span>`;
      hintBar.classList.add('bb-badge--clickable');
      hintBar.removeAttribute('aria-disabled');
    }
    hintList.innerHTML = state.hints.map((h, i) => `
      <div class="sg-hint"><span class="sg-hint__n bb-mono">HINT ${i + 1}</span><span class="sg-hint__t"></span></div>`).join('');
    hintList.querySelectorAll('.sg-hint__t').forEach((el, i) => { el.textContent = state.hints[i]; });
  }

  // ── switches ──
  boxEls.forEach((el) => {
    el.querySelectorAll('.sg-switch').forEach((sw) => on(sw, 'click', () => {
      if (solved) return;
      const i = +sw.dataset.i, k = +sw.dataset.k;
      state.sw[i][k] = state.sw[i][k] ? 0 : 1;
      renderBox(i, true);
      save();
    }));
  });

  // ── palette modal ──
  function openPalette(i) {
    if (solved || busy) return;
    openBox = i;
    $('.sg-modal__label').textContent = `Box ${boxes[i].name}`;
    modal.querySelectorAll('.sg-gate').forEach((g) => g.classList.toggle('is-selected', g.dataset.id === state.picks[i]));
    modal.hidden = false;
  }
  function closePalette() { modal.hidden = true; openBox = -1; }
  function choose(id) {
    if (openBox < 0) return;
    const i = openBox;
    state.picks[i] = id;
    closePalette();
    renderBox(i, false);
    const slot = boxEls[i].querySelector('.sg-slot');
    slot.classList.remove('is-reveal'); void slot.offsetWidth; slot.classList.add('is-reveal');
    renderSubmit();
    setFeedback(null);
    save();
  }
  $$('.sg-slot').forEach((s) => on(s, 'click', () => openPalette(+s.dataset.i)));
  modal.querySelectorAll('.sg-gate').forEach((g) => on(g, 'click', () => choose(g.dataset.id)));
  on($('.sg-clear'), 'click', () => choose(null));
  on($('.sg-modal__close'), 'click', closePalette);
  on(modal, 'click', (e) => { if (e.target === modal) closePalette(); });

  // ── hints ──
  function askHint() {
    const n = state.hints.length;
    const costs = ctx.hintCosts || [];
    if (n >= costs.length || busy) return;
    confirmModal.querySelector('.sg-confirm__text').innerHTML =
      `Spend <strong>${costs[n]} points</strong> for hint ${n + 1}?<br><span>Points are taken off your score straight away.</span>`;
    confirmModal.hidden = false;
  }
  async function buyHint() {
    const btn = confirmModal.querySelector('.sg-confirm__yes');
    btn.disabled = true;
    try {
      const r = await ctx.buyHint();
      confirmModal.hidden = true;
      if (r && r.ok && typeof r.hint === 'string') {
        state.hints.push(r.hint);
        save();
        renderHints();
        setFeedback('info', `Hint ${state.hints.length} unlocked.`);
      } else if (r && r.reason === 'no-points') {
        setFeedback('warning', "You don't have enough points for that hint.");
      } else {
        setFeedback('warning', 'No hints left for this box.');
      }
    } catch {
      confirmModal.hidden = true;
      setFeedback('warning', 'Could not buy the hint. Try again.');
    } finally {
      btn.disabled = false;
    }
  }
  on(hintBar, 'click', askHint);
  on(hintBar, 'keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); askHint(); } });
  on(confirmModal.querySelector('.sg-confirm__no'), 'click', () => { confirmModal.hidden = true; });
  on(confirmModal.querySelector('.sg-confirm__yes'), 'click', buyHint);
  on(confirmModal, 'click', (e) => { if (e.target === confirmModal) confirmModal.hidden = true; });

  on(document, 'keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!modal.hidden) closePalette();
    if (!confirmModal.hidden) confirmModal.hidden = true;
  });

  // ── submit ──
  async function submit() {
    if (busy || solved || state.picks.some((p) => !p)) return;
    busy = true;
    renderSubmit();
    setFeedback('info', 'Checking…');
    let ok = false;
    try {
      ok = await ctx.checkAnswer('gates', state.picks.join(','));
    } catch {
      ok = false;
    }
    busy = false;
    if (ok) {
      solved = true;
      renderSubmit();
      boxEls.forEach((el) => el.classList.add('is-solved'));
      setFeedback('success', '✅ All four gates identified. The boxes are open!');
      later(() => { if (!completed) { completed = true; ctx.complete(); } }, 1200);
    } else {
      renderSubmit();
      setFeedback('error', '❌ Not quite. Keep probing.');
      grid.classList.remove('is-wrong'); void grid.offsetWidth; grid.classList.add('is-wrong');
      flash.classList.remove('is-flash'); void flash.offsetWidth; flash.classList.add('is-flash');
    }
  }
  on(submitBtn, 'click', submit);

  renderAll();

  return {
    unmount() {
      timers.forEach(clearTimeout);
      timers.clear();
    },
  };
}
