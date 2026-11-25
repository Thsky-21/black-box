import { CONTENT } from './content.js';

export const meta = {
  id: 'bb-ohm-sweet-ohm',
  kind: 'blackbox',
  title: 'Ohm Sweet Ohm',
  answerKeys: ['network'],
  estimatedMinutes: 6,
};

// Drawing geometry of the sealed box (SVG viewBox 0 0 320 296).
const POS = { A: { x: 160, y: 52 }, B: { x: 52, y: 242 }, C: { x: 268, y: 242 } };
const CENTRE = { x: 160, y: 176 };
const LETTER = { A: { x: 160, y: 22 }, B: { x: 20, y: 247 }, C: { x: 300, y: 247 } };
const TAG = { A: { x: 206, y: 52 }, B: { x: 52, y: 282 }, C: { x: 268, y: 282 } };
const DIODE_TEXT = { none: 'No diode', in: '▶ terminal → centre', out: '◀ centre → terminal' };

/** What the meter shows for RED on `red` → BLACK on `black`. */
function measure(red, black) {
  if (red === black) return { text: '0.00', unit: 'Ω', ol: false };
  const v = CONTENT.readings[red + black];
  if (v == null) return { text: 'OL', unit: '', ol: true };
  return { text: v.toFixed(2), unit: 'kΩ', ol: false };
}

function armGeom(t) {
  const p = POS[t];
  const dx = CENTRE.x - p.x;
  const dy = CENTRE.y - p.y;
  return { p, dx, dy, ang: (Math.atan2(dy, dx) * 180) / Math.PI };
}

