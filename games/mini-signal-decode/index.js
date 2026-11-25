import { CONTENT, asciiTable } from './content.js';

export const meta = {
  id: 'mini-signal-decode',
  kind: 'mini',
  title: 'Signal Decode',
  answerKeys: ['word'],
  estimatedMinutes: 5,
};

// Same as the server: 5 wrong in a row → 15 s cooldown (lib/config.ts COOLDOWN_MS).
const LOCK_AFTER = 5;
const LOCK_MS = 15_000;
const NUDGE_AFTER = 3;

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function mount(root, ctx) {
  root.classList.add('game-mini-signal-decode');
  const rows = CONTENT.rows;
  const timers = new Set();
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };
  let tick = 0;

  // ── state (restored from ctx.progress) ──
  const saved = ctx.progress.get() || {};
  const state = {
    solved: saved.solved === true,
    typed: typeof saved.typed === 'string' ? saved.typed : '',
    wrong: Number.isInteger(saved.wrong) && saved.wrong > 0 ? saved.wrong : 0,
    streak: Number.isInteger(saved.streak) && saved.streak > 0 ? saved.streak : 0,
    lockUntil: typeof saved.lockUntil === 'number' ? saved.lockUntil : 0,
  };
  const save = () => ctx.progress.set({ ...state });
  let busy = false;
  let completed = false;

  // ── markup ──
  root.innerHTML = `
    <p class="bb-subtitle">${esc(CONTENT.subtitleBefore)}<span class="sd-secret">${esc(CONTENT.secretWord)}</span>${esc(CONTENT.subtitleAfter)}</p>
    <div class="bb-hidden-hint sd-hint-top">${esc(CONTENT.hidden.binary)}</div>
    <div class="bb-instructions">
      <div class="bb-rule"><span>🎯</span><span>Every row of <strong>8 lights</strong> is <strong>one letter</strong>, written the way computers store text.</span></div>
      <div class="bb-rule"><span>🔀</span><span>The machine <strong>scrambled</strong> the letters on the way out. Decoding them is only half the job.</span></div>
      <div class="bb-rule"><span>👁</span><span>There is <strong>more on this page than meets the eye</strong>.</span></div>
      <div class="bb-rule"><span>🚨</span><span><strong>5 wrong answers in a row</strong> lock the receiver for 15 seconds.</span></div>
      <div class="bb-rule"><span>✅</span><span>Type the recovered word and press <strong>Submit</strong>.</span></div>
    </div>
    <div class="bb-stats">
      <div class="bb-stat"><div class="bb-stat__val">${rows.length}</div><div class="bb-stat__lbl">Rows</div></div>
      <div class="bb-stat"><div class="bb-stat__val">${rows.length * 8}</div><div class="bb-stat__lbl">Bits</div></div>
      <div class="bb-stat"><div class="bb-stat__val sd-wrong">0</div><div class="bb-stat__lbl">Wrong</div></div>
    </div>
    <div class="sd-panel-wrap">
      <div class="sd-panel">
        <div class="sd-panel__bar">
          <span class="sd-dot"></span>
          <span class="bb-mono">RX BUFFER · ${rows.length} × 8</span>
          <span class="sd-panel__status bb-mono">RECEIVING</span>
        </div>
        <div class="sd-rows">
          ${rows.map((r, i) => `
            <div class="sd-row${r.bar ? ' is-bar' : ''}" data-i="${i}">
              <span class="sd-row__lbl bb-mono">${esc(r.label)}</span>
              <span class="sd-leds">${[...r.bits].map((b, k) =>
                `<span class="sd-led${b === '1' ? ' is-on' : ''}" style="--d:${(i * 8 + k) * 22}ms"></span>`).join('')}</span>
            </div>`).join('')}
        </div>
        <div class="bb-hidden-hint sd-hint-panel">${esc(CONTENT.hidden.activeLow)}</div>
      </div>
      <div class="bb-flash"></div>
    </div>
    <div class="bb-penalty sd-penalty">
      <div class="bb-penalty__title">⏱ Receiver locked: too many wrong words in a row</div>
      <div class="bb-penalty__count sd-penalty__count">15</div>
    </div>
    <div class="sd-answer">
      <input class="bb-input sd-input" type="text" autocomplete="off" spellcheck="false" maxlength="16" placeholder="Recovered word…" aria-label="Recovered word" />
      <button class="bb-btn bb-btn--gradient sd-submit" type="button">Submit</button>
    </div>
    <div class="bb-hidden-hint sd-hint-order">${esc(CONTENT.hidden.order)}</div>
    <div class="bb-feedback sd-feedback"></div>

    <div class="sd-modal" hidden>
      <div class="sd-modal__panel" role="dialog" aria-modal="true" aria-label="ASCII table">
        <button class="sd-modal__close" type="button" aria-label="Close">×</button>
        <div class="bb-label">Decoder ring</div>
        <div class="sd-modal__title">ASCII: capital letters</div>
        <div class="sd-modal__note">Each letter has a number, and each number has an 8-bit binary form.</div>
        <div class="sd-table">
          ${asciiTable().map((r) => `
            <div class="sd-table__cell"><span class="sd-table__ch">${r.ch}</span><span class="sd-table__dec">${r.dec}</span><span class="sd-table__bin">${r.bin}</span></div>`).join('')}
        </div>
      </div>
    </div>
  `;

  const $ = (sel) => root.querySelector(sel);
  const on = (el, ev, fn) => el.addEventListener(ev, fn, { signal: ctx.signal });
  const input = $('.sd-input');
  const btn = $('.sd-submit');
  const feedback = $('.sd-feedback');
  const panel = $('.sd-panel');
  const flash = $('.bb-flash');
  const penalty = $('.sd-penalty');
  const modal = $('.sd-modal');

  function setFeedback(kind, text) {
    feedback.className = 'bb-feedback sd-feedback' + (kind ? ' is-' + kind : '');
    feedback.textContent = text || '';
  }
  function replay(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  const lockLeft = () => Math.max(0, state.lockUntil - Date.now());
  const nudge = () => setFeedback('warning', '💡 Psst… there is hidden help here. Some text only shows when you hover over it or select it, and one ordinary word in the opening line is more than it seems.');

  // ── render ──
  function render() {
    const left = lockLeft();
    $('.sd-wrong').textContent = String(state.wrong);
    penalty.classList.toggle('is-show', !state.solved && left > 0);
    $('.sd-penalty__count').textContent = String(Math.ceil(left / 1000));
    if (state.solved) {
      input.value = state.typed;
      input.classList.add('is-correct');
      input.disabled = true;
      btn.disabled = true;
      btn.textContent = 'Decoded';
      panel.classList.add('is-solved');
      $('.sd-panel__status').textContent = 'DECODED';
    } else {
      input.disabled = left > 0;
      btn.disabled = busy || left > 0;
      btn.textContent = busy ? 'Checking…' : 'Submit';
    }
  }

  function ensureTick() {
    if (tick) return;
    tick = setInterval(() => {
      if (lockLeft() <= 0) {
        clearInterval(tick); tick = 0;
        state.lockUntil = 0; state.streak = 0; save();
        render();
        if (!state.solved) { setFeedback('info', 'Receiver back online. Try again.'); input.focus(); }
        return;
      }
      render();
    }, 250);
  }

  // ── submit ──
  async function submit() {
    if (busy || state.solved || lockLeft() > 0) return;
    const value = input.value.trim();
    if (!value) { replay(input, 'is-wrong'); input.focus(); return; }
    busy = true;
    render();
    let ok = false;
    try { ok = await ctx.checkAnswer('word', value); } catch { ok = false; }
    busy = false;
    if (ok) {
      state.solved = true;
      state.typed = value.toUpperCase();
      state.streak = 0;
      save();
      render();
      finish();
      return;
    }
    state.wrong += 1;
    state.streak += 1;
    input.classList.remove('is-correct');
    replay(input, 'is-wrong');
    replay(flash, 'is-flash');
    replay(panel, 'is-glitch');
    if (state.streak >= LOCK_AFTER) {
      state.lockUntil = Date.now() + LOCK_MS;
      setFeedback('error', '❌ Wrong word. The receiver needs 15 seconds to cool down.');
      ensureTick();
    } else if (state.wrong >= NUDGE_AFTER) {
      nudge();
    } else {
      setFeedback('error', '❌ That is not the word. Check every light again.');
    }
    save();
    render();
  }

  function finish() {
    setFeedback('success', '✅ Signal decoded. The machine goes quiet…');
    panel.classList.add('is-solved');
    later(() => { if (!completed) { completed = true; ctx.complete(); } }, 1200);
  }

  on(btn, 'click', submit);
  on(input, 'keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
  on(input, 'input', () => input.classList.remove('is-wrong'));

  // ── secret word → ASCII table ──
  const openModal = () => { modal.hidden = false; };
  const closeModal = () => { modal.hidden = true; };
  on($('.sd-secret'), 'click', openModal);
  on($('.sd-modal__close'), 'click', closeModal);
  on(modal, 'click', (e) => { if (e.target === modal) closeModal(); });
  on(document, 'keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) closeModal(); });

  render();
  if (state.solved) finish();
  else {
    if (lockLeft() > 0) ensureTick();
    else if (state.lockUntil) { state.lockUntil = 0; state.streak = 0; save(); }
    if (state.wrong >= NUDGE_AFTER && !penalty.classList.contains('is-show')) nudge();
  }

  return {
    unmount() {
      timers.forEach(clearTimeout);
      timers.clear();
      if (tick) { clearInterval(tick); tick = 0; }
    },
  };
}
