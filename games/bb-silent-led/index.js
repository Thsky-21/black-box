import { CONTENT, bridgeDelta, formatVolts, ledState } from './content.js';

export const meta = {
  id: 'bb-silent-led',
  kind: 'blackbox',
  title: 'The Silent LED',
  answerKeys: ['rx'],
  estimatedMinutes: 7,
};

// Drawing geometry (SVG viewBox 0 0 380 430).
const X_SRC = 40;
const X_L = 130; // left arm: R1 over R3
const X_R = 310; // right arm: R2 over Rx
const Y_TOP = 50;
const Y_BOT = 400;
const Y_MID = 210; // nodes A and B
const X_LED = 220;
const DIAL_LABELS = ['×1000', '×100', '×10', '×1'];
const MODES = ['dcv', 'ohm'];

function resistorSvg(id, x, y1, y2) {
  const r = CONTENT.resistors[id];
  const top = y1 + 8;
  const h = y2 - y1 - 16;
  const bandY = [0.2, 0.36, 0.52, 0.78].map((f) => top + h * f);
  return `
    <rect class="sl-pad" x="${x - 6}" y="${y1 - 6}" width="12" height="12" rx="2" />
    <rect class="sl-pad" x="${x - 6}" y="${y2 - 6}" width="12" height="12" rx="2" />
    <g class="sl-res" data-part="${id}" tabindex="0" role="button" aria-label="Resistor ${id}">
      <rect class="sl-res__hit" x="${x - 26}" y="${y1 - 4}" width="52" height="${y2 - y1 + 8}" />
      <line class="sl-res__lead" x1="${x}" y1="${y1}" x2="${x}" y2="${y2}" />
      <rect class="sl-res__body" x="${x - 11}" y="${top}" width="22" height="${h}" rx="9" />
      ${r.bands.map((b, i) => `<rect class="sl-band sl-band--${b}" x="${x - 11}" y="${bandY[i] - 2.5}" width="22" height="5" />`).join('')}
      <rect class="sl-res__shine" x="${x - 8}" y="${top + 4}" width="4" height="${h - 8}" rx="2" />
    </g>`;
}

