import { CONTENT } from './content.js';

export const meta = {
  id: 'mini-logic-gates',
  kind: 'mini',
  title: 'Logic Trace',
  answerKeys: ['table', 'expr'],
  estimatedMinutes: 5,
};

// Same as the server: 5 wrong in a row on one key → 15 s cooldown.
const LOCK_AFTER = 5;
const LOCK_MS = 15_000;
const NUDGE_AFTER = 2;   // total wrong answers before the "look closer" nudge
const TRACE_AFTER = 3;   // total wrong answers before the wiring trace sheet appears
const KEYS = ['table', 'expr'];

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ── gate symbols (x, y = left edge, vertical centre; inputs at y-10 / y+10) ──
function gateBody(type, x, y) {
  const and = `M${x},${y - 20} H${x + 30} A20 20 0 0 1 ${x + 30},${y + 20} H${x} Z`;
  const or = `M${x},${y - 20} Q${x + 15},${y} ${x},${y + 20} Q${x + 40},${y + 20} ${x + 55},${y} Q${x + 40},${y - 20} ${x},${y - 20} Z`;
  const bub = (cx) => `<circle class="lt-bubble" cx="${cx}" cy="${y}" r="4"/>`;
  switch (type) {
    case 'AND':  return `<path d="${and}"/>`;
    case 'NAND': return `<path d="${and}"/>${bub(x + 54)}`;
    case 'OR':   return `<path d="${or}"/>`;
    case 'NOR':  return `<path d="${or}"/>${bub(x + 59)}`;
    case 'XOR':  return `<path d="M${x - 7},${y - 20} Q${x + 8},${y} ${x - 7},${y + 20}" fill="none"/><path d="${or}"/>`;
    default: return '';
  }
}
const OUT_X = { AND: 50, NAND: 58, OR: 55, NOR: 63, XOR: 55 };

function boardSvg() {
  const C = CONTENT;
  const wires = C.wires.map((pts) => `<polyline points="${pts}"/>`).join('');
  const inputs = C.inputs.map((i) => `<text class="lt-in" x="10" y="${i.y + 6}">${esc(i.name)}</text>`).join('');
  const gates = C.gates.map((g) => `
    <g class="lt-gate">${gateBody(g.type, g.x, g.y)}
      <text class="lt-gid" x="${g.x + 24}" y="${g.y - 26}" text-anchor="middle">${esc(g.id)}</text></g>`).join('');
  const dots = C.junctions.map(([x, y]) => `<circle class="lt-dot" cx="${x}" cy="${y}" r="4.5"/>`).join('');
  const tp = C.testPoint;
  const out = C.output;
  return `<svg class="lt-svg" viewBox="0 0 640 360" role="img" aria-label="Logic circuit schematic">
    <g class="lt-wires">${wires}</g>
    ${dots}
    <g class="lt-gates">${gates}</g>
    ${inputs}
    <circle class="lt-tp" cx="${tp.x + 6}" cy="${tp.y}" r="6"/>
    <text class="lt-tp-lbl" x="${tp.x + 18}" y="${tp.y + 4}">${esc(tp.label)}</text>
    <text class="lt-out" x="${out.x}" y="${out.y + 7}">${esc(out.label)}</text>
    <g class="lt-titleblock" role="button" tabindex="0" aria-label="Drawing title block">
      <rect x="470" y="318" width="164" height="36" rx="4"/>
      <text x="480" y="333">${esc(C.drawing)}</text>
      <text x="480" y="347" class="lt-tb-sub">SHEET 1/1 · SEE NOTES</text>
    </g>
  </svg>`;
}

function legendSymbol(type) {
  return `<svg class="lt-legend__sym" viewBox="-14 0 90 40" aria-hidden="true">
    <line x1="-14" y1="10" x2="6" y2="10"/><line x1="-14" y1="30" x2="6" y2="30"/>
    ${gateBody(type, 0, 20)}<line x1="${OUT_X[type]}" y1="20" x2="76" y2="20"/></svg>`;
}

