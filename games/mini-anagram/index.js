import { CONTENT } from './content.js';

export const meta = {
  id: 'mini-anagram',
  kind: 'mini',
  title: 'Anagram Overload',
  answerKeys: CONTENT.words.map((w) => `word-${w.n}`),
  estimatedMinutes: 5,
};

// Same as the server: 5 wrong in a row on one key → 15 s cooldown.
const LOCK_AFTER = 5;
const LOCK_MS = 15_000;
const NUDGE_AFTER = 3;

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function shuffled(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const isPerm = (arr, n) => Array.isArray(arr) && arr.length === n && new Set(arr).size === n && arr.every((v) => Number.isInteger(v) && v >= 0 && v < n);

export function mount(root, ctx) {
  root.classList.add('game-mini-anagram');
  const words = CONTENT.words;
  const total = words.length;
  const timers = new Set();
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };
  let tick = 0;

  // ── state (restored from ctx.progress) ──
  // order[w]  = permutation of tile ids (tile id = index into words[w].letters), the display order
  // picked    = tile ids the player has placed for the current word, in order
  // solved[w] = the accepted spelling, or null
  const saved = ctx.progress.get() || {};
  const state = {
    current: Number.isInteger(saved.current) && saved.current >= 0 && saved.current <= total ? saved.current : 0,
    order: words.map((w, i) => (Array.isArray(saved.order) && isPerm(saved.order[i], w.letters.length)
      ? saved.order[i] : shuffled([...w.letters].map((_, k) => k)))),
    picked: [],
    solved: words.map((_, i) => (Array.isArray(saved.solved) && typeof saved.solved[i] === 'string' ? saved.solved[i] : null)),
    since: typeof saved.since === 'number' ? saved.since : Date.now(),
    wrong: Number.isInteger(saved.wrong) && saved.wrong > 0 ? saved.wrong : 0,
    streak: Number.isInteger(saved.streak) && saved.streak > 0 ? saved.streak : 0,
    lockUntil: typeof saved.lockUntil === 'number' ? saved.lockUntil : 0,
  };
  if (state.current < total) {
    const n = words[state.current].letters.length;
    if (Array.isArray(saved.picked) && saved.picked.every((v) => Number.isInteger(v) && v >= 0 && v < n) && new Set(saved.picked).size === saved.picked.length) {
      state.picked = saved.picked;
    }
  }
  const save = () => ctx.progress.set({
    current: state.current, order: state.order, picked: state.picked, solved: state.solved,
    since: state.since, wrong: state.wrong, streak: state.streak, lockUntil: state.lockUntil,
  });
  save();
  let busy = false;
  let advancing = false;
  let completed = false;

  // ── markup ──
  root.innerHTML = `
    <div class="bb-badge">🔤 ${total} words · help arrives if you wait</div>
    <p class="bb-subtitle">${esc(CONTENT.subtitle)}</p>
    <div class="bb-instructions">
      <div class="bb-rule"><span>🎯</span><span>Each box holds the <strong>scrambled letters</strong> of one electronics word. The tag tells you its <strong>category</strong>.</span></div>
      <div class="bb-rule"><span>🧩</span><span><strong>Click the tiles</strong> (or just type) to build the word. Click a placed letter to send it back. <strong>Shuffle</strong> moves the tiles around.</span></div>
      <div class="bb-rule"><span>⏳</span><span>Stuck? After a while a <strong>hint</strong> appears, and later the <strong>first letter</strong>.</span></div>
      <div class="bb-rule"><span>🕵</span><span>The <strong>last word</strong> carries a <strong>stowaway</strong>: one tile that does not belong.</span></div>
      <div class="bb-rule"><span>🚨</span><span><strong>5 wrong answers in a row</strong> scramble the board for 15 seconds.</span></div>
      <div class="bb-rule"><span>✅</span><span>Solve <strong>all ${total} words</strong>, in order, to restore the labels.</span></div>
    </div>
    <div class="ag-stats">
      <div class="bb-stat"><div class="bb-stat__val ag-count">0/${total}</div><div class="bb-stat__lbl">Solved</div></div>
      <div class="bb-pips">${words.map((w) => `<span class="bb-pip" data-n="${w.n}">${w.n}</span>`).join('')}</div>
      <div class="bb-stat"><div class="bb-stat__val ag-wrong">0</div><div class="bb-stat__lbl">Wrong</div></div>
    </div>
    <div class="ag-box-wrap">
      <div class="ag-box">
        <div class="ag-box__glow" aria-hidden="true"></div>
        <div class="ag-box__head">
          <span class="ag-tag bb-mono"></span>
          <span class="bb-label ag-idx"></span>
        </div>
        <div class="ag-tiles" role="group" aria-label="Scrambled letters"></div>
        <div class="ag-strip" aria-live="polite"></div>
        <div class="ag-help">
          <div class="ag-help__hint"></div>
          <div class="ag-help__first"></div>
        </div>
      </div>
      <div class="bb-flash"></div>
    </div>
    <div class="bb-hidden-hint ag-whisper"></div>
    <div class="bb-penalty ag-penalty">
      <div class="bb-penalty__title">⏱ Board scrambled: too many wrong answers in a row</div>
      <div class="bb-penalty__count ag-penalty__count">15</div>
    </div>
    <div class="ag-actions">
      <button class="bb-btn bb-btn--ghost ag-shuffle" type="button">🔀 Shuffle</button>
      <button class="bb-btn bb-btn--ghost ag-clear" type="button">⌫ Clear</button>
      <button class="bb-btn bb-btn--gradient ag-submit" type="button">Submit</button>
    </div>
    <div class="bb-feedback ag-feedback"></div>
    <div class="ag-done"></div>
  `;

  const $ = (sel) => root.querySelector(sel);
  const on = (el, ev, fn) => el.addEventListener(ev, fn, { signal: ctx.signal });
  const box = $('.ag-box');
  const tilesEl = $('.ag-tiles');
  const strip = $('.ag-strip');
  const flash = $('.bb-flash');
  const feedback = $('.ag-feedback');
  const penalty = $('.ag-penalty');
  const btnSubmit = $('.ag-submit');
  const btnShuffle = $('.ag-shuffle');
  const btnClear = $('.ag-clear');
  const hintEl = $('.ag-help__hint');
  const firstEl = $('.ag-help__first');

  function setFeedback(kind, text) {
    feedback.className = 'bb-feedback ag-feedback' + (kind ? ' is-' + kind : '');
    feedback.textContent = text || '';
  }
  function replay(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  const lockLeft = () => Math.max(0, state.lockUntil - Date.now());
  const word = () => words[state.current];
  // Length of the answer: all tiles, minus the stowaway on a decoy word.
  const need = () => [...word().letters].length - (word().decoy ? 1 : 0);
  const playable = () => state.current < total && !busy && !advancing && lockLeft() <= 0;

  // ── render ──
  function renderWord() {
    if (state.current >= total) return;
    const w = word();
    const letters = [...w.letters];
    $('.ag-tag').textContent = w.category;
    $('.ag-idx').textContent = `Word ${w.n} of ${total}`;
    tilesEl.style.setProperty('--n', String(letters.length));
    tilesEl.innerHTML = state.order[state.current].map((id, k) =>
      `<button class="ag-tile bb-mono" type="button" data-id="${id}" style="--d:${k * 45}ms">${esc(letters[id])}</button>`).join('');
    $('.ag-whisper').textContent = w.whisper || '';
    hintEl.innerHTML = '';
    firstEl.innerHTML = '';
    hintEl.classList.remove('is-show');
    firstEl.classList.remove('is-show');
    box.classList.remove('is-solved');
    renderPicked();
    renderHelp();
  }

  function renderPicked() {
    if (state.current >= total) return;
    const letters = [...word().letters];
    const used = new Set(state.picked);
    tilesEl.querySelectorAll('.ag-tile').forEach((t) => {
      t.classList.toggle('is-used', used.has(Number(t.dataset.id)));
      t.disabled = used.has(Number(t.dataset.id)) || !playable();
    });
    strip.innerHTML = state.picked.length
      ? state.picked.map((id, k) => `<button class="ag-slot bb-mono" type="button" data-k="${k}">${esc(letters[id])}</button>`).join('')
      : '<span class="ag-strip__empty">Click tiles or type to build the word…</span>';
    strip.querySelectorAll('.ag-slot').forEach((s) => { s.disabled = !playable(); });
  }

  function renderHelp() {
    if (state.current >= total) return;
    const w = word();
    const elapsed = Date.now() - state.since;
    if (elapsed >= CONTENT.hintAfterMs && !hintEl.classList.contains('is-show')) {
      hintEl.innerHTML = `<span class="ag-help__lbl bb-mono">HINT</span><span>${esc(w.hint)}</span>`;
      hintEl.classList.add('is-show');
    }
    if (elapsed >= CONTENT.firstLetterAfterMs && !firstEl.classList.contains('is-show')) {
      firstEl.innerHTML = `<span class="ag-help__lbl bb-mono">FIRST LETTER</span><span class="ag-help__letter bb-mono">${esc(w.first)}</span>`;
      firstEl.classList.add('is-show');
    }
  }

  function renderChrome() {
    const done = state.solved.filter(Boolean).length;
    $('.ag-count').textContent = `${done}/${total}`;
    $('.ag-wrong').textContent = String(state.wrong);
    root.querySelectorAll('.bb-pip').forEach((p) => {
      const i = Number(p.dataset.n) - 1;
      p.classList.toggle('is-done', !!state.solved[i]);
      p.classList.toggle('is-active', i === state.current);
    });
    const left = lockLeft();
    penalty.classList.toggle('is-show', state.current < total && left > 0);
    $('.ag-penalty__count').textContent = String(Math.ceil(left / 1000));
    const off = !playable();
    btnShuffle.disabled = off;
    btnClear.disabled = off || state.picked.length === 0;
    btnSubmit.disabled = off || state.current >= total || state.picked.length !== need();
    btnSubmit.textContent = busy ? 'Checking…' : 'Submit';
    box.classList.toggle('is-locked', left > 0);
    $('.ag-done').innerHTML = state.solved.map((s, i) => (s
      ? `<span class="ag-done__chip bb-mono"><span class="ag-done__n">${i + 1}</span>✓ ${esc(s)}</span>` : '')).join('');
  }

  function render() { renderPicked(); renderChrome(); }

  // ── timers: delayed help + lockout countdown ──
  function startTick() {
    if (tick) return;
    tick = setInterval(() => {
      if (state.current >= total) return;
      renderHelp();
      if (state.lockUntil && lockLeft() <= 0) {
        state.lockUntil = 0; state.streak = 0; save();
        setFeedback('info', 'The board settles down. Try again.');
        render();
      } else if (state.lockUntil) {
        renderChrome();
      }
    }, 250);
  }

  // ── actions ──
  function pick(id) {
    if (!playable() || state.picked.includes(id)) return;
    state.picked.push(id);
    save();
    render();
    const slot = strip.lastElementChild;
    if (slot) slot.classList.add('is-new');
  }
  function unpick(k) {
    if (!playable()) return;
    state.picked.splice(k, 1);
    save();
    render();
  }
  function clearPicked() {
    if (!playable()) return;
    state.picked = [];
    save();
    render();
  }
  function shuffleTiles() {
    if (!playable()) return;
    state.order[state.current] = shuffled(state.order[state.current]);
    save();
    renderWord();
    renderChrome();
  }

  async function submit() {
    if (!playable() || state.picked.length === 0) return;
    if (state.picked.length !== need()) {
      replay(strip, 'is-wrong');
      setFeedback('warning', `⚠️ This word has ${need()} letters. You have placed ${state.picked.length}.`);
      return;
    }
    const w = word();
    const letters = [...w.letters];
    const value = state.picked.map((id) => letters[id]).join('');
    busy = true;
    render();
    let ok = false;
    try { ok = await ctx.checkAnswer(`word-${w.n}`, value); } catch { ok = false; }
    busy = false;
    if (ok) {
      state.solved[state.current] = value;
      state.streak = 0;
      state.lockUntil = 0;
      advancing = true;
      save();
      box.classList.add('is-solved');
      strip.querySelectorAll('.ag-slot').forEach((s, k) => { s.classList.add('is-solved'); s.style.setProperty('--d', `${k * 60}ms`); });
      render();
      const last = state.solved.every(Boolean);
      setFeedback('success', last ? '✅ All labels restored. The lab hums back to life…' : `✅ ${value}. Label restored. Next word incoming…`);
      later(() => advance(), 1100);
      return;
    }
    state.wrong += 1;
    state.streak += 1;
    replay(strip, 'is-wrong');
    replay(flash, 'is-flash');
    if (state.streak >= LOCK_AFTER) {
      state.lockUntil = Date.now() + LOCK_MS;
      state.order[state.current] = shuffled(state.order[state.current]);
      state.picked = [];
      setFeedback('error', '❌ Wrong again. A surge scrambled the board: 15 seconds to recover.');
      save();
      renderWord();
      renderChrome();
      return;
    }
    if (state.wrong >= NUDGE_AFTER && state.wrong % 2 === 1) {
      setFeedback('warning', '💡 Psst… some text on this page only shows when you hover over it or select it.');
    } else {
      setFeedback('error', `❌ "${value}" is not the word. Rearrange and try again.`);
    }
    save();
    render();
  }

  function advance() {
    advancing = false;
    // move to the next unsolved word (normally current + 1)
    let next = state.current + 1;
    while (next < total && state.solved[next]) next++;
    state.current = next;
    state.picked = [];
    state.since = Date.now();
    state.streak = 0;
    state.lockUntil = 0;
    save();
    if (state.current >= total) { finish(); return; }
    setFeedback('', '');
    renderWord();
    renderChrome();
  }

  function finish() {
    root.classList.add('is-finished');
    box.classList.add('is-solved');
    $('.ag-tag').textContent = 'All clear';
    $('.ag-idx').textContent = `${total} of ${total}`;
    tilesEl.innerHTML = '';
    strip.innerHTML = '<span class="ag-strip__done">LABELS RESTORED</span>';
    hintEl.classList.remove('is-show');
    firstEl.classList.remove('is-show');
    $('.ag-whisper').textContent = '';
    setFeedback('success', '✅ All labels restored. The lab hums back to life…');
    renderChrome();
    later(() => { if (!completed) { completed = true; ctx.complete(); } }, 1200);
  }

  // ── listeners ──
  on(tilesEl, 'click', (e) => {
    const t = e.target.closest('.ag-tile');
    if (t) pick(Number(t.dataset.id));
  });
  on(strip, 'click', (e) => {
    const s = e.target.closest('.ag-slot');
    if (s) unpick(Number(s.dataset.k));
  });
  on(btnShuffle, 'click', shuffleTiles);
  on(btnClear, 'click', clearPicked);
  on(btnSubmit, 'click', submit);
  on(document, 'keydown', (e) => {
    if (!root.isConnected || state.current >= total) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable)) return;
    if (e.key === 'Enter') {
      if (tag === 'BUTTON') return; // the focused button handles its own Enter
      e.preventDefault(); submit(); return;
    }
    if (e.key === 'Backspace') {
      if (state.picked.length) { e.preventDefault(); unpick(state.picked.length - 1); }
      return;
    }
    if (e.key.length !== 1 || !/[a-z]/i.test(e.key)) return;
    const ch = e.key.toUpperCase();
    const letters = [...word().letters];
    // first unused tile with that letter, in display order
    const id = state.order[state.current].find((i) => letters[i] === ch && !state.picked.includes(i));
    if (id === undefined) { replay(strip, 'is-wrong'); return; }
    pick(id);
  });

  // ── start ──
  if (state.current >= total || state.solved.every(Boolean)) {
    state.current = total;
    save();
    finish();
  } else {
    if (state.lockUntil && lockLeft() <= 0) { state.lockUntil = 0; state.streak = 0; save(); }
    renderWord();
    renderChrome();
    if (lockLeft() > 0) setFeedback('error', '❌ The board is still recovering from the surge.');
    else if (state.wrong >= NUDGE_AFTER) setFeedback('warning', '💡 Psst… some text on this page only shows when you hover over it or select it.');
    startTick();
  }

  return {
    unmount() {
      timers.forEach(clearTimeout);
      timers.clear();
      if (tick) { clearInterval(tick); tick = 0; }
    },
  };
}