export function mount(root, ctx) {
  const costs = Array.isArray(ctx.hintCosts) ? ctx.hintCosts : [];
  const maxHints = costs.length || 3;
  const saved = (ctx.progress.get && ctx.progress.get()) || {};

  const digitOk = (d) => Number.isInteger(d) && d >= 0 && d <= 9;
  const state = {
    digits: Array.isArray(saved.digits) && saved.digits.length === 4 && saved.digits.every(digitOk) ? saved.digits.slice() : [0, 0, 0, 0],
    power: saved.power !== false,
    mode: MODES.includes(saved.mode) ? saved.mode : 'dcv',
    pulled: { R1: saved.pulled?.R1 === true, R2: saved.pulled?.R2 === true },
    probe: saved.probe === 'R1' || saved.probe === 'R2' ? saved.probe : null, // resistor on the Ω probes
    draft: typeof saved.draft === 'string' ? saved.draft.slice(0, 20) : '',
    unit: saved.unit === 'k' ? 'k' : 'o',
    hints: Array.isArray(saved.hints) ? saved.hints.filter((h) => typeof h === 'string') : [],
    solved: saved.solved === true,
    shown: typeof saved.shown === 'string' ? saved.shown.slice(0, 20) : '',
    completed: saved.completed === true,
  };
  if (state.probe && !state.pulled[state.probe]) state.probe = null;
  let ohmMsg = null; // transient: 'live' | 'sealed' | null

  const timers = new Set();
  let dead = false;
  let checking = false;
  let buying = false;
  const later = (fn, ms) => {
    const id = setTimeout(() => { timers.delete(id); if (!dead) fn(); }, ms);
    timers.add(id);
  };
  ctx.signal.addEventListener('abort', () => { dead = true; }, { once: true });

  const save = () => ctx.progress.set({
    digits: state.digits, power: state.power, mode: state.mode, pulled: state.pulled, probe: state.probe,
    draft: state.draft, unit: state.unit, hints: state.hints, solved: state.solved, shown: state.shown,
    completed: state.completed,
  });

  const r3 = () => state.digits.reduce((s, d, i) => s + d * CONTENT.dials[i], 0);
  const live = () => state.power && !state.pulled.R1 && !state.pulled.R2;

  // ── markup ──────────────────────────────────────────────
  root.classList.add('game-bb-silent-led');
  root.innerHTML = `
    <div class="bb-badge bb-badge--clickable sl-hintbtn" role="button" tabindex="0"></div>
    <p class="bb-subtitle">A resistor is sealed in epoxy. You can't touch it, you can't measure it. Balance the bridge and it will tell you its value.</p>
    <div class="bb-instructions">
      <div class="bb-rule"><span>🎯</span><span>Find the value of the sealed resistor <strong>Rx</strong>.</span></div>
      <div class="bb-rule"><span>⚖️</span><span>A bridge is <strong>balanced</strong> when no current flows through the middle.</span></div>
      <div class="bb-rule"><span>💡</span><span>The <strong>LED</strong> is your rough guide. 🔬 The <strong>multimeter</strong> is your precise one.</span></div>
      <div class="bb-rule"><span>🔌</span><span>To measure a resistor, it has to be <strong>out of a live circuit</strong>.</span></div>
    </div>
    <div class="sl-hints"></div>

    <div class="sl-bench">
      <div class="sl-pcb">
        <div class="sl-pcb__head">
          <span class="bb-label">Bridge board · WB-01</span>
          <button type="button" class="sl-power" role="switch" aria-label="Power switch">
            <span class="sl-power__track"><span class="sl-power__knob"></span></span>
            <span class="sl-power__txt bb-mono"></span>
          </button>
        </div>
        <svg class="sl-svg" viewBox="0 0 380 430" aria-label="Wheatstone bridge: R1 and R3 on the left, R2 and the sealed Rx on the right, an LED across the middle">
          <defs>
            <pattern id="sl-grid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M20 0H0V20" class="sl-grid" />
            </pattern>
          </defs>
          <rect x="0" y="0" width="380" height="430" rx="14" fill="url(#sl-grid)" class="sl-board" />
          <g class="sl-deco">
            <path d="M8 120 H24 V150" /><circle cx="24" cy="150" r="2.5" />
            <path d="M372 80 H352 V110" /><circle cx="352" cy="110" r="2.5" />
            <path d="M200 424 V412 H240" /><circle cx="240" cy="412" r="2.5" />
            <path d="M190 12 H230 V26" /><circle cx="230" cy="26" r="2.5" />
          </g>

          <g class="sl-wires">
            <path d="M${X_SRC} ${Y_TOP} H${X_R}" />
            <path d="M${X_SRC} ${Y_BOT} H${X_R}" />
            <path d="M${X_SRC} ${Y_TOP} V190" /><path d="M${X_SRC} 240 V${Y_BOT}" />
            <path d="M${X_L} ${Y_TOP} V80" /><path d="M${X_L} 160 V250" /><path d="M${X_L} 340 V${Y_BOT}" />
            <path d="M${X_R} ${Y_TOP} V80" /><path d="M${X_R} 160 V250" /><path d="M${X_R} 340 V${Y_BOT}" />
          </g>
          <g class="sl-wires sl-wires--mid">
            <path d="M${X_L} ${Y_MID} H${X_LED - 18}" /><path d="M${X_LED + 18} ${Y_MID} H${X_R}" />
          </g>
          <g class="sl-dots">
            <circle cx="${X_L}" cy="${Y_TOP}" r="4" /><circle cx="${X_L}" cy="${Y_BOT}" r="4" />
            <circle cx="${X_L}" cy="${Y_MID}" r="5" /><circle cx="${X_R}" cy="${Y_MID}" r="5" />
          </g>

          <g class="sl-src">
            <line class="sl-src__long" x1="${X_SRC - 18}" y1="196" x2="${X_SRC + 18}" y2="196" />
            <line class="sl-src__short" x1="${X_SRC - 10}" y1="206" x2="${X_SRC + 10}" y2="206" />
            <line class="sl-src__long" x1="${X_SRC - 18}" y1="224" x2="${X_SRC + 18}" y2="224" />
            <line class="sl-src__short" x1="${X_SRC - 10}" y1="234" x2="${X_SRC + 10}" y2="234" />
            <text class="sl-silk" x="${X_SRC + 24}" y="192">+</text>
            <text class="sl-silk sl-silk--v" x="${X_SRC + 24}" y="219">10 V</text>
          </g>
          <text class="sl-silk" x="${X_SRC + 6}" y="${Y_BOT + 20}">GND</text>

          <text class="sl-silk sl-silk--ref" x="${X_L - 32}" y="124">R1</text>
          <text class="sl-silk sl-silk--ref" x="${X_R - 32}" y="124">R2</text>
          <text class="sl-silk sl-silk--ref" x="${X_L - 32}" y="292">R3</text>
          <text class="sl-silk sl-silk--ref" x="${X_R - 34}" y="366">Rx</text>
          <text class="sl-node" x="${X_L - 20}" y="${Y_MID + 22}">A</text>
          <text class="sl-node" x="${X_R + 12}" y="${Y_MID + 22}">B</text>

          ${resistorSvg('R1', X_L, 80, 160)}
          ${resistorSvg('R2', X_R, 80, 160)}

          <g class="sl-r3">
            <rect class="sl-r3__body" x="${X_L - 13}" y="258" width="26" height="74" rx="5" />
            <path class="sl-r3__arrow" d="M${X_L - 20} 322 L${X_L + 18} 268" />
            <path class="sl-r3__head" d="M${X_L + 18} 268 l-9 2 l5 5 z" />
            <text class="sl-r3__val" x="${X_L + 20}" y="350"></text>
          </g>

          <g class="sl-rx" data-part="Rx" tabindex="0" role="button" aria-label="Sealed resistor Rx">
            <rect class="sl-rx__hit" x="${X_R - 26}" y="244" width="52" height="102" />
            <g class="sl-rx__half sl-rx__half--top">
              <path class="sl-rx__body" d="M${X_R - 15} 295 V262 a15 15 0 0 1 30 0 V291 l-6 -4 l-6 5 l-6 -4 l-6 5 z" />
            </g>
            <g class="sl-rx__half sl-rx__half--bot">
              <path class="sl-rx__body" d="M${X_R - 15} 296 l6 -4 l6 5 l6 -4 l6 5 l6 -4 V323 a15 15 0 0 1 -30 0 z" />
            </g>
            <g class="sl-rx__face">
              <rect class="sl-rx__lock" x="${X_R - 6}" y="268" width="12" height="9" rx="2" />
              <path class="sl-rx__shackle" d="M${X_R - 4} 268 v-3 a4 4 0 0 1 8 0 v3" />
              <text class="sl-rx__txt" transform="translate(${X_R + 4} 314) rotate(-90)">SEALED</text>
            </g>
            <g class="sl-rx__reveal">
              <rect x="${X_R - 44}" y="282" width="88" height="28" rx="14" />
              <text class="sl-rx__reveal-txt" x="${X_R}" y="301"></text>
            </g>
          </g>

          <g class="sl-led">
            <circle class="sl-led__halo" cx="${X_LED}" cy="${Y_MID}" r="30" />
            <circle class="sl-led__rim" cx="${X_LED}" cy="${Y_MID}" r="18" />
            <circle class="sl-led__lens" cx="${X_LED}" cy="${Y_MID}" r="13" />
            <circle class="sl-led__spec" cx="${X_LED - 5}" cy="${Y_MID - 5}" r="3.5" />
          </g>
          <text class="sl-silk" x="${X_LED}" y="${Y_MID - 28}" text-anchor="middle">LED1 · R/G</text>
        </svg>
        <div class="bb-hidden-hint sl-egg">R1·Rx = R2·R3</div>

        <div class="sl-dials">
          <div class="sl-dials__head"><span class="bb-label">R3 · decade box</span><span class="sl-dials__total bb-mono"></span></div>
          <div class="sl-dials__row">
            ${DIAL_LABELS.map((l, i) => `
              <div class="sl-dial" data-i="${i}">
                <button type="button" class="sl-knob" aria-label="R3 dial ${l}"><span class="sl-knob__ptr"></span></button>
                <div class="sl-dial__digit bb-mono"></div>
                <div class="sl-dial__btns">
                  <button type="button" class="sl-step" data-d="-1" aria-label="Turn ${l} down">−</button>
                  <button type="button" class="sl-step" data-d="1" aria-label="Turn ${l} up">+</button>
                </div>
                <div class="sl-dial__lbl bb-mono">${l}</div>
              </div>`).join('')}
          </div>
        </div>
      </div>

      <div class="sl-meter">
        <div class="sl-meter__top"><span class="bb-label">Multimeter · DMM-4</span><span class="sl-meter__dot"></span></div>
        <div class="sl-lcd">
          <div class="sl-lcd__main"><span class="sl-lcd__val"></span><span class="sl-lcd__unit"></span></div>
          <div class="sl-lcd__sub"></div>
        </div>
        <div class="sl-modes">
          <button type="button" class="sl-mode" data-mode="dcv">DC V (A–B)</button>
          <button type="button" class="sl-mode" data-mode="ohm">Ω</button>
        </div>
        <div class="sl-meter__note"></div>
      </div>
    </div>

    <div class="sl-answer">
      <div class="sl-answer__glow"></div>
      <div class="bb-label sl-answer__lbl">Your verdict · what is Rx?</div>
      <div class="sl-answer__row">
        <input class="bb-input sl-input" type="number" inputmode="decimal" step="any" min="0" placeholder="Value" aria-label="Rx value" />
        <select class="bb-input sl-unit" aria-label="Unit">
          <option value="o">Ω</option>
          <option value="k">kΩ</option>
        </select>
        <button type="button" class="bb-btn bb-btn--gradient sl-submit">Unseal</button>
      </div>
      <div class="bb-flash"></div>
    </div>
    <div class="bb-feedback"></div>

    <div class="sl-modal" hidden>
      <div class="sl-modal__panel" role="dialog" aria-modal="true">
        <button type="button" class="sl-modal__x" aria-label="Close">×</button>
        <div class="sl-modal__emoji">💡</div>
        <h3 class="sl-modal__title"></h3>
        <p class="sl-modal__text"></p>
        <div class="sl-modal__btns">
          <button type="button" class="bb-btn bb-btn--ghost sl-modal__cancel">Cancel</button>
          <button type="button" class="bb-btn bb-btn--primary sl-modal__ok"></button>
        </div>
      </div>
    </div>`;

  const $ = (s) => root.querySelector(s);
  const svg = $('.sl-svg');
  const led = $('.sl-led');
  const rx = $('.sl-rx');
  const r3Val = $('.sl-r3__val');
  const dialsTotal = $('.sl-dials__total');
  const powerBtn = $('.sl-power');
  const powerTxt = $('.sl-power__txt');
  const lcd = $('.sl-lcd');
  const lcdVal = $('.sl-lcd__val');
  const lcdUnit = $('.sl-lcd__unit');
  const lcdSub = $('.sl-lcd__sub');
  const meterNote = $('.sl-meter__note');
  const answer = $('.sl-answer');
  const input = $('.sl-input');
  const unitSel = $('.sl-unit');
  const submitBtn = $('.sl-submit');
  const flash = answer.querySelector('.bb-flash');
  const revealTxt = $('.sl-rx__reveal-txt');
  const fb = $('.bb-feedback');
  const hintBtn = $('.sl-hintbtn');
  const hintsBox = $('.sl-hints');
  const modal = $('.sl-modal');
  const modalTitle = $('.sl-modal__title');
  const modalText = $('.sl-modal__text');
  const modalOk = $('.sl-modal__ok');
  const on = (el, ev, fn, opts) => el.addEventListener(ev, fn, { signal: ctx.signal, ...opts });

  const replay = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  function setFb(kind, text) {
    fb.className = 'bb-feedback' + (kind ? ' is-' + kind : '');
    fb.textContent = text || '';
  }

  // ── bridge, LED and meter ───────────────────────────────
  function render() {
    const total = r3();
    const isLive = live();
    const dv = bridgeDelta(total, isLive);
    const l = ledState(dv);

    const totalTxt = String(total).padStart(4, '0');
    dialsTotal.textContent = `${totalTxt} Ω`;
    r3Val.textContent = `${totalTxt} Ω`;
    root.querySelectorAll('.sl-dial').forEach((el, i) => {
      const d = state.digits[i];
      el.querySelector('.sl-dial__digit').textContent = String(d);
      el.querySelector('.sl-knob__ptr').style.transform = `rotate(${d * 36}deg)`;
    });

    svg.classList.toggle('is-live', isLive);
    svg.classList.toggle('is-off', !state.power);
    for (const id of ['R1', 'R2']) {
      const g = svg.querySelector(`.sl-res[data-part="${id}"]`);
      g.classList.toggle('is-pulled', state.pulled[id]);
      g.classList.toggle('is-probed', state.mode === 'ohm' && state.probe === id && !state.power);
    }

    led.classList.toggle('is-red', !state.solved && l.color === 'red');
    led.classList.toggle('is-green', !state.solved && l.color === 'green');
    led.classList.toggle('is-solved', state.solved);
    led.style.setProperty('--sl-b', state.solved ? '1' : l.color ? String(0.1 + 0.9 * l.level) : '0');

    powerBtn.classList.toggle('is-on', state.power);
    powerBtn.setAttribute('aria-checked', state.power ? 'true' : 'false');
    powerTxt.textContent = state.power ? 'ON' : 'OFF';

    root.querySelectorAll('.sl-mode').forEach((b) => b.classList.toggle('is-active', b.dataset.mode === state.mode));

    lcd.classList.remove('is-warn');
    if (state.mode === 'dcv') {
      lcdVal.textContent = formatVolts(dv);
      lcdUnit.textContent = 'V';
      lcdSub.textContent = !state.power ? 'POWER OFF' : isLive ? 'V(A) − V(B)' : 'BRIDGE OPEN · PART REMOVED';
      meterNote.textContent = 'Probes on nodes A (red) and B (black).';
    } else if (state.power) {
      lcd.classList.add('is-warn');
      lcdVal.textContent = '⚠ LIVE CIRCUIT';
      lcdUnit.textContent = '';
      lcdSub.textContent = 'SWITCH POWER OFF FIRST';
      meterNote.textContent = 'Ω mode needs a dead circuit.';
    } else if (ohmMsg === 'sealed') {
      lcd.classList.add('is-warn');
      lcdVal.textContent = "Can't reach";
      lcdUnit.textContent = '';
      lcdSub.textContent = 'Rx IS SEALED';
      meterNote.textContent = 'The epoxy covers both leads.';
    } else if (state.probe) {
      lcdVal.textContent = (CONTENT.resistors[state.probe].ohms / 1000).toFixed(3);
      lcdUnit.textContent = 'kΩ';
      lcdSub.textContent = `${state.probe} · OUT OF CIRCUIT`;
      meterNote.textContent = `Click ${state.probe} again to plug it back in.`;
    } else {
      lcdVal.textContent = '- - - -';
      lcdUnit.textContent = 'Ω';
      lcdSub.textContent = 'NO PART ON PROBES';
      meterNote.textContent = 'Click R1 or R2 to pull it out and measure it.';
    }
  }

  function setDigit(i, delta) {
    if (state.solved) return;
    state.digits[i] = (state.digits[i] + delta + 10) % 10;
    save();
    render();
  }

  root.querySelectorAll('.sl-dial').forEach((el) => {
    const i = Number(el.dataset.i);
    const knob = el.querySelector('.sl-knob');
    on(knob, 'click', (e) => setDigit(i, e.shiftKey ? -1 : 1));
    on(knob, 'keydown', (e) => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); setDigit(i, 1); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); setDigit(i, -1); }
    });
    on(el, 'wheel', (e) => {
      e.preventDefault();
      if (e.deltaY !== 0) setDigit(i, e.deltaY < 0 ? 1 : -1);
    }, { passive: false });
    el.querySelectorAll('.sl-step').forEach((b) => on(b, 'click', () => setDigit(i, Number(b.dataset.d))));
  });

  on(powerBtn, 'click', () => {
    if (state.solved) return;
    state.power = !state.power;
    ohmMsg = null;
    save();
    render();
  });

  root.querySelectorAll('.sl-mode').forEach((b) => on(b, 'click', () => {
    state.mode = b.dataset.mode;
    ohmMsg = null;
    save();
    render();
  }));

  function onResistor(id) {
    if (state.solved) return;
    ohmMsg = null;
    if (state.power) {
      setFb('warning', '⚠ LIVE CIRCUIT: switch power OFF first.');
      if (state.mode === 'ohm') replay(lcd, 'is-blink');
      render();
      return;
    }
    if (state.pulled[id]) {
      state.pulled[id] = false;
      if (state.probe === id) state.probe = state.pulled.R1 ? 'R1' : state.pulled.R2 ? 'R2' : null;
      setFb('info', `${id} plugged back in.`);
    } else {
      state.pulled[id] = true;
      state.probe = id;
      setFb('info', state.mode === 'ohm' ? `${id} pulled out and clipped to the meter.` : `${id} pulled out. Switch the meter to Ω to measure it.`);
    }
    save();
    render();
  }

  function onRx() {
    replay(rx, 'is-shake');
    if (state.solved) return;
    if (state.mode === 'ohm' && state.power) {
      setFb('warning', '⚠ LIVE CIRCUIT: switch power OFF first.');
      ohmMsg = null;
    } else if (state.mode === 'ohm') {
      ohmMsg = 'sealed';
      setFb('warning', "🔒 Can't reach, sealed.");
    } else {
      setFb('warning', '🔒 Sealed in epoxy.');
    }
    render();
  }

  on(svg, 'click', (e) => {
    const part = e.target.closest('[data-part]');
    if (!part) return;
    if (part.dataset.part === 'Rx') onRx();
    else onResistor(part.dataset.part);
  });
  on(svg, 'keydown', (e) => {
    const part = e.target.closest('[data-part]');
    if (!part || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    if (part.dataset.part === 'Rx') onRx(); else onResistor(part.dataset.part);
  });

  // ── answer ──────────────────────────────────────────────
  /** Whole ohms as a string, or null when the input is not a usable resistance. */
  function toOhms() {
    let raw = String(input.value || '').trim();
    if (state.unit === 'k') raw = raw.replace(',', '.');
    else raw = raw.replace(/,/g, '');
    const n = Number(raw);
    if (!raw || !Number.isFinite(n) || n <= 0) return null;
    const ohms = Math.round(n * (state.unit === 'k' ? 1000 : 1));
    if (ohms <= 0 || ohms > 1e9) return null;
    return String(ohms);
  }

  function updateAnswer() {
    input.disabled = state.solved || checking;
    unitSel.disabled = state.solved || checking;
    submitBtn.disabled = state.solved || checking;
  }

  function callComplete() {
    if (state.completed) return;
    state.completed = true;
    save();
    ctx.complete();
  }

  function showSolved() {
    rx.classList.add('is-open');
    revealTxt.textContent = `${state.shown} Ω`;
    answer.classList.add('is-solved');
    input.classList.add('is-correct');
    submitBtn.textContent = '✓ Unsealed';
    hintBtn.hidden = true;
    setFb('success', `✅ Unsealed! Rx = ${state.shown} Ω. The bridge told you everything.`);
    updateAnswer();
    render();
  }

  async function submit() {
    if (checking || state.solved) return;
    const value = toOhms();
    if (value == null) {
      setFb('warning', 'Enter a resistance value first.');
      replay(input, 'is-wrong');
      return;
    }
    checking = true;
    updateAnswer();
    submitBtn.textContent = 'Checking…';
    let ok = false;
    try { ok = await ctx.checkAnswer('rx', value); } catch { ok = false; }
    if (dead) return;
    checking = false;
    if (ok) {
      state.solved = true;
      state.shown = value;
      save();
      showSolved();
      later(callComplete, 1400);
    } else {
      submitBtn.textContent = 'Unseal';
      replay(answer, 'is-wrong');
      replay(input, 'is-wrong');
      replay(flash, 'is-flash');
      setFb('error', 'Not quite. The epoxy holds. Check your balance and your sums.');
      updateAnswer();
    }
  }

  on(submitBtn, 'click', submit);
  on(input, 'keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
  on(input, 'input', () => {
    input.classList.remove('is-wrong');
    state.draft = String(input.value || '').slice(0, 20);
    save();
  });
  on(unitSel, 'change', () => { state.unit = unitSel.value === 'k' ? 'k' : 'o'; save(); });

  // ── hints ───────────────────────────────────────────────
  function renderHints() {
    hintsBox.innerHTML = state.hints.map((h, i) => `
      <div class="sl-hint"><span class="sl-hint__tag bb-mono">HINT ${i + 1}${costs[i] != null ? ` · −${costs[i]}` : ''}</span>
      <span class="sl-hint__txt"></span></div>`).join('');
    hintsBox.querySelectorAll('.sl-hint__txt').forEach((el, i) => { el.textContent = state.hints[i]; });
    const n = state.hints.length + 1;
    if (state.solved || n > maxHints) {
      hintBtn.hidden = true;
    } else {
      hintBtn.hidden = false;
      const c = costs[n - 1];
      hintBtn.textContent = `💡 Stuck? Buy hint ${n} of ${maxHints}${c != null ? ` · −${c} points` : ''}`;
    }
  }

  function openModal() {
    const n = state.hints.length + 1;
    if (state.solved || n > maxHints) return;
    const c = costs[n - 1];
    modalTitle.textContent = `Buy hint ${n} of ${maxHints}?`;
    modalText.innerHTML = c != null
      ? `This costs <strong>${c} points</strong>, taken off your score straight away. Hints unlock in order.`
      : 'Points are taken off your score straight away. Hints unlock in order.';
    modalOk.textContent = c != null ? `Spend ${c} points` : 'Buy hint';
    modalOk.disabled = false;
    modal.hidden = false;
    modalOk.focus();
  }
  const closeModal = () => { if (!buying) modal.hidden = true; };

  on(hintBtn, 'click', openModal);
  on(hintBtn, 'keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openModal(); } });
  on($('.sl-modal__x'), 'click', closeModal);
  on($('.sl-modal__cancel'), 'click', closeModal);
  on(modal, 'click', (e) => { if (e.target === modal) closeModal(); });
  on(document, 'keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) closeModal(); });
  on(modalOk, 'click', async () => {
    if (buying) return;
    buying = true;
    modalOk.disabled = true;
    modalOk.textContent = 'Buying…';
    let res;
    try { res = await ctx.buyHint(); } catch { res = { ok: false }; }
    if (dead) return;
    buying = false;
    modal.hidden = true;
    if (res && res.ok && typeof res.hint === 'string') {
      state.hints.push(res.hint);
      save();
      renderHints();
      const c = res.cost != null ? res.cost : costs[state.hints.length - 1];
      setFb('info', `💡 Hint ${state.hints.length} unlocked${c != null ? ` (−${c} points)` : ''}.`);
    } else if (res && res.reason === 'no-points') {
      setFb('warning', 'Not enough points to buy this hint yet.');
    } else if (res && res.reason === 'no-hints-left') {
      hintBtn.hidden = true;
      setFb('warning', 'No hints left for this box.');
    } else {
      setFb('warning', 'Could not buy the hint right now. Try again.');
    }
  });

  // ── initial render / restore ────────────────────────────
  input.value = state.draft;
  unitSel.value = state.unit;
  render();
  renderHints();
  updateAnswer();
  if (state.solved) {
    showSolved();
    if (!state.completed) later(callComplete, 600);
  }

  return {
    unmount() {
      dead = true;
      for (const id of timers) clearTimeout(id);
      timers.clear();
    },
  };
}