export function mount(root, ctx) {
  const T = CONTENT.terminals;
  const costs = Array.isArray(ctx.hintCosts) ? ctx.hintCosts : [];
  const maxHints = costs.length || 3;
  const saved = (ctx.progress.get && ctx.progress.get()) || {};

  const validT = (t) => T.includes(t);
  const state = {
    red: validT(saved.red) ? saved.red : null,
    black: validT(saved.black) ? saved.black : null,
    log: Array.isArray(saved.log) ? saved.log.filter((e) => e && validT(e.r) && validT(e.b)) : [],
    last: typeof saved.last === 'string' ? saved.last : null,
    arms: {},
    hints: Array.isArray(saved.hints) ? saved.hints.filter((h) => typeof h === 'string') : [],
    solved: saved.solved === true,
    completed: saved.completed === true,
  };
  for (const t of T) {
    const a = (saved.arms && saved.arms[t]) || {};
    state.arms[t] = {
      ohms: CONTENT.ohmOptions.includes(a.ohms) ? a.ohms : null,
      diode: CONTENT.diodeCycle.includes(a.diode) ? a.diode : 'none',
    };
  }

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
    red: state.red, black: state.black, log: state.log, last: state.last,
    arms: state.arms, hints: state.hints, solved: state.solved, completed: state.completed,
  });

  // ── markup ──────────────────────────────────────────────
  root.classList.add('game-bb-ohm-sweet-ohm');
  root.innerHTML = `
    <div class="bb-badge bb-badge--clickable osw-hintbtn" role="button" tabindex="0"></div>
    <p class="bb-subtitle">A sealed box with three metal terminals. Inside: three parts meeting at one hidden centre point. You have a multimeter. Nothing else.</p>
    <div class="bb-instructions">
      <div class="bb-rule"><span>🔌</span><span>The meter pushes current <strong>out of RED</strong> and back <strong>in through BLACK</strong>.</span></div>
      <div class="bb-rule"><span>💡</span><span>Diodes inside are ideal: they conduct one way (0 Ω) and block the other way (meter shows <strong>OL</strong> = open loop).</span></div>
      <div class="bb-rule"><span>🎯</span><span>Find each arm's resistance, and find out whether a diode is hiding in any arm, and which way it points.</span></div>
      <div class="bb-rule"><span>🧪</span><span>Click a terminal to attach <strong>RED</strong>, then another for <strong>BLACK</strong>. Every reading is logged for you.</span></div>
      <div class="bb-rule"><span>✅</span><span>Fill in all three arms below, then <strong>Seal my answer</strong>. A wrong answer only tells you "not quite".</span></div>
    </div>
    <div class="osw-hints"></div>

    <div class="osw-bench">
      <div class="osw-box">
        <span class="osw-screw osw-screw--tl"></span><span class="osw-screw osw-screw--tr"></span>
        <span class="osw-screw osw-screw--bl"></span><span class="osw-screw osw-screw--br"></span>
        <div class="osw-box__head"><span class="bb-label">Sealed unit · 3 terminals</span><span class="osw-box__warn">DO NOT OPEN</span></div>
        <svg class="osw-svg" viewBox="0 0 320 296" aria-label="Sealed box with terminals A, B and C">
          <g class="osw-traces">
            <path d="M14 70 H62 V104 H96" /><circle cx="96" cy="104" r="3" />
            <path d="M306 90 H262 V128 H232" /><circle cx="232" cy="128" r="3" />
            <path d="M110 288 V266 H140 V250" /><circle cx="140" cy="250" r="3" />
            <path d="M210 288 V270 H186" /><circle cx="186" cy="270" r="3" />
            <path d="M20 150 H44 V180" /><circle cx="44" cy="180" r="3" />
            <path d="M300 160 H282 V190" /><circle cx="282" cy="190" r="3" />
          </g>
          <g class="osw-arms">
            ${T.map((t) => `<line class="osw-armline" x1="${POS[t].x}" y1="${POS[t].y}" x2="${CENTRE.x}" y2="${CENTRE.y}" />`).join('')}
          </g>
          <circle class="osw-centre-ring" cx="${CENTRE.x}" cy="${CENTRE.y}" r="13" />
          <circle class="osw-centre" cx="${CENTRE.x}" cy="${CENTRE.y}" r="5" />
          <g class="osw-slots"></g>
          ${T.map((t) => `
            <text class="osw-letter" x="${LETTER[t].x}" y="${LETTER[t].y}">${t}</text>
            <g class="osw-term" data-t="${t}" tabindex="0" role="button" aria-label="Terminal ${t}">
              <circle class="osw-term__halo" cx="${POS[t].x}" cy="${POS[t].y}" r="25" />
              <circle class="osw-term__ring" cx="${POS[t].x}" cy="${POS[t].y}" r="16" />
              <circle class="osw-term__core" cx="${POS[t].x}" cy="${POS[t].y}" r="8" />
              <line class="osw-term__slot" x1="${POS[t].x - 5}" y1="${POS[t].y + 5}" x2="${POS[t].x + 5}" y2="${POS[t].y - 5}" />
            </g>
            <g class="osw-tag" data-tag="${t}"></g>`).join('')}
        </svg>
      </div>

      <div class="osw-meter">
        <div class="osw-meter__top"><span class="bb-label">Multimeter · OHM-3</span><span class="osw-meter__led"></span></div>
        <div class="osw-lcd">
          <div class="osw-lcd__main"><span class="osw-lcd__val">- - - -</span><span class="osw-lcd__unit">Ω</span></div>
          <div class="osw-lcd__sub">ATTACH RED PROBE</div>
        </div>
        <div class="osw-dialrow">
          <svg class="osw-dial" viewBox="0 0 96 96" aria-hidden="true">
            <circle class="osw-dial__body" cx="48" cy="48" r="28" />
            <line class="osw-dial__ptr" x1="48" y1="48" x2="72" y2="48" />
            <circle class="osw-dial__cap" cx="48" cy="48" r="6" />
            <text class="osw-dial__lbl" x="48" y="13">OFF</text>
            <text class="osw-dial__lbl" x="10" y="52">V</text>
            <text class="osw-dial__lbl" x="48" y="92">A</text>
            <text class="osw-dial__lbl is-on" x="88" y="53">Ω</text>
          </svg>
          <div class="osw-jacks">
            <div class="osw-jack osw-jack--red"><span class="osw-jack__dot"></span><span>RED</span><b class="osw-jack__t">—</b></div>
            <div class="osw-jack osw-jack--black"><span class="osw-jack__dot"></span><span>BLACK</span><b class="osw-jack__t">—</b></div>
          </div>
        </div>
        <div class="osw-meter__btns">
          <button type="button" class="bb-btn bb-btn--ghost osw-swap">⇄ Swap probes</button>
          <button type="button" class="bb-btn bb-btn--ghost osw-clear">Unclip</button>
        </div>
      </div>
    </div>

    <div class="osw-log">
      <div class="osw-log__head"><span class="bb-label">Probe log</span><span class="osw-log__count bb-mono"></span></div>
      <table class="osw-table">
        <thead><tr><th>#</th><th>Red</th><th></th><th>Black</th><th>Reading</th></tr></thead>
        <tbody></tbody>
      </table>
      <div class="osw-log__empty">No readings yet. Clip both probes onto terminals.</div>
    </div>

    <div class="osw-answer">
      <div class="osw-answer__glow"></div>
      <div class="bb-label osw-answer__lbl">Your verdict · what is in each arm?</div>
      <div class="osw-armrows">
        ${T.map((t) => `
          <div class="osw-armrow" data-arm="${t}">
            <span class="osw-armrow__name">Arm ${t}</span>
            <select class="bb-input osw-sel" aria-label="Arm ${t} resistance">
              <option value="">— kΩ</option>
              ${CONTENT.ohmOptions.map((k) => `<option value="${k}">${k} kΩ</option>`).join('')}
            </select>
            <button type="button" class="osw-diode" aria-label="Arm ${t} diode">
              <svg viewBox="0 0 44 20" aria-hidden="true">
                <line x1="2" y1="10" x2="42" y2="10" class="osw-diode__wire" />
                <g class="osw-diode__sym"><polygon points="15,3 15,17 27,10" /><line x1="27" y1="3" x2="27" y2="17" /></g>
              </svg>
              <span class="osw-diode__txt"></span>
            </button>
          </div>`).join('')}
      </div>
      <div class="osw-answer__foot">
        <button type="button" class="bb-btn bb-btn--gradient osw-submit" disabled>Seal my answer</button>
      </div>
      <div class="bb-flash"></div>
    </div>
    <div class="bb-feedback"></div>

    <div class="osw-modal" hidden>
      <div class="osw-modal__panel" role="dialog" aria-modal="true">
        <button type="button" class="osw-modal__x" aria-label="Close">×</button>
        <div class="osw-modal__emoji">💡</div>
        <h3 class="osw-modal__title"></h3>
        <p class="osw-modal__text"></p>
        <div class="osw-modal__btns">
          <button type="button" class="bb-btn bb-btn--ghost osw-modal__cancel">Cancel</button>
          <button type="button" class="bb-btn bb-btn--primary osw-modal__ok"></button>
        </div>
      </div>
    </div>`;

  const $ = (s) => root.querySelector(s);
  const svg = $('.osw-svg');
  const slotsG = $('.osw-slots');
  const lcd = $('.osw-lcd');
  const lcdVal = $('.osw-lcd__val');
  const lcdUnit = $('.osw-lcd__unit');
  const lcdSub = $('.osw-lcd__sub');
  const jackRed = $('.osw-jack--red .osw-jack__t');
  const jackBlack = $('.osw-jack--black .osw-jack__t');
  const swapBtn = $('.osw-swap');
  const clearBtn = $('.osw-clear');
  const tbody = $('.osw-table tbody');
  const table = $('.osw-table');
  const logEmpty = $('.osw-log__empty');
  const logCount = $('.osw-log__count');
  const answer = $('.osw-answer');
  const submitBtn = $('.osw-submit');
  const flash = answer.querySelector('.bb-flash');
  const fb = $('.bb-feedback');
  const hintBtn = $('.osw-hintbtn');
  const hintsBox = $('.osw-hints');
  const modal = $('.osw-modal');
  const modalTitle = $('.osw-modal__title');
  const modalText = $('.osw-modal__text');
  const modalOk = $('.osw-modal__ok');
  const on = (el, ev, fn) => el.addEventListener(ev, fn, { signal: ctx.signal });

  const replay = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  function setFb(kind, text) {
    fb.className = 'bb-feedback' + (kind ? ' is-' + kind : '');
    fb.textContent = text || '';
  }

  // ── probes & meter ──────────────────────────────────────
  function renderProbes() {
    for (const t of T) {
      const g = svg.querySelector(`.osw-term[data-t="${t}"]`);
      const isRed = state.red === t;
      const isBlack = state.black === t;
      g.classList.toggle('is-red', isRed && !isBlack);
      g.classList.toggle('is-black', isBlack && !isRed);
      g.classList.toggle('is-both', isRed && isBlack);
      const tag = svg.querySelector(`.osw-tag[data-tag="${t}"]`);
      const label = isRed && isBlack ? 'RED+BLK' : isRed ? 'RED' : isBlack ? 'BLACK' : '';
      const kind = isRed && isBlack ? 'both' : isRed ? 'red' : 'black';
      const w = label.length * 7.4 + 14;
      tag.innerHTML = label
        ? `<rect class="osw-tag__bg is-${kind}" x="${TAG[t].x - w / 2}" y="${TAG[t].y - 10}" width="${w}" height="20" rx="10" />
           <text class="osw-tag__txt is-${kind}" x="${TAG[t].x}" y="${TAG[t].y + 4}">${label}</text>`
        : '';
    }
    jackRed.textContent = state.red || '—';
    jackBlack.textContent = state.black || '—';
    swapBtn.disabled = !(state.red && state.black);
    clearBtn.disabled = !(state.red || state.black);

    lcd.classList.remove('is-ol');
    if (state.red && state.black) {
      const m = measure(state.red, state.black);
      lcdVal.textContent = m.text;
      lcdUnit.textContent = m.unit;
      lcdSub.textContent = `RED ${state.red} → BLACK ${state.black}`;
      lcd.classList.toggle('is-ol', m.ol);
    } else {
      lcdVal.textContent = '- - - -';
      lcdUnit.textContent = 'Ω';
      lcdSub.textContent = state.red ? `RED ON ${state.red} · ATTACH BLACK` : 'ATTACH RED PROBE';
    }
  }

  function logReading() {
    const key = state.red + state.black;
    if (!state.log.some((e) => e.r + e.b === key)) state.log.push({ r: state.red, b: state.black });
    state.last = key;
    replay(lcd, 'is-reading');
  }

  function renderLog() {
    tbody.innerHTML = state.log.map((e, i) => {
      const m = measure(e.r, e.b);
      const cls = e.r + e.b === state.last ? ' class="is-last"' : '';
      return `<tr${cls}><td>${i + 1}</td><td class="is-red">${e.r}</td><td class="osw-arrow">→</td><td>${e.b}</td>
        <td class="osw-read${m.ol ? ' is-ol' : ''}">${m.text}${m.unit ? ' ' + m.unit : ''}</td></tr>`;
    }).join('');
    const n = state.log.length;
    table.hidden = n === 0;
    logEmpty.hidden = n > 0;
    logCount.textContent = n ? `${n} reading${n === 1 ? '' : 's'}` : '';
  }

  function probeChanged() {
    if (state.red && state.black) logReading();
    save();
    renderProbes();
    renderLog();
  }

  function onTerminal(t) {
    if (!state.red) state.red = t;
    else if (!state.black) state.black = t;
    else { state.red = t; state.black = null; }
    probeChanged();
  }

  on(svg, 'click', (e) => {
    const g = e.target.closest('.osw-term');
    if (g) onTerminal(g.dataset.t);
  });
  on(svg, 'keydown', (e) => {
    const g = e.target.closest('.osw-term');
    if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onTerminal(g.dataset.t); }
  });
  on(swapBtn, 'click', () => {
    if (!(state.red && state.black)) return;
    [state.red, state.black] = [state.black, state.red];
    probeChanged();
  });
  on(clearBtn, 'click', () => { state.red = null; state.black = null; probeChanged(); });

  // ── answer panel ────────────────────────────────────────
  function renderArms() {
    let html = '';
    for (const t of T) {
      const { p, dx, dy, ang } = armGeom(t);
      const a = state.arms[t];
      const sx = p.x + dx * 0.42;
      const sy = p.y + dy * 0.42;
      html += `<g class="osw-slot${a.ohms ? ' is-set' : ''}">
        <rect x="${sx - 24}" y="${sy - 12}" width="48" height="24" rx="7" />
        <text x="${sx}" y="${sy + 5}">${a.ohms ? a.ohms + 'k' : '?'}</text></g>`;
      if (a.diode !== 'none') {
        const ddx = p.x + dx * 0.74;
        const ddy = p.y + dy * 0.74;
        const rot = ang + (a.diode === 'out' ? 180 : 0);
        html += `<g class="osw-lid-diode" transform="translate(${ddx.toFixed(1)} ${ddy.toFixed(1)}) rotate(${rot.toFixed(1)})">
          <polygon points="-7,-8 -7,8 7,0" /><line x1="7" y1="-8" x2="7" y2="8" /></g>`;
      }
      const row = root.querySelector(`.osw-armrow[data-arm="${t}"]`);
      row.querySelector('.osw-sel').value = a.ohms ? String(a.ohms) : '';
      const btn = row.querySelector('.osw-diode');
      btn.dataset.state = a.diode;
      btn.querySelector('.osw-diode__txt').textContent = DIODE_TEXT[a.diode];
    }
    slotsG.innerHTML = html;
    updateSubmit();
  }

  const allSet = () => T.every((t) => state.arms[t].ohms);
  function updateSubmit() {
    submitBtn.disabled = state.solved || checking || !allSet();
    for (const el of root.querySelectorAll('.osw-sel, .osw-diode')) el.disabled = state.solved || checking;
  }

  for (const t of T) {
    const row = root.querySelector(`.osw-armrow[data-arm="${t}"]`);
    on(row.querySelector('.osw-sel'), 'change', (e) => {
      const v = Number(e.target.value);
      state.arms[t].ohms = CONTENT.ohmOptions.includes(v) ? v : null;
      save();
      renderArms();
    });
    on(row.querySelector('.osw-diode'), 'click', () => {
      const cyc = CONTENT.diodeCycle;
      state.arms[t].diode = cyc[(cyc.indexOf(state.arms[t].diode) + 1) % cyc.length];
      save();
      renderArms();
    });
  }

  function callComplete() {
    if (state.completed) return;
    state.completed = true;
    save();
    ctx.complete();
  }

  function showSolved() {
    answer.classList.add('is-solved');
    submitBtn.textContent = '✓ Sealed';
    hintBtn.hidden = true;
    setFb('success', '✅ Sealed! Your model reproduces every reading on the meter.');
    updateSubmit();
  }

  on(submitBtn, 'click', async () => {
    if (checking || state.solved || !allSet()) return;
    checking = true;
    updateSubmit();
    submitBtn.textContent = 'Checking…';
    const value = T.map((t) => `${state.arms[t].ohms},${state.arms[t].diode}`).join(';');
    let ok = false;
    try { ok = await ctx.checkAnswer('network', value); } catch { ok = false; }
    if (dead) return;
    checking = false;
    if (ok) {
      state.solved = true;
      save();
      showSolved();
      later(callComplete, 1200);
    } else {
      submitBtn.textContent = 'Seal my answer';
      replay(answer, 'is-wrong');
      replay(flash, 'is-flash');
      setFb('error', 'Not quite. Something inside does not match. Keep probing.');
      updateSubmit();
    }
  });

  // ── hints ───────────────────────────────────────────────
  function renderHints() {
    hintsBox.innerHTML = state.hints.map((h, i) => `
      <div class="osw-hint"><span class="osw-hint__tag bb-mono">HINT ${i + 1}${costs[i] != null ? ` · −${costs[i]}` : ''}</span>
      <span class="osw-hint__txt"></span></div>`).join('');
    hintsBox.querySelectorAll('.osw-hint__txt').forEach((el, i) => { el.textContent = state.hints[i]; });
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
  on($('.osw-modal__x'), 'click', closeModal);
  on($('.osw-modal__cancel'), 'click', closeModal);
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
  renderProbes();
  renderLog();
  renderArms();
  renderHints();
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
