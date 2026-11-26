import { CONTENT, wiringValue } from './content.js';

export const meta = {
  id: 'bb-diwali-lights',
  kind: 'blackbox',
  title: 'The Diwali Lights Box',
  answerKeys: ['wiring'],
  estimatedMinutes: 3,
};

const BULB_SVG = `<svg class="dl-bulb__svg" viewBox="0 0 60 84" aria-hidden="true">
  <circle class="dl-halo" cx="30" cy="30" r="29"/>
  <path class="dl-glass-base" d="M30 4 C15 4 6 15 6 28 C6 38 12 44 17 50 C20 54 21 57 21 60 H39 C39 57 40 54 43 50 C48 44 54 38 54 28 C54 15 45 4 30 4 Z"/>
  <path class="dl-glass" d="M30 4 C15 4 6 15 6 28 C6 38 12 44 17 50 C20 54 21 57 21 60 H39 C39 57 40 54 43 50 C48 44 54 38 54 28 C54 15 45 4 30 4 Z"/>
  <path class="dl-filament" d="M24 58 V42 L27 34 L30 40 L33 34 L36 42 V58"/>
  <path class="dl-shine" d="M17 22 C18 16 22 12 27 11"/>
  <rect class="dl-cap" x="20" y="61" width="20" height="5" rx="1.5"/>
  <rect class="dl-cap" x="21" y="67" width="18" height="5" rx="1.5"/>
  <rect class="dl-cap" x="22" y="73" width="16" height="5" rx="1.5"/>
  <path class="dl-tip" d="M25 79 H35 L32 83 H28 Z"/>
</svg>`;

// Wiring drawing (answer panel). Socket centres, index 0 = socket 1.
// Main wire: socket 1 → split A → { socket 2 | socket 3 → split C → { socket 4 | socket 5 } → D } → B → battery.
const SOCKETS = [
  { x: 75, y: 70 }, { x: 255, y: 70 }, { x: 180, y: 150 }, { x: 295, y: 150 }, { x: 295, y: 222 },
];
const WIRES = `
  <path d="M24 70 H416"/>
  <path d="M130 70 V150 H370 V70"/>
  <path d="M235 150 V222 H350 V150"/>
  <path d="M24 70 V274 H100"/><path d="M120 274 H416 V70"/>
  <circle class="dl-dot" cx="130" cy="70" r="4"/><circle class="dl-dot" cx="370" cy="70" r="4"/>
  <circle class="dl-dot" cx="235" cy="150" r="4"/><circle class="dl-dot" cx="350" cy="150" r="4"/>
  <line class="dl-cell" x1="100" y1="258" x2="100" y2="290"/><line class="dl-cell dl-cell--short" x1="120" y1="265" x2="120" y2="283"/>
  <text class="dl-term" x="86" y="260">+</text><text class="dl-term" x="134" y="260">−</text>
  <text class="dl-batt" x="110" y="306">BATTERY</text>`;

const LID_TRACES = `<svg class="lid-traces" viewBox="0 0 200 160" preserveAspectRatio="none" aria-hidden="true">
  <path d="M0 30 H50 L70 50 H120 L135 35 H200"/><path d="M0 130 H40 L60 110 H110 L130 130 H200"/>
  <path d="M90 0 V20 L100 30"/><path d="M160 160 V140 L150 130"/>
  <circle cx="70" cy="50" r="3"/><circle cx="120" cy="50" r="3"/><circle cx="60" cy="110" r="3"/><circle cx="150" cy="130" r="3"/>
</svg>`;

