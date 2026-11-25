import { CONTENT } from './content.js';

export const meta = {
  id: 'mini-morse-riddles',
  kind: 'mini',
  title: 'The Riddle Wire',
  answerKeys: CONTENT.riddles.map((r) => `riddle-${r.n}`),
  estimatedMinutes: 5,
};

// Same as the server: 5 wrong in a row on one key → 15 s cooldown (lib/config.ts COOLDOWN_MS).
const LOCK_AFTER = 5;
const LOCK_MS = 15_000;

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Draws the Morse string as glowing dots and dashes (letters separated by gaps).
function morseHtml(code) {
  return code.split(' ').map((letter) => `<span class="mr-letter">${[...letter].map((s) =>
    `<span class="${s === '.' ? 'mr-dot' : 'mr-dash'}"></span>`).join('')}</span>`).join('');
}

const WIRE_ART = `<svg class="mr-art" viewBox="0 0 200 120" preserveAspectRatio="none" aria-hidden="true">
  <path d="M0 90 H40 L55 75 H95 L110 90 H200"/><path d="M150 0 V30 L165 45 V120"/><path d="M0 20 H30 L45 35 H70"/>
  <circle cx="55" cy="75" r="3"/><circle cx="110" cy="90" r="3"/><circle cx="165" cy="45" r="3"/><circle cx="70" cy="35" r="3"/>
</svg>`;