// ── expression parser: * or juxtaposition = AND, + = OR, ' = NOT (also !, ~, ¬ as prefix) ──
function normaliseExpr(raw) {
  return String(raw)
    .toUpperCase()
    .replace(/^\s*Y\s*=/, '')
    .replace(/\s/g, '')
    .replace(/[·×∧.&]/g, '*')
    .replace(/[∨|]/g, '+')
    .replace(/[’‘`´]/g, "'")
    .replace(/[~¬]/g, '!');
}

/** Returns { table: 8-char string of Y for ABC = 000…111, letters: number of variable occurrences }. Throws if unreadable. */
function parseExpr(raw) {
  const s = normaliseExpr(raw);
  if (!s) throw new Error('empty');
  let i = 0;
  let letters = 0;
  const peek = () => s[i];
  const isVar = (c) => c === 'A' || c === 'B' || c === 'C';
  const startsFactor = (c) => c === '(' || c === '!' || isVar(c) || c === '0' || c === '1';
  function primary() {
    const c = peek();
    if (c === '(') {
      i++;
      const e = expr();
      if (peek() !== ')') throw new Error('bracket');
      i++;
      return e;
    }
    if (isVar(c)) { i++; letters++; const k = 'ABC'.indexOf(c); return (v) => v[k]; }
    if (c === '0' || c === '1') { i++; const b = c === '1'; return () => b; }
    throw new Error('char');
  }
  function factor() {
    let nots = 0;
    while (peek() === '!') { i++; nots++; }
    let f = primary();
    while (peek() === "'") { i++; nots++; }
    if (nots % 2) { const g = f; f = (v) => !g(v); }
    return f;
  }
  function term() {
    let f = factor();
    for (;;) {
      if (peek() === '*') i++;
      else if (!startsFactor(peek())) break;
      const a = f; const b = factor(); f = (v) => a(v) && b(v);
    }
    return f;
  }
  function expr() {
    let f = term();
    while (peek() === '+') { i++; const a = f; const b = term(); f = (v) => a(v) || b(v); }
    return f;
  }
  const fn = expr();
  if (i !== s.length) throw new Error('char');
  let table = '';
  for (let r = 0; r < 8; r++) table += fn([!!(r & 4), !!(r & 2), !!(r & 1)]) ? '1' : '0';
  return { table, letters };
}

export function mount(root, ctx) {
  root.classList.add('game-mini-logic-gates');
  const timers = new Set();
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };
  let tick = 0;

  // ── state (restored from ctx.progress) ──
  const saved = ctx.progress.get() || {};
  const num = (v) => (Number.isInteger(v) && v > 0 ? v : 0);
  const perKey = (o, f) => Object.fromEntries(KEYS.map((k) => [k, f(o ? o[k] : undefined)]));
  const state = {
    solved: perKey(saved.solved, (v) => v === true),
    cells: typeof saved.cells === 'string' && /^[01?]{8}$/.test(saved.cells) ? saved.cells : '????????',
    typed: typeof saved.typed === 'string' ? saved.typed.slice(0, 60) : '',
    streak: perKey(saved.streak, num),
    lockUntil: perKey(saved.lockUntil, (v) => (typeof v === 'number' ? v : 0)),
    wrong: num(saved.wrong),
    legendSeen: saved.legendSeen === true,
  };
  const save = () => ctx.progress.set(JSON.parse(JSON.stringify(state)));
  const busy = { table: false, expr: false };
  let completed = false;

  const rowsHtml = Array.from({ length: 8 }, (_, r) => {
    const b = [(r >> 2) & 1, (r >> 1) & 1, r & 1];
    return `<tr><td>${b[0]}</td><td>${b[1]}</td><td>${b[2]}</td>
      <td><button class="lt-cell" type="button" data-r="${r}" aria-label="Y for A=${b[0]} B=${b[1]} C=${b[2]}">?</button></td></tr>`;
  }).join('');

  root.innerHTML = `
    <p class="bb-subtitle">${esc(CONTENT.subtitle)}</p>
    <div class="bb-instructions">
      <div class="bb-rule"><span>🎯</span><span>Follow every wire from <strong>A, B, C</strong> to the output <strong>Y</strong>. Each shape is a logic gate.</span></div>
      <div class="bb-rule"><span>🧮</span><span><strong>Step 1:</strong> fill the truth table. Click a <strong>Y</strong> cell to set it to 0 or 1.</span></div>
      <div class="bb-rule"><span>✍️</span><span><strong>Step 2:</strong> write Y in its <strong>simplest</strong> form: <span class="bb-mono">*</span> AND, <span class="bb-mono">+</span> OR, <span class="bb-mono">'</span> NOT (e.g. <span class="bb-mono">A'C + B</span>). Fewest letters wins.</span></div>
      <div class="bb-rule"><span>📐</span><span>Not sure what a symbol means? <strong>Every engineering drawing has a corner that explains it.</strong></span></div>
      <div class="bb-rule"><span>🚨</span><span><strong>5 wrong answers in a row</strong> on a step lock that step for 15 seconds.</span></div>
    </div>
    <div class="bb-stats">
      <div class="bb-stat"><div class="bb-stat__val">3</div><div class="bb-stat__lbl">Inputs</div></div>
      <div class="bb-stat"><div class="bb-stat__val">${CONTENT.gates.length}</div><div class="bb-stat__lbl">Gates drawn</div></div>
      <div class="bb-stat"><div class="bb-stat__val lt-wrong">0</div><div class="bb-stat__lbl">Wrong</div></div>
      <div class="bb-stat"><div class="bb-pips lt-pips"><span class="bb-pip" data-p="table">1</span><span class="bb-pip" data-p="expr">2</span></div><div class="bb-stat__lbl">Steps</div></div>
    </div>

    <div class="lt-board-wrap">
      <div class="bb-card lt-board">${boardSvg()}</div>
      <div class="bb-flash"></div>
    </div>
    <div class="bb-hidden-hint lt-hint-board">${esc(CONTENT.hidden.board)}</div>

    <div class="lt-trace" hidden>
      <div class="bb-label">Trace sheet · wiring only</div>
      <div class="lt-trace__note">A field engineer left these notes. They say <strong>what is wired to what</strong>, not what each gate does.</div>
      <ul class="lt-trace__list bb-mono">
        <li>G1 ← A, A <span>(both inputs on the same wire)</span></li>
        <li>G2 ← A, B</li>
        <li>G3 ← G1, G2</li>
        <li>G4 ← B, C</li>
        <li>Y ← G5 ← G3, G4</li>
        <li class="is-dead">G6 ← B, C → TP1 <span>(test point only, never reaches Y)</span></li>
      </ul>
    </div>

    <div class="lt-steps">
      <div class="bb-card lt-step lt-step--table">
        <div class="bb-label">Step 1 · Truth table</div>
        <div class="lt-table-wrap">
          <table class="lt-table bb-mono">
            <thead><tr><th>A</th><th>B</th><th>C</th><th class="lt-y">Y</th></tr></thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </div>
        <div class="bb-hidden-hint lt-hint-table">${esc(CONTENT.hidden.table)}</div>
        <div class="bb-penalty lt-penalty" data-k="table">
          <div class="bb-penalty__title">⏱ Table locked: too many wrong in a row</div>
          <div class="bb-penalty__count">15</div>
        </div>
        <button class="bb-btn bb-btn--gradient lt-submit" data-k="table" type="button">Check table</button>
        <div class="bb-feedback" data-fb="table"></div>
      </div>

      <div class="bb-card lt-step lt-step--expr">
        <div class="bb-label">Step 2 · Simplest expression</div>
        <div class="lt-locked-note">🔒 Unlocks when the truth table is right.</div>
        <div class="lt-expr-row">
          <span class="lt-expr-y bb-mono">Y =</span>
          <input class="bb-input lt-input" type="text" autocomplete="off" spellcheck="false" maxlength="60" placeholder="e.g. A'C + B" aria-label="Expression for Y" />
        </div>
        <div class="lt-preview bb-mono"></div>
        <div class="bb-hidden-hint lt-hint-expr">${esc(CONTENT.hidden.expr)}</div>
        <div class="bb-penalty lt-penalty" data-k="expr">
          <div class="bb-penalty__title">⏱ Expression locked: too many wrong in a row</div>
          <div class="bb-penalty__count">15</div>
        </div>
        <button class="bb-btn bb-btn--gradient lt-submit" data-k="expr" type="button">Submit expression</button>
        <div class="bb-feedback" data-fb="expr"></div>
      </div>
    </div>

    <div class="lt-modal" hidden>
      <div class="lt-modal__panel" role="dialog" aria-modal="true" aria-label="Drawing notes">
        <button class="lt-modal__close" type="button" aria-label="Close">×</button>
        <div class="bb-label">${esc(CONTENT.drawing)} · Notes</div>
        <div class="lt-modal__title">Symbol legend</div>
        <div class="lt-legend">
          ${CONTENT.legend.map((l) => `<div class="lt-legend__row">${legendSymbol(l.type)}<div><div class="lt-legend__name bb-mono">${l.type}</div><div class="lt-legend__rule">${esc(l.rule)}</div></div></div>`).join('')}
        </div>
        <div class="lt-modal__note">● A dot joins wires. Wires that cross <strong>without</strong> a dot are not connected.<br />○ TP = test point, a probe pad for technicians. It is not an output.</div>
      </div>
    </div>
  `;

  const $ = (sel) => root.querySelector(sel);
  const $$ = (sel) => [...root.querySelectorAll(sel)];
  const on = (el, ev, fn) => el.addEventListener(ev, fn, { signal: ctx.signal });
  const input = $('.lt-input');
  const board = $('.lt-board');
  const flash = $('.bb-flash');
  const modal = $('.lt-modal');
  const table = $('.lt-table');

  function setFeedback(k, kind, text) {
    const el = $(`[data-fb="${k}"]`);
    el.className = 'bb-feedback' + (kind ? ' is-' + kind : '');
    el.textContent = text || '';
  }
  function replay(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  const lockLeft = (k) => Math.max(0, state.lockUntil[k] - Date.now());

  function updatePreview() {
    const el = $('.lt-preview');
    const v = input.value.trim();
    el.className = 'lt-preview bb-mono';
    if (!v || state.solved.expr) { el.textContent = ''; return; }
    try {
      const { letters } = parseExpr(v);
      el.textContent = `readable · ${letters} letter${letters === 1 ? '' : 's'}`;
      el.classList.add('is-ok');
    } catch {
      el.textContent = 'not a complete expression yet';
      el.classList.add('is-bad');
    }
  }

  function render() {
    $('.lt-wrong').textContent = String(state.wrong);
    $$('.bb-pip').forEach((p) => p.classList.toggle('is-done', state.solved[p.dataset.p]));
    $$('.lt-cell').forEach((c) => {
      const v = state.cells[+c.dataset.r];
      c.textContent = v;
      c.classList.toggle('is-one', v === '1');
      c.classList.toggle('is-zero', v === '0');
      c.disabled = state.solved.table || busy.table || lockLeft('table') > 0;
    });
    $('.lt-step--table').classList.toggle('is-solved', state.solved.table);
    const eStep = $('.lt-step--expr');
    eStep.classList.toggle('is-solved', state.solved.expr);
    eStep.classList.toggle('is-locked', !state.solved.table);
    for (const k of KEYS) {
      const left = lockLeft(k);
      const pen = $(`.lt-penalty[data-k="${k}"]`);
      pen.classList.toggle('is-show', !state.solved[k] && left > 0);
      pen.querySelector('.bb-penalty__count').textContent = String(Math.ceil(left / 1000));
      const b = $(`.lt-submit[data-k="${k}"]`);
      const ready = k === 'table' ? !state.cells.includes('?') : state.solved.table;
      b.disabled = state.solved[k] || busy[k] || left > 0 || !ready;
      b.textContent = state.solved[k] ? '✓ Verified'
        : busy[k] ? 'Checking…' : (k === 'table' ? 'Check table' : 'Submit expression');
    }
    input.disabled = !state.solved.table || state.solved.expr || busy.expr || lockLeft('expr') > 0;
    if (state.solved.expr) { input.value = state.typed; input.classList.add('is-correct'); }
    $('.lt-trace').hidden = state.solved.expr || state.wrong < TRACE_AFTER;
  }

  function ensureTick() {
    if (tick) return;
    tick = setInterval(() => {
      let any = false;
      for (const k of KEYS) {
        if (state.lockUntil[k] && lockLeft(k) <= 0) {
          state.lockUntil[k] = 0; state.streak[k] = 0; save();
          if (!state.solved[k]) setFeedback(k, 'info', 'Unlocked. Try again.');
        } else if (lockLeft(k) > 0) any = true;
      }
      render();
      if (!any) { clearInterval(tick); tick = 0; }
    }, 250);
  }

  async function submit(k) {
    if (busy[k] || state.solved[k] || lockLeft(k) > 0) return;
    if (k === 'expr' && !state.solved.table) return;
    let value;
    if (k === 'table') {
      if (state.cells.includes('?')) { setFeedback(k, 'warning', 'Fill in every Y cell first.'); return; }
      value = state.cells;
    } else {
      const raw = input.value.trim();
      if (!raw) { replay(input, 'is-wrong'); input.focus(); return; }
      try {
        const r = parseExpr(raw);
        value = `${r.table}:${r.letters}`;
      } catch {
        replay(input, 'is-wrong');
        setFeedback(k, 'warning', "⚠️ Can't read that. Use only A, B, C, brackets and * + ' (e.g. A'C + B).");
        return;
      }
      state.typed = raw;
    }
    busy[k] = true;
    render();
    let ok = false;
    try { ok = await ctx.checkAnswer(k, value); } catch { ok = false; }
    busy[k] = false;
    if (ok) {
      state.solved[k] = true;
      state.streak[k] = 0;
      save();
      render();
      if (k === 'table') {
        setFeedback(k, 'success', '✅ Truth table verified. Now squeeze it into the simplest expression.');
        replay($('.lt-step--expr'), 'is-unlock');
        later(() => input.focus(), 50);
      } else {
        finish();
      }
      return;
    }
    state.wrong += 1;
    state.streak[k] += 1;
    replay(flash, 'is-flash');
    if (k === 'table') replay(table, 'is-wrong');
    else { input.classList.remove('is-correct'); replay(input, 'is-wrong'); }
    if (state.streak[k] >= LOCK_AFTER) {
      state.lockUntil[k] = Date.now() + LOCK_MS;
      setFeedback(k, 'error', '❌ Wrong again. This step is locked for 15 seconds.');
      ensureTick();
    } else if (k === 'expr') {
      setFeedback(k, 'error', '❌ Not accepted. It must behave exactly like the circuit AND use the fewest letters possible.');
    } else if (state.wrong >= NUDGE_AFTER && !state.legendSeen) {
      setFeedback(k, 'warning', '💡 At least one row is wrong. Look closer at the drawing: one corner holds notes, and some text only shows when you hover over it or select it.');
    } else {
      setFeedback(k, 'error', '❌ At least one row is wrong. Trace each gate again.');
    }
    if (state.wrong === TRACE_AFTER) {
      later(() => setFeedback(k, 'info', '📝 A trace sheet has appeared under the schematic.'), 1800);
    }
    save();
    render();
  }

  function finish() {
    setFeedback('expr', 'success', '✅ Board decoded. You know exactly what it does.');
    board.classList.add('is-solved');
    later(() => { if (!completed) { completed = true; ctx.complete(); } }, 1200);
  }

  // ── events ──
  $$('.lt-cell').forEach((c) => on(c, 'click', () => {
    if (state.solved.table || busy.table || lockLeft('table') > 0) return;
    const r = +c.dataset.r;
    const next = state.cells[r] === '1' ? '0' : '1';
    state.cells = state.cells.slice(0, r) + next + state.cells.slice(r + 1);
    table.classList.remove('is-wrong');
    save();
    render();
    replay(c, 'is-pop');
  }));
  $$('.lt-submit').forEach((b) => on(b, 'click', () => submit(b.dataset.k)));
  on(input, 'keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submit('expr'); } });
  on(input, 'input', () => { input.classList.remove('is-wrong'); state.typed = input.value.slice(0, 60); save(); updatePreview(); });

  const openModal = () => { modal.hidden = false; if (!state.legendSeen) { state.legendSeen = true; save(); } };
  const closeModal = () => { modal.hidden = true; };
  const tb = $('.lt-titleblock');
  on(tb, 'click', openModal);
  on(tb, 'keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openModal(); } });
  on($('.lt-modal__close'), 'click', closeModal);
  on(modal, 'click', (e) => { if (e.target === modal) closeModal(); });
  on(document, 'keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) closeModal(); });

  // ── restore ──
  input.value = state.typed;
  for (const k of KEYS) {
    if (lockLeft(k) > 0) ensureTick();
    else if (state.lockUntil[k]) { state.lockUntil[k] = 0; state.streak[k] = 0; }
  }
  if (state.solved.table && !state.solved.expr) setFeedback('table', 'success', '✅ Truth table verified.');
  render();
  updatePreview();
  if (state.solved.table && state.solved.expr) finish();

  return {
    unmount() {
      timers.forEach(clearTimeout);
      timers.clear();
      if (tick) { clearInterval(tick); tick = 0; }
    },
  };
}