export function mount(root, ctx) {
  const P = 'game-bb-diwali-lights';
  root.classList.add(P);
  const bulbs = CONTENT.bulbs;
  const byId = Object.fromEntries(bulbs.map((b) => [b.id, b]));
  const timers = new Set();
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };

  // ── state (restored from ctx.progress) ──
  const saved = ctx.progress.get() || {};
  const place = Array.isArray(saved.place) && saved.place.length === 5
    ? saved.place.map((id) => (byId[id] ? id : null))
    : [null, null, null, null, null];
  // a bulb may sit in one socket only
  place.forEach((id, i) => { if (id && place.indexOf(id) !== i) place[i] = null; });
  const state = {
    out: byId[saved.out] ? saved.out : null,
    place,
    hints: Array.isArray(saved.hints) ? saved.hints.filter((h) => typeof h === 'string').slice(0, 3) : [],
  };
  const save = () => ctx.progress.set({ out: state.out, place: state.place, hints: state.hints });
  let sel = null; // { chip: id } | { sock: i }
  let busy = false;
  let solved = false;
  let completed = false;

  // ── markup ──
  root.innerHTML = `
    <div class="dl-hintbar bb-badge bb-badge--clickable" role="button" tabindex="0"></div>
    <p class="bb-subtitle">${CONTENT.subtitle}</p>
    <div class="bb-instructions">
      <div class="bb-rule"><span>🪔</span><span>The lid is sealed, but you can <strong>unscrew any bulb</strong>. Click it again to screw it back in. Only one bulb can be out at a time.</span></div>
      <div class="bb-rule"><span>🔍</span><span>Watch which bulbs <strong>go dark</strong>, and which get <strong>brighter</strong>, when one is removed.</span></div>
      <div class="bb-rule"><span>🧩</span><span>Put each bulb in the right socket of the wiring drawing: pick a bulb below the drawing, then click a socket.</span></div>
      <div class="bb-rule"><span>🚨</span><span>You switch on <strong>all five at once</strong>. A wrong answer won't tell you which socket is wrong.</span></div>
    </div>
    <div class="dl-hints"></div>

    <div class="dl-layout">
      <div class="dl-box-wrap">
        <div class="bb-label dl-panel-label">The sealed box</div>
        <div class="dl-box">
          <span class="dl-screw tl"></span><span class="dl-screw tr"></span><span class="dl-screw bl"></span><span class="dl-screw br"></span>
          ${LID_TRACES}
          <div class="dl-bulbs">
            ${bulbs.map((b) => `
              <button class="dl-bulb" type="button" data-id="${b.id}" style="--c:${b.color}" aria-label="${b.name} bulb">
                <span class="dl-bulb__art">${BULB_SVG}</span>
                <span class="dl-bulb__name bb-mono">${b.name.toUpperCase()}</span>
              </button>`).join('')}
          </div>
          <div class="dl-status bb-mono"></div>
        </div>
      </div>

      <div class="dl-answer">
        <div class="bb-label dl-panel-label dl-panel-label--teal">The wiring drawing</div>
        <div class="dl-diagram-wrap">
          <svg class="dl-diagram" viewBox="0 0 440 312" role="group" aria-label="Wiring drawing with 5 sockets">
            <g class="dl-wires">${WIRES}</g>
            ${SOCKETS.map((s, i) => `
              <g class="dl-sock" data-s="${i}" tabindex="0" role="button" aria-label="Socket ${i + 1}">
                <circle class="dl-sock__ring" cx="${s.x}" cy="${s.y}" r="22"/>
                <circle class="dl-sock__fill" cx="${s.x}" cy="${s.y}" r="15"/>
                <text class="dl-sock__num" x="${s.x}" y="${s.y + 5}">${i + 1}</text>
                <text class="dl-sock__name" x="${s.x}" y="${s.y + 38}"></text>
              </g>`).join('')}
          </svg>
          <div class="bb-flash"></div>
        </div>
        <div class="dl-tray">
          ${bulbs.map((b) => `
            <button class="dl-chip bb-mono" type="button" data-id="${b.id}" style="--c:${b.color}">
              <span class="dl-chip__dot"></span>${b.name.toUpperCase()}
            </button>`).join('')}
        </div>
        <div class="dl-help bb-mono"></div>
      </div>
    </div>

    <div class="dl-submit-row">
      <button class="bb-btn bb-btn--gradient dl-submit" type="button">⚡ Switch it on</button>
    </div>
    <div class="bb-feedback dl-feedback"></div>

    <div class="dl-modal" hidden>
      <div class="dl-modal__panel" role="dialog" aria-modal="true">
        <div class="dl-modal__emoji">💡</div>
        <div class="dl-modal__text"></div>
        <div class="dl-modal__actions">
          <button class="bb-btn bb-btn--ghost dl-modal__no" type="button">Cancel</button>
          <button class="bb-btn bb-btn--primary dl-modal__yes" type="button">Buy hint</button>
        </div>
      </div>
    </div>
  `;

  const $ = (s) => root.querySelector(s);
  const $$ = (s) => [...root.querySelectorAll(s)];
  const on = (el, ev, fn) => el.addEventListener(ev, fn, { signal: ctx.signal });
  const bulbEls = $$('.dl-bulb');
  const sockEls = $$('.dl-sock');
  const chipEls = $$('.dl-chip');
  const submitBtn = $('.dl-submit');
  const feedback = $('.dl-feedback');
  const flash = $('.bb-flash');
  const diagram = $('.dl-diagram-wrap');
  const statusEl = $('.dl-status');
  const tipEl = $('.dl-help');
  const hintBar = $('.dl-hintbar');
  const hintList = $('.dl-hints');
  const modal = $('.dl-modal');

  function setFeedback(kind, text) {
    feedback.className = 'bb-feedback dl-feedback' + (kind ? ' is-' + kind : '');
    feedback.textContent = text || '';
  }
  const restart = (el, cls) => { el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls); };

  // ── render ──
  function renderBox() {
    const glow = CONTENT.glow[state.out || ''];
    bulbEls.forEach((el) => {
      const id = el.dataset.id;
      el.dataset.lv = String(solved ? 3 : glow[id]);
      const out = !solved && state.out === id;
      el.classList.toggle('is-out', out);
      el.setAttribute('aria-pressed', String(out));
    });
    statusEl.textContent = solved ? 'ALL LIT' : state.out ? `${byId[state.out].name.toUpperCase()} UNSCREWED` : 'ALL BULBS SCREWED IN';
  }
  function renderAnswer() {
    sockEls.forEach((g, i) => {
      const id = state.place[i];
      g.classList.toggle('is-filled', !!id);
      g.classList.toggle('is-selected', !!sel && sel.sock === i);
      g.style.setProperty('--c', id ? byId[id].color : 'transparent');
      g.querySelector('.dl-sock__name').textContent = id ? byId[id].name.toUpperCase() : '';
      g.setAttribute('aria-label', `Socket ${i + 1}${id ? ': ' + byId[id].name : ', empty'}`);
    });
    chipEls.forEach((c) => {
      c.classList.toggle('is-used', state.place.includes(c.dataset.id));
      c.classList.toggle('is-selected', !!sel && sel.chip === c.dataset.id);
    });
    tipEl.textContent = solved ? ''
      : sel && sel.chip ? `Now click a socket for ${byId[sel.chip].name.toUpperCase()}`
      : sel && sel.sock != null ? `Now pick a bulb for socket ${sel.sock + 1}`
      : 'Pick a bulb, then a socket. Click a filled socket to empty it.';
    submitBtn.disabled = busy || solved || state.place.some((p) => !p);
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
    hintList.innerHTML = state.hints.map((_, i) => `
      <div class="dl-hint"><span class="dl-hint__n bb-mono">HINT ${i + 1}</span><span class="dl-hint__t"></span></div>`).join('');
    hintList.querySelectorAll('.dl-hint__t').forEach((el, i) => { el.textContent = state.hints[i]; });
  }

  // ── the box: unscrew / screw back ──
  bulbEls.forEach((el) => on(el, 'click', () => {
    if (solved) return;
    const id = el.dataset.id;
    const prev = state.out;
    state.out = prev === id ? null : id;
    renderBox();
    const twist = (b, cls) => { b.classList.remove('is-twist-out', 'is-twist-in'); restart(b, cls); };
    if (prev && prev !== id) twist(bulbEls.find((b) => b.dataset.id === prev), 'is-twist-in');
    twist(el, state.out === id ? 'is-twist-out' : 'is-twist-in');
    save();
  }));

  // ── the drawing: place bulbs ──
  function put(i, id) {
    const prev = state.place.indexOf(id);
    if (prev >= 0) state.place[prev] = null;
    state.place[i] = id;
    sel = null;
    restart(sockEls[i], 'is-pop');
    setFeedback(null);
    save();
    renderAnswer();
  }
  function clickSocket(i) {
    if (solved || busy) return;
    if (sel && sel.chip) return put(i, sel.chip);
    if (state.place[i]) { state.place[i] = null; sel = null; save(); }
    else sel = sel && sel.sock === i ? null : { sock: i };
    renderAnswer();
  }
  function clickChip(id) {
    if (solved || busy) return;
    if (sel && sel.sock != null) return put(sel.sock, id);
    sel = sel && sel.chip === id ? null : { chip: id };
    renderAnswer();
  }
  sockEls.forEach((g, i) => {
    on(g, 'click', () => clickSocket(i));
    on(g, 'keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); clickSocket(i); } });
  });
  chipEls.forEach((c) => on(c, 'click', () => clickChip(c.dataset.id)));

  // ── hints ──
  function askHint() {
    const n = state.hints.length;
    const costs = ctx.hintCosts || [];
    if (n >= costs.length || busy) return;
    modal.querySelector('.dl-modal__text').innerHTML =
      `Spend <strong>${costs[n]} points</strong> for hint ${n + 1}?<br><span>Points are taken off your score straight away.</span>`;
    modal.hidden = false;
  }
  async function buyHint() {
    const btn = modal.querySelector('.dl-modal__yes');
    btn.disabled = true;
    try {
      const r = await ctx.buyHint();
      modal.hidden = true;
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
      modal.hidden = true;
      setFeedback('warning', 'Could not buy the hint. Try again.');
    } finally {
      btn.disabled = false;
    }
  }
  on(hintBar, 'click', askHint);
  on(hintBar, 'keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); askHint(); } });
  on(modal.querySelector('.dl-modal__no'), 'click', () => { modal.hidden = true; });
  on(modal.querySelector('.dl-modal__yes'), 'click', buyHint);
  on(modal, 'click', (e) => { if (e.target === modal) modal.hidden = true; });
  on(document, 'keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!modal.hidden) modal.hidden = true;
    else if (sel) { sel = null; renderAnswer(); }
  });

  // ── submit ──
  async function submit() {
    if (busy || solved || state.place.some((p) => !p)) return;
    busy = true;
    sel = null;
    renderAnswer();
    setFeedback('info', 'Checking…');
    let ok = false;
    try {
      ok = await ctx.checkAnswer('wiring', wiringValue(state.place));
    } catch {
      ok = false;
    }
    busy = false;
    if (ok) {
      solved = true;
      state.out = null;
      renderBox();
      renderAnswer();
      root.classList.add('is-solved');
      [...bulbEls, ...sockEls].forEach((el, k) => {
        el.style.setProperty('--wave-delay', `${(k % 5) * 110}ms`);
        restart(el, 'is-wave');
      });
      setFeedback('success', '✅ Every bulb is in the right socket. Happy Diwali!');
      later(() => { if (!completed) { completed = true; ctx.complete(); } }, 500);
    } else {
      renderAnswer();
      setFeedback('error', '❌ Not quite. Keep unscrewing.');
      restart(diagram, 'is-wrong');
      restart(flash, 'is-flash');
    }
  }
  on(submitBtn, 'click', submit);

  renderBox();
  renderAnswer();
  renderHints();

  return {
    unmount() {
      timers.forEach(clearTimeout);
      timers.clear();
    },
  };
}