export function mount(root, ctx) {
  root.classList.add('game-mini-morse-riddles');
  const riddles = CONTENT.riddles;
  const total = riddles.length;
  const timers = new Set();
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };
  let tick = 0;

  // ── state (restored from ctx.progress) ──
  const saved = ctx.progress.get() || {};
  const valid = new Set(riddles.map((r) => r.n));
  const state = {
    solved: Array.isArray(saved.solved) ? [...new Set(saved.solved.filter((n) => valid.has(n)))] : [],
    typed: saved.typed && typeof saved.typed === 'object' ? saved.typed : {},
    locks: saved.locks && typeof saved.locks === 'object' ? saved.locks : {},
    streak: saved.streak && typeof saved.streak === 'object' ? saved.streak : {},
  };
  const save = () => ctx.progress.set({ solved: state.solved, typed: state.typed, locks: state.locks, streak: state.streak });
  const busy = new Set();
  let completed = false;

  // ── markup ──
  root.innerHTML = `
    <div class="bb-badge bb-badge--clickable mr-badge" role="button" tabindex="0">${esc(CONTENT.badge)}</div>
    <p class="bb-subtitle">${esc(CONTENT.subtitle)}</p>
    <div class="bb-instructions">
      <div class="bb-rule"><span>🎯</span><span>Each card describes <strong>one everyday electronic device</strong>. Type its name and press <strong>Submit</strong>.</span></div>
      <div class="bb-rule"><span>📡</span><span>The dots and dashes are a <strong>second clue</strong>. Sometimes they say it all, sometimes they're shorthand, sometimes they only <strong>point</strong>.</span></div>
      <div class="bb-rule"><span>🧠</span><span>No electronics degree needed. Think of things you use every day.</span></div>
      <div class="bb-rule"><span>🚨</span><span><strong>5 wrong guesses in a row</strong> on one card jams that card for 15 seconds.</span></div>
      <div class="bb-rule"><span>✅</span><span>Solve <strong>all ${total} cards</strong> to cut the wire.</span></div>
    </div>
    <div class="mr-stats">
      <div class="bb-stat"><div class="bb-stat__val mr-count">0/${total}</div><div class="bb-stat__lbl">Solved</div></div>
      <div class="bb-pips">${riddles.map((r) => `<span class="bb-pip" data-n="${r.n}">${r.n}</span>`).join('')}</div>
    </div>
    <div class="mr-grid">
      ${riddles.map((r) => `
        <div class="bb-card mr-card" data-n="${r.n}">
          ${WIRE_ART}
          <div class="mr-card__head">
            <span class="bb-label">Riddle ${String(r.n).padStart(2, '0')}</span>
            <span class="mr-card__status" aria-hidden="true"></span>
          </div>
          <div class="mr-poem">${r.lines.map((l) => `<div>${esc(l)}</div>`).join('')}</div>
          ${r.hidden ? `<div class="bb-hidden-hint mr-hidden">${esc(r.hidden)}</div>` : ''}
          <div class="mr-signal" title="Signal">
            <span class="mr-signal__lbl bb-mono">SIGNAL</span>
            <span class="mr-signal__code">${morseHtml(r.morse)}</span>
          </div>
          <div class="mr-row">
            <input class="bb-input mr-input" type="text" autocomplete="off" spellcheck="false" maxlength="30" placeholder="Name the device…" aria-label="Answer for riddle ${r.n}" />
            <button class="bb-btn bb-btn--primary mr-submit" type="button">Submit</button>
          </div>
          <div class="mr-card__msg"></div>
          <div class="bb-flash"></div>
        </div>`).join('')}
    </div>
    <div class="bb-feedback mr-feedback"></div>

    <div class="mr-modal" hidden>
      <div class="mr-modal__panel" role="dialog" aria-modal="true" aria-label="Morse key">
        <button class="mr-modal__close" type="button" aria-label="Close">×</button>
        <div class="bb-label">Intercepted codebook</div>
        <div class="mr-modal__title">Morse Key</div>
        <div class="mr-modal__note">· = short pulse &nbsp; — = long pulse &nbsp; · a gap separates letters</div>
        <div class="mr-key">
          ${Object.entries(CONTENT.morseKey).map(([ch, code]) => `
            <div class="mr-key__cell"><span class="mr-key__ch">${ch}</span><span class="mr-key__code">${morseHtml(code)}</span></div>`).join('')}
        </div>
      </div>
    </div>
  `;

  const $ = (sel) => root.querySelector(sel);
  const on = (el, ev, fn) => el.addEventListener(ev, fn, { signal: ctx.signal });
  const cards = new Map([...root.querySelectorAll('.mr-card')].map((el) => [+el.dataset.n, el]));
  const feedback = $('.mr-feedback');
  const modal = $('.mr-modal');
  const badge = $('.mr-badge');

  function setFeedback(kind, text) {
    feedback.className = 'bb-feedback mr-feedback' + (kind ? ' is-' + kind : '');
    feedback.textContent = text || '';
  }
  function replay(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  const lockLeft = (n) => Math.max(0, (state.locks[n] || 0) - Date.now());

  // ── render ──
  function renderCard(n) {
    const el = cards.get(n);
    const input = el.querySelector('.mr-input');
    const btn = el.querySelector('.mr-submit');
    const msg = el.querySelector('.mr-card__msg');
    const solved = state.solved.includes(n);
    const left = lockLeft(n);
    el.classList.toggle('is-solved', solved);
    el.classList.toggle('is-locked', !solved && left > 0);
    el.querySelector('.mr-card__status').textContent = solved ? '✓' : '';
    if (solved) {
      input.value = state.typed[n] || input.value;
      input.classList.add('is-correct');
      input.disabled = true;
      btn.disabled = true;
      btn.textContent = 'Solved';
      msg.textContent = '';
    } else if (left > 0) {
      input.disabled = true;
      btn.disabled = true;
      btn.textContent = `🔒 ${Math.ceil(left / 1000)}s`;
      msg.className = 'mr-card__msg is-lock';
      msg.textContent = 'Line jammed. Re-read the verse while it cools down.';
    } else {
      input.disabled = false;
      btn.disabled = busy.has(n);
      btn.textContent = busy.has(n) ? '…' : 'Submit';
      if (msg.classList.contains('is-lock')) { msg.className = 'mr-card__msg'; msg.textContent = ''; }
    }
  }
  function renderStats() {
    $('.mr-count').textContent = `${state.solved.length}/${total}`;
    root.querySelectorAll('.bb-pip').forEach((p) => p.classList.toggle('is-done', state.solved.includes(+p.dataset.n)));
  }
  function renderAll() { riddles.forEach((r) => renderCard(r.n)); renderStats(); }

  // Countdown for jammed cards (runs only while some card is locked).
  function ensureTick() {
    if (tick) return;
    tick = setInterval(() => {
      let anyLocked = false;
      riddles.forEach((r) => {
        if (state.locks[r.n]) {
          if (lockLeft(r.n) > 0) anyLocked = true;
          else { delete state.locks[r.n]; state.streak[r.n] = 0; save(); }
          renderCard(r.n);
        }
      });
      if (!anyLocked) { clearInterval(tick); tick = 0; }
    }, 250);
  }

  // ── submit ──
  async function submit(n) {
    const el = cards.get(n);
    const input = el.querySelector('.mr-input');
    const msg = el.querySelector('.mr-card__msg');
    if (busy.has(n) || state.solved.includes(n) || lockLeft(n) > 0) return;
    const value = input.value.trim();
    if (!value) { replay(input, 'is-wrong'); input.focus(); return; }
    busy.add(n);
    renderCard(n);
    let ok = false;
    try { ok = await ctx.checkAnswer(`riddle-${n}`, value); } catch { ok = false; }
    busy.delete(n);
    if (ok) {
      if (!state.solved.includes(n)) state.solved.push(n);
      state.typed[n] = value.toUpperCase();
      state.streak[n] = 0;
      save();
      renderCard(n);
      renderStats();
      replay(el, 'is-pop');
      msg.className = 'mr-card__msg is-ok';
      msg.textContent = 'Signal cleared.';
      const done = state.solved.length;
      if (done >= total) finish();
      else setFeedback('success', `✅ Riddle ${n} solved. ${total - done} to go.`);
    } else {
      state.streak[n] = (state.streak[n] || 0) + 1;
      input.classList.remove('is-correct');
      replay(input, 'is-wrong');
      replay(el.querySelector('.bb-flash'), 'is-flash');
      if (state.streak[n] >= LOCK_AFTER) {
        state.locks[n] = Date.now() + LOCK_MS;
        setFeedback('warning', `⏱ Riddle ${n} is jammed for 15 seconds. Work on another card meanwhile.`);
        ensureTick();
      } else {
        const tries = LOCK_AFTER - state.streak[n];
        msg.className = 'mr-card__msg is-bad';
        msg.textContent = `Not this one. ${tries} ${tries === 1 ? 'try' : 'tries'} before the line jams.`;
        if (state.streak[n] >= 3) setFeedback('warning', '💡 Stuck? The dots and dashes on the card are a real clue, and the page may have a key for them.');
      }
      save();
      renderCard(n);
    }
  }

  function finish() {
    setFeedback('success', '✅ All six devices named. The wire goes quiet…');
    root.querySelector('.mr-grid').classList.add('is-done');
    later(() => { if (!completed) { completed = true; ctx.complete(); } }, 1200);
  }

  cards.forEach((el, n) => {
    const input = el.querySelector('.mr-input');
    on(el.querySelector('.mr-submit'), 'click', () => submit(n));
    on(input, 'keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(n); } });
    on(input, 'input', () => {
      input.classList.remove('is-wrong');
      const msg = el.querySelector('.mr-card__msg');
      if (msg.classList.contains('is-bad')) { msg.className = 'mr-card__msg'; msg.textContent = ''; }
    });
  });

  // ── Morse key modal (opened by the amber badge) ──
  const openModal = () => { modal.hidden = false; };
  const closeModal = () => { modal.hidden = true; };
  on(badge, 'click', openModal);
  on(badge, 'keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openModal(); } });
  on($('.mr-modal__close'), 'click', closeModal);
  on(modal, 'click', (e) => { if (e.target === modal) closeModal(); });
  on(document, 'keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) closeModal(); });

  renderAll();
  if (Object.keys(state.locks).length) ensureTick();
  if (state.solved.length >= total) finish();

  return {
    unmount() {
      timers.forEach(clearTimeout);
      timers.clear();
      if (tick) { clearInterval(tick); tick = 0; }
    },
  };
}
