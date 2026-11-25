import { CONTENT } from './content.js';
import { simulate, makeTables, decodeModules, SAMPLES } from './sim.js';

export const meta = {
  id: 'bb-final-transmission',
  kind: 'blackbox',
  title: 'Final Transmission',
  answerKeys: ['alpha', 'beta', 'gamma'],
  estimatedMinutes: 8,
};

const VDIV = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5];
const DIV_X = 10;
const DIV_Y = 8;
const PURPLE = '#7c5cfc';
const TEAL = '#00d4aa';
const TRACE_MS = 3000;     // finale: time to trace the text
const SETTLE_MS = 600;     // finale: afterglow settles
const COMPLETE_MS = 1100;  // finale: "TRANSMISSION COMPLETE" shown before ctx.complete()

const TYPES = [['INV', 'Inverting'], ['NONINV', 'Non-inverting']];
const FILTERS = [['NONE', 'None'], ['LPF', 'Low-pass'], ['HPF', 'High-pass']];

const WAVE_ICON = {
  sine: 'M2 10 C7 -2 13 -2 17 10 S27 22 32 10 S37 2 38 4',
  square: 'M2 15 H10 V5 H20 V15 H30 V5 H38',
  triangle: 'M2 15 L10 5 L20 15 L30 5 L38 15',
  ramp: 'M2 15 L18 5 V15 L34 5 V15 H38',
};

const fmtHz = (f) => (f >= 1000 ? `${f / 1000} kHz` : `${f} Hz`);
const fmtVdiv = (v) => (v < 1 ? `${Math.round(v * 1000)} mV` : `${v} V`);
function fmtTime(s) {
  if (s >= 1e-3) return `${Number((s * 1e3).toPrecision(3))} ms`;
  return `${Number((s * 1e6).toPrecision(3))} µs`;
}
function pickVdiv(arr) {
  let peak = 0;
  for (let k = 0; k < arr.length; k++) { const a = Math.abs(arr[k]); if (a > peak) peak = a; }
  for (const v of VDIV) if (peak / v <= 3.6) return v;
  return VDIV[VDIV.length - 1];
}

export function mount(root, ctx) {
  const MODS = CONTENT.modules;
  const KEYS = MODS.map((m) => m.key);
  const NAME = Object.fromEntries(MODS.map((m) => [m.key, m.name]));
  const costs = Array.isArray(ctx.hintCosts) ? ctx.hintCosts : [];
  const maxHints = costs.length || 3;
  const saved = (ctx.progress.get && ctx.progress.get()) || {};

  let sealed;
  try { sealed = decodeModules(CONTENT.sealed); } catch { sealed = []; }
  const modOf = Object.fromEntries(KEYS.map((k, i) => [k, sealed[i] || { g: 0, filter: 'none', fc: 1 }]));
  const tables = makeTables();

  // ── state (restored from ctx.progress) ─────────────────
  const idxOr = (list, v, dflt) => { const i = list.indexOf(v); return i >= 0 ? i : list.indexOf(dflt); };
  const st = {
    wave: CONTENT.waves.some((w) => w.id === saved.wave) ? saved.wave : CONTENT.defaults.wave,
    fi: idxOr(CONTENT.freqs, saved.freq, CONTENT.defaults.freq),
    ai: idxOr(CONTENT.amps, saved.amp, CONTENT.defaults.amp),
    patched: KEYS.includes(saved.patched) ? saved.patched : null,
    cards: {},
    hints: Array.isArray(saved.hints) ? saved.hints.filter((h) => typeof h === 'string') : [],
    completed: saved.completed === true,
  };
  for (const k of KEYS) {
    const c = (saved.cards && saved.cards[k]) || {};
    st.cards[k] = {
      type: TYPES.some(([v]) => v === c.type) ? c.type : null,
      gain: typeof c.gain === 'string' && /^\d{0,3}$/.test(c.gain) ? c.gain : '',
      filter: FILTERS.some(([v]) => v === c.filter) ? c.filter : null,
      cutoff: CONTENT.cutoffs.includes(c.cutoff) ? c.cutoff : null,
      solved: c.solved === true,
    };
  }
  const save = () => ctx.progress.set({
    wave: st.wave, freq: CONTENT.freqs[st.fi], amp: CONTENT.amps[st.ai], patched: st.patched,
    cards: st.cards, hints: st.hints, completed: st.completed,
  });

  // ── lifecycle helpers: every timer / frame is tracked and cleared ──
  const timers = new Set();
  const frames = new Set();
  let dead = false;
  let buying = false;
  let finaleQueued = false;
  let finaleDone = false;
  let finaleRunning = false;
  const checking = {};
  const later = (fn, ms) => {
    const id = setTimeout(() => { timers.delete(id); if (!dead) fn(); }, ms);
    timers.add(id);
  };
  const frame = (fn) => {
    const id = requestAnimationFrame((t) => { frames.delete(id); if (!dead) fn(t); });
    frames.add(id);
  };
  let ro = null;
  function cleanup() {
    dead = true;
    for (const id of timers) clearTimeout(id);
    for (const id of frames) cancelAnimationFrame(id);
    timers.clear();
    frames.clear();
    if (ro) { ro.disconnect(); ro = null; }
  }
  ctx.signal.addEventListener('abort', cleanup, { once: true });

  // ── markup ─────────────────────────────────────────────
  const screws = '<span class="ft-screw ft-screw--tl"></span><span class="ft-screw ft-screw--tr"></span><span class="ft-screw ft-screw--bl"></span><span class="ft-screw ft-screw--br"></span>';
  const seg = (cls, opts) => `<div class="ft-seg ${cls}" role="group">${opts.map(([v, l]) => `<button type="button" data-v="${v}">${l}</button>`).join('')}</div>`;
  const knobTicks = CONTENT.freqs.map((_, i) => {
    const a = ((-135 + (i * 270) / (CONTENT.freqs.length - 1)) * Math.PI) / 180;
    const x1 = 50 + Math.sin(a) * 40, y1 = 50 - Math.cos(a) * 40;
    const x2 = 50 + Math.sin(a) * 46, y2 = 50 - Math.cos(a) * 46;
    return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" data-i="${i}" />`;
  }).join('');

  root.classList.add('game-bb-final-transmission');
  root.innerHTML = `
    <div class="bb-badge bb-badge--clickable ft-hintbtn ft-dim" role="button" tabindex="0"></div>
    <p class="bb-subtitle ft-dim">Three sealed signal modules. One oscilloscope. Identify every module and the Black Box's final transmission is unlocked.</p>
    <div class="bb-instructions ft-dim">
      <div class="bb-rule"><span>🎯</span><span>Identify all three sealed modules: <strong>type, gain, filter, cutoff</strong>.</span></div>
      <div class="bb-rule"><span>🔌</span><span>Click a module to <strong>connect it</strong> between the generator and the scope.</span></div>
      <div class="bb-rule"><span>🌊</span><span>Try different <strong>waveforms and frequencies</strong>; each one reveals something different.</span></div>
      <div class="bb-rule"><span>✅</span><span><strong>Verify</strong> each module separately. All three unlock the final transmission.</span></div>
    </div>
    <div class="ft-hints ft-dim"></div>

    <div class="ft-bench">
      <section class="ft-gen ft-dim" aria-label="Function generator">
        ${screws}
        <div class="ft-head"><span class="bb-label">Function generator · FG-60</span><span class="ft-gen__led"></span></div>
        <div class="ft-sub">Waveform</div>
        <div class="ft-waves">
          ${CONTENT.waves.map((w) => `<button type="button" class="ft-wave" data-w="${w.id}">
            <svg viewBox="0 0 40 20" aria-hidden="true"><path d="${WAVE_ICON[w.id]}" /></svg><span>${w.label}</span></button>`).join('')}
        </div>
        <div class="ft-sub">Frequency</div>
        <div class="ft-knobrow">
          <button type="button" class="ft-step" data-d="-1" aria-label="Lower frequency">◀</button>
          <div class="ft-knob" title="Scroll or use the arrows">
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <g class="ft-knob__ticks">${knobTicks}</g>
              <circle class="ft-knob__body" cx="50" cy="50" r="32" />
              <circle class="ft-knob__cap" cx="50" cy="50" r="22" />
              <line class="ft-knob__ptr" x1="50" y1="50" x2="50" y2="22" />
            </svg>
          </div>
          <button type="button" class="ft-step" data-d="1" aria-label="Higher frequency">▶</button>
        </div>
        <div class="ft-freqval bb-mono"></div>
        <input type="range" class="ft-range" min="0" max="${CONTENT.freqs.length - 1}" step="1" aria-label="Frequency" />
        <div class="ft-sub">Amplitude</div>
        <div class="ft-amps">${CONTENT.amps.map((a, i) => `<button type="button" class="ft-amp" data-i="${i}">${a}<small>Vpp</small></button>`).join('')}</div>
        <div class="ft-gen__out"><span class="ft-jackdot ft-jackdot--p"></span><span class="bb-mono">OUTPUT · 50 Ω</span></div>
      </section>

      <section class="ft-scope" aria-label="Oscilloscope">
        <div class="ft-bezel">
          ${screws}
          <div class="ft-head"><span class="bb-label">Oscilloscope · CRT-2</span>
            <span class="ft-head__right"><span class="ft-clip bb-mono" hidden>CLIPPED!</span><span class="ft-mode bb-mono">Y–T</span></span></div>
          <div class="ft-screen">
            <canvas class="ft-canvas"></canvas>
            <div class="ft-scan"></div>
            <div class="ft-vig"></div>
            <div class="ft-nosig bb-mono">CH2 OPEN · CONNECT A MODULE</div>
            <div class="ft-done bb-mono">TRANSMISSION COMPLETE</div>
          </div>
          <div class="ft-scale bb-mono"><span class="ft-scale__c1"></span><span class="ft-scale__c2"></span><span class="ft-scale__tb"></span></div>
          <div class="bb-hidden-hint ft-egg">−3 dB = 0.707</div>
        </div>
        <div class="ft-reads ft-dim">
          <div class="ft-read"><div class="ft-read__val ft-r-freq"></div><div class="ft-read__lbl">FREQ</div></div>
          <div class="ft-read is-c1"><div class="ft-read__val ft-r-c1"></div><div class="ft-read__lbl">CH1 Vpp</div></div>
          <div class="ft-read is-c2"><div class="ft-read__val ft-r-c2"></div><div class="ft-read__lbl">CH2 Vpp</div></div>
          <div class="ft-read is-gain"><div class="ft-read__val ft-r-gain"></div><div class="ft-read__lbl">GAIN</div></div>
        </div>
      </section>
    </div>

    <div class="ft-rack ft-dim">
      <div class="ft-rack__head bb-mono"><span class="is-p">◀ GEN OUT</span><span class="bb-label">Sealed modules · click one to connect it</span><span class="is-t">CH2 IN ▶</span></div>
      <div class="ft-mods">
        ${MODS.map((m) => `
          <div class="ft-modcol" data-m="${m.key}">
            <svg class="ft-cables" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
              <line class="ft-bus ft-bus--p" x1="0" y1="3" x2="100" y2="3" />
              <line class="ft-bus ft-bus--t" x1="0" y1="11" x2="100" y2="11" />
              <path class="ft-cable ft-cable--in" d="M28 3 V40" pathLength="1" />
              <path class="ft-cable ft-cable--out" d="M72 11 V40" pathLength="1" />
            </svg>
            <button type="button" class="ft-mod" data-m="${m.key}" aria-pressed="false">
              ${screws}
              <span class="ft-jack ft-jack--in"><i></i><b>IN</b></span>
              <span class="ft-jack ft-jack--out"><i></i><b>OUT</b></span>
              <svg class="ft-mod__art" viewBox="0 0 120 60" aria-hidden="true"><path d="M4 48 H30 V30 H52 M68 30 H90 V12 H116" /><rect x="52" y="22" width="16" height="16" rx="2" /><circle cx="30" cy="48" r="2" /><circle cx="90" cy="12" r="2" /></svg>
              <span class="ft-mod__name">${m.name}</span>
              <span class="ft-mod__serial bb-mono">${m.serial} · SEALED</span>
              <span class="ft-mod__status"><span class="ft-led"></span><span class="ft-mod__state bb-mono"></span></span>
            </button>
          </div>`).join('')}
      </div>
    </div>

    <div class="ft-cards ft-dim">
      ${MODS.map((m) => `
        <div class="ft-card" data-m="${m.key}">
          <div class="ft-card__head"><span class="ft-card__name">${m.name}</span><span class="ft-card__tag bb-mono">SPEC CARD</span></div>
          <div class="ft-field"><span class="ft-field__lbl">Type</span>${seg('ft-type', TYPES)}</div>
          <div class="ft-field"><span class="ft-field__lbl">Gain</span>
            <span class="ft-gainwrap"><span class="bb-mono">×</span><input class="bb-input ft-gain" type="text" inputmode="numeric" maxlength="3" placeholder="?" autocomplete="off" aria-label="${m.name} gain" /></span></div>
          <div class="ft-field"><span class="ft-field__lbl">Filter</span>${seg('ft-filter', FILTERS)}</div>
          <div class="ft-field"><span class="ft-field__lbl">Cutoff</span>
            <select class="bb-input ft-cutoff" aria-label="${m.name} cutoff">
              <option value="">— Hz</option>
              ${CONTENT.cutoffs.map((c) => `<option value="${c}">${fmtHz(c)}</option>`).join('')}
            </select></div>
          <button type="button" class="bb-btn bb-btn--gradient ft-verify">Verify</button>
          <div class="ft-card__msg"></div>
        </div>`).join('')}
    </div>
    <div class="bb-feedback ft-dim"></div>

    <div class="ft-modal" hidden>
      <div class="ft-modal__panel" role="dialog" aria-modal="true">
        <button type="button" class="ft-modal__x" aria-label="Close">×</button>
        <div class="ft-modal__emoji">💡</div>
        <h3 class="ft-modal__title"></h3>
        <p class="ft-modal__text"></p>
        <div class="ft-modal__btns">
          <button type="button" class="bb-btn bb-btn--ghost ft-modal__cancel">Cancel</button>
          <button type="button" class="bb-btn bb-btn--primary ft-modal__ok"></button>
        </div>
      </div>
    </div>`;

  const $ = (s) => root.querySelector(s);
  const on = (el, ev, fn, opts) => el.addEventListener(ev, fn, { signal: ctx.signal, ...(opts || {}) });
  const replay = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  const fb = $('.bb-feedback');
  function setFb(kind, text) {
    fb.className = 'bb-feedback ft-dim' + (kind ? ' is-' + kind : '');
    fb.textContent = text || '';
  }

  const screen = $('.ft-screen');
  const canvas = $('.ft-canvas');
  const g2d = canvas.getContext('2d');
  const clipTag = $('.ft-clip');
  const modeTag = $('.ft-mode');
  const noSig = $('.ft-nosig');
  const doneTxt = $('.ft-done');
  const scaleC1 = $('.ft-scale__c1');
  const scaleC2 = $('.ft-scale__c2');
  const scaleTb = $('.ft-scale__tb');
  const rFreq = $('.ft-r-freq');
  const rC1 = $('.ft-r-c1');
  const rC2 = $('.ft-r-c2');
  const rGain = $('.ft-r-gain');
  const range = $('.ft-range');
  const freqVal = $('.ft-freqval');
  const knobPtr = $('.ft-knob__ptr');
  const hintBtn = $('.ft-hintbtn');
  const hintsBox = $('.ft-hints');
  const modal = $('.ft-modal');
  const modalTitle = $('.ft-modal__title');
  const modalText = $('.ft-modal__text');
  const modalOk = $('.ft-modal__ok');

  // ── scope ──────────────────────────────────────────────
  let sim = null;
  let view = null;

  function recompute() {
    const mod = st.patched ? modOf[st.patched] : null;
    sim = simulate({ wave: st.wave, freq: CONTENT.freqs[st.fi], vpp: CONTENT.amps[st.ai], mod }, tables);
    view = { v1: pickVdiv(sim.ch1), v2: sim.ch2 ? pickVdiv(sim.ch2) : null };
  }

  function sizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(screen.clientWidth * dpr));
    const h = Math.max(1, Math.round(screen.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; return true; }
    return false;
  }

  function drawGrid(alpha) {
    const W = canvas.width, H = canvas.height;
    g2d.fillStyle = '#000';
    g2d.fillRect(0, 0, W, H);
    g2d.lineWidth = 1;
    g2d.strokeStyle = `rgba(0, 212, 56, ${0.16 * alpha})`;
    g2d.beginPath();
    for (let i = 1; i < DIV_X; i++) { const x = Math.round((i * W) / DIV_X) + 0.5; g2d.moveTo(x, 0); g2d.lineTo(x, H); }
    for (let j = 1; j < DIV_Y; j++) { const y = Math.round((j * H) / DIV_Y) + 0.5; g2d.moveTo(0, y); g2d.lineTo(W, y); }
    g2d.stroke();
    // centre axes with minor ticks
    g2d.strokeStyle = `rgba(0, 212, 56, ${0.32 * alpha})`;
    g2d.beginPath();
    const cx = Math.round(W / 2) + 0.5, cy = Math.round(H / 2) + 0.5;
    g2d.moveTo(0, cy); g2d.lineTo(W, cy); g2d.moveTo(cx, 0); g2d.lineTo(cx, H);
    const t = Math.max(3, W / 140);
    for (let i = 1; i < DIV_X * 5; i++) { const x = (i * W) / (DIV_X * 5); g2d.moveTo(x, cy - t); g2d.lineTo(x, cy + t); }
    for (let j = 1; j < DIV_Y * 5; j++) { const y = (j * H) / (DIV_Y * 5); g2d.moveTo(cx - t, y); g2d.lineTo(cx + t, y); }
    g2d.stroke();
  }

  function drawTrace(arr, vdiv, color) {
    const W = canvas.width, H = canvas.height;
    const total = SAMPLES * 2;
    const py = H / DIV_Y;
    const dpr = W / Math.max(1, screen.clientWidth);
    g2d.beginPath();
    for (let j = 0; j <= total; j++) {
      const v = arr[j % SAMPLES];
      const x = (j / total) * W;
      const y = H / 2 - (v / vdiv) * py;
      if (j === 0) g2d.moveTo(x, y); else g2d.lineTo(x, y);
    }
    g2d.lineJoin = 'round';
    g2d.strokeStyle = color;
    g2d.globalAlpha = 0.18;
    g2d.lineWidth = 6 * dpr;
    g2d.stroke();
    g2d.globalAlpha = 1;
    g2d.lineWidth = 1.7 * dpr;
    g2d.stroke();
  }

  function drawMarker(vdivColor, label, y) {
    const H = canvas.height;
    const dpr = canvas.width / Math.max(1, screen.clientWidth);
    const yy = Math.max(8 * dpr, Math.min(H - 8 * dpr, y));
    g2d.fillStyle = vdivColor;
    g2d.beginPath();
    g2d.moveTo(0, yy - 6 * dpr); g2d.lineTo(9 * dpr, yy); g2d.lineTo(0, yy + 6 * dpr); g2d.closePath();
    g2d.fill();
    g2d.font = `600 ${10 * dpr}px 'JetBrains Mono', monospace`;
    g2d.fillText(label, 11 * dpr, yy + 3.5 * dpr);
  }

  function drawScope() {
    if (finaleRunning) return;   // the finale owns the canvas
    if (!sim) recompute();
    drawGrid(1);
    if (sim.ch2) drawTrace(sim.ch2, view.v2, TEAL);
    drawTrace(sim.ch1, view.v1, PURPLE);
    drawMarker(PURPLE, '1', canvas.height / 2 - 2);
    if (sim.ch2) drawMarker(TEAL, '2', canvas.height / 2 + 14 * (canvas.width / Math.max(1, screen.clientWidth)));
  }

  function renderReadouts() {
    const f = CONTENT.freqs[st.fi];
    rFreq.textContent = fmtHz(f);
    rC1.textContent = `${sim.ch1Vpp.toFixed(2)} V`;
    scaleC1.textContent = `CH1 ${fmtVdiv(view.v1)}/div`;
    scaleTb.textContent = `${fmtTime(2 / (f * DIV_X))}/div`;
    if (sim.ch2) {
      rC2.textContent = `${sim.ch2Vpp.toFixed(2)} V`;
      rGain.textContent = sim.clipped ? '—' : (sim.ch1Vpp > 0 ? (sim.ch2Vpp / sim.ch1Vpp).toFixed(2) : '—');
      scaleC2.textContent = `CH2 ${fmtVdiv(view.v2)}/div`;
    } else {
      rC2.textContent = '—';
      rGain.textContent = '—';
      scaleC2.textContent = 'CH2 OFF';
    }
    const clip = !!(sim.ch2 && sim.clipped);
    const wasHidden = clipTag.hidden;
    clipTag.hidden = !clip;
    if (clip && wasHidden) replay(clipTag, 'is-pop');
    root.querySelector('.ft-read.is-gain').classList.toggle('is-clipped', clip);
    noSig.hidden = !!sim.ch2 || finaleQueued;
  }

  function refresh() {
    recompute();
    renderReadouts();
    drawScope();
  }

  // ── generator controls ─────────────────────────────────
  function renderGen() {
    for (const b of root.querySelectorAll('.ft-wave')) b.classList.toggle('is-on', b.dataset.w === st.wave);
    for (const b of root.querySelectorAll('.ft-amp')) b.classList.toggle('is-on', Number(b.dataset.i) === st.ai);
    range.value = String(st.fi);
    freqVal.textContent = fmtHz(CONTENT.freqs[st.fi]);
    const ang = -135 + (st.fi * 270) / (CONTENT.freqs.length - 1);
    knobPtr.setAttribute('transform', `rotate(${ang} 50 50)`);
    for (const l of root.querySelectorAll('.ft-knob__ticks line')) l.classList.toggle('is-on', Number(l.dataset.i) <= st.fi);
    const n = CONTENT.freqs.length - 1;
    for (const b of root.querySelectorAll('.ft-step')) b.disabled = finaleQueued || (Number(b.dataset.d) < 0 ? st.fi <= 0 : st.fi >= n);
  }
  function genChanged() { save(); renderGen(); refresh(); }
  function setFreq(i) {
    const n = Math.max(0, Math.min(CONTENT.freqs.length - 1, i));
    if (n === st.fi) return;
    st.fi = n;
    genChanged();
  }

  for (const b of root.querySelectorAll('.ft-wave')) on(b, 'click', () => { if (st.wave !== b.dataset.w) { st.wave = b.dataset.w; genChanged(); } });
  for (const b of root.querySelectorAll('.ft-amp')) on(b, 'click', () => { const i = Number(b.dataset.i); if (st.ai !== i) { st.ai = i; genChanged(); } });
  for (const b of root.querySelectorAll('.ft-step')) on(b, 'click', () => setFreq(st.fi + Number(b.dataset.d)));
  on(range, 'input', () => setFreq(Number(range.value)));
  on($('.ft-knob'), 'wheel', (e) => { e.preventDefault(); setFreq(st.fi + (e.deltaY < 0 ? 1 : -1)); }, { passive: false });

  // ── modules (patching) ─────────────────────────────────
  function renderMods() {
    for (const k of KEYS) {
      const col = root.querySelector(`.ft-modcol[data-m="${k}"]`);
      const btn = col.querySelector('.ft-mod');
      const isOn = st.patched === k;
      col.classList.toggle('is-patched', isOn);
      btn.setAttribute('aria-pressed', String(isOn));
      btn.classList.toggle('is-solved', st.cards[k].solved);
      col.querySelector('.ft-mod__state').textContent = st.cards[k].solved ? 'IDENTIFIED' : isOn ? 'CONNECTED' : 'IDLE';
    }
  }
  for (const k of KEYS) {
    on(root.querySelector(`.ft-mod[data-m="${k}"]`), 'click', () => {
      if (finaleQueued) return;
      st.patched = st.patched === k ? null : k;
      save();
      renderMods();
      refresh();
    });
  }

  // ── spec cards ─────────────────────────────────────────
  const cardEl = (k) => root.querySelector(`.ft-card[data-m="${k}"]`);
  const ready = (c) => c.type && c.filter && /^\d{1,3}$/.test(c.gain) && Number(c.gain) >= 1 && (c.filter === 'NONE' || c.cutoff);

  function renderCard(k) {
    const c = st.cards[k];
    const el = cardEl(k);
    const lock = c.solved || !!checking[k];
    el.classList.toggle('is-solved', c.solved);
    for (const b of el.querySelectorAll('.ft-type button')) { b.classList.toggle('is-on', b.dataset.v === c.type); b.disabled = lock; }
    for (const b of el.querySelectorAll('.ft-filter button')) { b.classList.toggle('is-on', b.dataset.v === c.filter); b.disabled = lock; }
    const gain = el.querySelector('.ft-gain');
    if (gain.value !== c.gain) gain.value = c.gain;
    gain.disabled = lock;
    const cut = el.querySelector('.ft-cutoff');
    cut.value = c.filter === 'NONE' || !c.cutoff ? '' : String(c.cutoff);
    cut.disabled = lock || c.filter === 'NONE';
    const btn = el.querySelector('.ft-verify');
    btn.disabled = lock || !ready(c);
    btn.textContent = c.solved ? '✓ Identified' : checking[k] ? 'Checking…' : 'Verify';
    btn.classList.toggle('bb-btn--green', c.solved);
    btn.classList.toggle('bb-btn--gradient', !c.solved);
    const msg = el.querySelector('.ft-card__msg');
    if (c.solved) { msg.className = 'ft-card__msg is-ok'; msg.textContent = 'Module identified.'; }
  }
  const renderCards = () => KEYS.forEach(renderCard);

  for (const k of KEYS) {
    const el = cardEl(k);
    const c = st.cards[k];
    const edited = () => {
      const msg = el.querySelector('.ft-card__msg');
      if (!c.solved && msg.classList.contains('is-bad')) { msg.className = 'ft-card__msg'; msg.textContent = ''; }
      save();
      renderCard(k);
    };
    for (const b of el.querySelectorAll('.ft-type button')) on(b, 'click', () => { if (c.solved) return; c.type = b.dataset.v; edited(); });
    for (const b of el.querySelectorAll('.ft-filter button')) on(b, 'click', () => { if (c.solved) return; c.filter = b.dataset.v; edited(); });
    const gain = el.querySelector('.ft-gain');
    on(gain, 'input', () => {
      const clean = gain.value.replace(/\D/g, '').slice(0, 3);
      if (gain.value !== clean) gain.value = clean;
      c.gain = clean;
      edited();
    });
    on(gain, 'keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); verify(k); } });
    on(el.querySelector('.ft-cutoff'), 'change', (e) => {
      const v = Number(e.target.value);
      c.cutoff = CONTENT.cutoffs.includes(v) ? v : null;
      edited();
    });
    on(el.querySelector('.ft-verify'), 'click', () => verify(k));
  }

  const allSolved = () => KEYS.every((k) => st.cards[k].solved);

  async function verify(k) {
    const c = st.cards[k];
    if (c.solved || checking[k] || !ready(c) || finaleQueued) return;
    checking[k] = true;
    renderCard(k);
    const value = `${c.type}|${Number(c.gain)}|${c.filter}|${c.filter === 'NONE' ? 0 : c.cutoff}`;
    let ok = false;
    try { ok = await ctx.checkAnswer(k, value); } catch { ok = false; }
    if (dead) return;
    checking[k] = false;
    const el = cardEl(k);
    const msg = el.querySelector('.ft-card__msg');
    if (ok) {
      c.solved = true;
      save();
      renderCard(k);
      renderMods();
      replay(root.querySelector(`.ft-mod[data-m="${k}"] .ft-led`), 'is-flare');
      el.classList.remove('is-wrong');
      msg.className = 'ft-card__msg is-ok';
      replay(el, 'is-glow');
      const n = KEYS.filter((x) => st.cards[x].solved).length;
      if (allSolved()) {
        renderHints();
        queueFinale(700);
      } else {
        setFb('success', `✅ ${NAME[k]} identified. ${n} of ${KEYS.length} modules done.`);
      }
    } else {
      renderCard(k);
      replay(el, 'is-wrong');
      msg.className = 'ft-card__msg is-bad';
      msg.textContent = 'Not quite.';
    }
  }

  // ── finale: XY mode, "BLACK BOX" traced by the beam ─────
  function buildSegments() {
    const ADV = 5.6, SPACE = 3.2, GH = 6;
    const chars = [...CONTENT.finaleText];
    let width = 0;
    chars.forEach((ch, i) => { width += ch === ' ' ? SPACE : (i === chars.length - 1 ? 4 : ADV); });
    const segs = [];
    let x0 = 0;
    for (const ch of chars) {
      if (ch === ' ') { x0 += SPACE; continue; }
      for (const line of CONTENT.glyphs[ch] || []) {
        for (let i = 1; i < line.length; i++) {
          segs.push({ ax: x0 + line[i - 1][0], ay: line[i - 1][1], bx: x0 + line[i][0], by: line[i][1] });
        }
      }
      x0 += ADV;
    }
    let acc = 0;
    for (const s of segs) { s.len = Math.hypot(s.bx - s.ax, s.by - s.ay); s.start = acc; acc += s.len; }
    return { segs, total: acc, width, height: GH };
  }

  function drawFinale(fin, now, progress) {
    const W = canvas.width, H = canvas.height;
    const dpr = W / Math.max(1, screen.clientWidth);
    drawGrid(0.55);
    const scale = Math.min((W * 0.84) / fin.width, (H * 0.36) / fin.height);
    const ox = (W - fin.width * scale) / 2;
    const oy = (H - fin.height * scale) / 2;
    const P = (x, y) => [ox + x * scale, oy + y * scale];
    const drawn = progress * fin.total;
    let head = null;
    g2d.lineCap = 'round';
    g2d.lineJoin = 'round';
    for (const s of fin.segs) {
      if (s.start >= drawn) break;
      const f = Math.min(1, (drawn - s.start) / s.len);
      const [ax, ay] = P(s.ax, s.ay);
      const [bx, by] = P(s.ax + (s.bx - s.ax) * f, s.ay + (s.by - s.ay) * f);
      const tDrawn = fin.t0 + ((s.start + s.len * f) / fin.total) * TRACE_MS;
      const glow = Math.exp(-Math.max(0, now - tDrawn) / 450);   // phosphor afterglow
      g2d.strokeStyle = TEAL;
      g2d.beginPath(); g2d.moveTo(ax, ay); g2d.lineTo(bx, by);
      g2d.globalAlpha = 0.12 + 0.25 * glow; g2d.lineWidth = (9 + 6 * glow) * dpr; g2d.stroke();
      g2d.globalAlpha = 0.6 + 0.4 * glow; g2d.lineWidth = 2.4 * dpr; g2d.stroke();
      if (glow > 0.6) { g2d.strokeStyle = '#d9fff5'; g2d.globalAlpha = glow - 0.4; g2d.lineWidth = 1.1 * dpr; g2d.stroke(); }
      head = [bx, by];
    }
    g2d.globalAlpha = 1;
    if (head && progress < 1) {
      const r = 14 * dpr;
      const grad = g2d.createRadialGradient(head[0], head[1], 0, head[0], head[1], r);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.25, 'rgba(0,212,170,.9)');
      grad.addColorStop(1, 'rgba(0,212,170,0)');
      g2d.fillStyle = grad;
      g2d.beginPath(); g2d.arc(head[0], head[1], r, 0, Math.PI * 2); g2d.fill();
    }
  }

  let finale = null;
  function paintFinalFrame() {
    if (!finale) finale = { ...buildSegments(), t0: -1e9 };
    drawFinale(finale, 0, 1);
  }

  function enterFinaleLook() {
    finaleRunning = true;
    root.classList.add('is-finale');
    modeTag.textContent = 'X–Y';
    modeTag.classList.add('is-xy');
    clipTag.hidden = true;
    noSig.hidden = true;
    scaleC1.textContent = 'X · CH1';
    scaleC2.textContent = 'Y · CH2';
    scaleTb.textContent = 'XY MODE';
    hintBtn.hidden = true;
    renderGen();
  }

  function queueFinale(delay) {
    if (finaleQueued) return;
    finaleQueued = true;
    setFb('success', '✅ All three modules identified. Receiving the final transmission…');
    later(runFinale, delay);
  }

  function runFinale() {
    enterFinaleLook();
    try { screen.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch { /* old browsers */ }
    finale = { ...buildSegments(), t0: 0 };
    const step = (now) => {
      if (!finale.t0) finale.t0 = now;
      const t = now - finale.t0;
      drawFinale(finale, now, Math.min(1, t / TRACE_MS));
      if (t < TRACE_MS + SETTLE_MS) frame(step);
      else {
        finaleDone = true;
        doneTxt.classList.add('is-show');
        later(callComplete, COMPLETE_MS);
      }
    };
    frame(step);
  }

  function callComplete() {
    if (st.completed) return;
    st.completed = true;
    save();
    ctx.complete();
  }

  // ── hints ──────────────────────────────────────────────
  function renderHints() {
    hintsBox.innerHTML = st.hints.map((_, i) => `
      <div class="ft-hint"><span class="ft-hint__tag bb-mono">HINT ${i + 1}${costs[i] != null ? ` · −${costs[i]}` : ''}</span>
      <span class="ft-hint__txt"></span></div>`).join('');
    hintsBox.querySelectorAll('.ft-hint__txt').forEach((el, i) => { el.textContent = st.hints[i]; });
    const n = st.hints.length + 1;
    if (allSolved() || n > maxHints) hintBtn.hidden = true;
    else {
      hintBtn.hidden = false;
      const c = costs[n - 1];
      hintBtn.textContent = `💡 Stuck? Buy hint ${n} of ${maxHints}${c != null ? ` · −${c} points` : ''}`;
    }
  }
  function openModal() {
    const n = st.hints.length + 1;
    if (allSolved() || n > maxHints) return;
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
  on($('.ft-modal__x'), 'click', closeModal);
  on($('.ft-modal__cancel'), 'click', closeModal);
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
      st.hints.push(res.hint);
      save();
      renderHints();
      const c = res.cost != null ? res.cost : costs[st.hints.length - 1];
      setFb('info', `💡 Hint ${st.hints.length} unlocked${c != null ? ` (−${c} points)` : ''}.`);
    } else if (res && res.reason === 'no-points') {
      setFb('warning', 'Not enough points to buy this hint yet.');
    } else if (res && res.reason === 'no-hints-left') {
      hintBtn.hidden = true;
      setFb('warning', 'No hints left for this game.');
    } else {
      setFb('warning', 'Could not buy the hint right now. Try again.');
    }
  });

  // ── canvas sizing ──────────────────────────────────────
  function onResize() {
    if (dead || !sizeCanvas()) return;
    if (finaleDone || (finaleQueued && st.completed)) paintFinalFrame();
    else if (!finaleRunning) drawScope();
    // while the finale animates, its own frames redraw at the new size
  }
  if (typeof ResizeObserver === 'function') {
    ro = new ResizeObserver(() => onResize());
    ro.observe(screen);
  } else {
    on(window, 'resize', onResize);
  }

  // ── initial render / restore ───────────────────────────
  renderGen();
  renderMods();
  renderCards();
  renderHints();
  recompute();
  renderReadouts();
  sizeCanvas();
  if (allSolved()) {
    if (st.completed) {
      // already finished (only happens in the standalone preview): show the end state
      finaleQueued = true;
      finaleDone = true;
      enterFinaleLook();
      doneTxt.classList.add('is-show');
      setFb('success', '✅ Final transmission received.');
      paintFinalFrame();
    } else {
      queueFinale(400);
      drawScope();
    }
  } else {
    drawScope();
  }

  return { unmount: cleanup };
}
