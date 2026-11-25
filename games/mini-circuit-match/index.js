import { CONTENT } from './content.js';

export const meta = {
  id: 'mini-circuit-match',
  kind: 'mini',
  title: 'Circuit ↔ Real World',
  answerKeys: ['pair'],
  estimatedMinutes: 5,
};

// Low-opacity art behind face-up card text: purple circuit traces / teal wireframe globe.
const ART_CIRCUIT = `<svg class="cm-art" viewBox="0 0 120 160" preserveAspectRatio="none" aria-hidden="true">
  <path d="M0 26 H34 L48 40 H86 L98 28 H120"/><path d="M0 128 H28 L42 114 H78 L92 128 H120"/>
  <path d="M60 0 V22 L70 32 V60"/><path d="M104 160 V138 L96 130"/><path d="M14 160 V146 L24 136 H40"/>
  <circle cx="48" cy="40" r="2.6"/><circle cx="86" cy="40" r="2.6"/><circle cx="70" cy="60" r="2.6"/><circle cx="42" cy="114" r="2.6"/><circle cx="96" cy="130" r="2.6"/>
</svg>`;
const ART_SYSTEM = `<svg class="cm-art" viewBox="0 0 120 160" aria-hidden="true">
  <circle cx="60" cy="80" r="46"/><ellipse cx="60" cy="80" rx="20" ry="46"/><ellipse cx="60" cy="80" rx="36" ry="46"/>
  <path d="M14 80 H106"/><path d="M20 58 H100"/><path d="M20 102 H100"/>
</svg>`;
const ART_DOWN = `<svg class="cm-art cm-art--down" viewBox="0 0 120 160" preserveAspectRatio="none" aria-hidden="true">
  <path d="M0 40 H30 L44 54 V106 L30 120 H0"/><path d="M120 40 H90 L76 54 V106 L90 120 H120"/>
  <circle cx="44" cy="54" r="2.6"/><circle cx="76" cy="106" r="2.6"/>
</svg>`;

export function mount(root, ctx) {
  const P = 'game-mini-circuit-match';
  root.classList.add(P);
  const cards = CONTENT.cards;
  const byId = Object.fromEntries(cards.map((c) => [c.id, c]));
  const allIds = cards.map((c) => c.id);
  const totalPairs = cards.length / 2;
  const timers = new Set();
  const intervals = new Set();
  let alive = true;
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); if (alive) fn(); }, ms); timers.add(t); return t; };
  const wait = (ms) => new Promise((res) => later(res, ms));

  const shuffled = (arr) => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };

  // ── state (restored from ctx.progress) ──
  const saved = ctx.progress.get() || {};
  const validLayout = Array.isArray(saved.layout) && saved.layout.length === allIds.length
    && allIds.every((id) => saved.layout.includes(id));
  const state = {
    previewDone: !!saved.previewDone,
    layout: validLayout ? [...saved.layout] : shuffled(allIds),
    matched: Array.isArray(saved.matched) ? [...new Set(saved.matched.filter((id) => byId[id]))] : [],
    streak: Number.isInteger(saved.streak) ? Math.max(0, Math.min(saved.streak, CONTENT.maxWrongStreak - 1)) : 0,
    cooldownUntil: typeof saved.cooldownUntil === 'number' ? saved.cooldownUntil : 0,
  };
  const save = () => ctx.progress.set({
    previewDone: state.previewDone, layout: state.layout, matched: state.matched,
    streak: state.streak, cooldownUntil: state.cooldownUntil,
  });

  let phase = 'intro';   // intro → play (⇄ cooldown) → done
  let first = null;      // id of the first flipped card in the current turn
  let busy = false;
  let completed = false;

  // ── markup ──
  root.innerHTML = `
    <div class="bb-badge">⏱ One 4-second look, then the board shuffles</div>
    <p class="bb-subtitle"></p>
    <div class="bb-instructions">
      <div class="bb-rule"><span>🎯</span><span>Each purple <strong>⚡ CIRCUIT</strong> card describes a behaviour. Exactly <strong>one</strong> teal <strong>🌐 SYSTEM</strong> card is the real device built on it.</span></div>
      <div class="bb-rule"><span>👀</span><span>You get <strong>one look</strong> at the face-up board, then it shuffles. Face-down cards all look the same.</span></div>
      <div class="bb-rule"><span>🃏</span><span>Flip <strong>one purple and one teal</strong> card per turn. Two of the same colour don't count.</span></div>
      <div class="bb-rule"><span>🚨</span><span><strong>3 wrong pairs in a row</strong> = 15 s cooldown. The board doesn't like guessers.</span></div>
      <div class="bb-rule"><span>✅</span><span>Match all <strong>9 pairs</strong>. Read every word: some cards look like twins.</span></div>
    </div>
    <div class="bb-stats">
      <div class="bb-stat"><div class="bb-stat__val cm-s-matched">0/9</div><div class="bb-stat__lbl">Matched</div></div>
      <div class="bb-stat"><div class="bb-stat__val cm-s-streak">0</div><div class="bb-stat__lbl">Wrong streak</div></div>
      <div class="bb-stat"><div class="bb-stat__val cm-s-left">9</div><div class="bb-stat__lbl">Remaining</div></div>
    </div>
    <div class="cm-study" hidden>
      <div class="cm-study__title">👀 Study the cards!</div>
      <div class="cm-study__count bb-mono">3</div>
      <div class="bb-progress"><div class="bb-progress__fill cm-study__bar"></div></div>
    </div>
    <div class="bb-penalty cm-penalty">
      <div class="bb-penalty__title">🚨 Too many wrong guesses: cooling down</div>
      <div class="bb-penalty__count cm-penalty__count">15</div>
    </div>
    <div class="cm-board">
      <div class="cm-grid"></div>
      <div class="bb-flash"></div>
    </div>
    <div class="bb-hidden-hint cm-secret">two teal cards ride in the same car · only one of them fades away · the other one listens for walls</div>
    <div class="bb-feedback cm-feedback"></div>
  `;

  const $ = (sel) => root.querySelector(sel);
  const on = (el, ev, fn) => el.addEventListener(ev, fn, { signal: ctx.signal });
  $('.bb-subtitle').textContent = CONTENT.subtitle;
  const grid = $('.cm-grid');
  const board = $('.cm-board');
  const flash = $('.bb-flash');
  const feedback = $('.cm-feedback');
  const study = $('.cm-study');
  const penalty = $('.cm-penalty');

  // ── cards ──
  const els = {};
  for (const c of cards) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = `cm-card cm-card--${c.side}`;
    el.dataset.id = c.id;
    el.setAttribute('aria-label', 'Face-down card');
    el.innerHTML = `
      <span class="cm-card__inner">
        <span class="cm-face cm-face--down">${ART_DOWN}<span class="cm-down__chip bb-mono">BLACK·BOX</span><span class="cm-down__q bb-mono">?</span></span>
        <span class="cm-face cm-face--up">
          ${c.side === 'circuit' ? ART_CIRCUIT : ART_SYSTEM}
          <span class="cm-tag bb-mono">${c.side === 'circuit' ? '⚡ CIRCUIT' : '🌐 SYSTEM'}</span>
          <span class="cm-icon">${c.side === 'circuit' ? '⚡' : (c.icon || '🌐')}</span>
          <span class="cm-text"></span>
        </span>
      </span>`;
    el.querySelector('.cm-text').textContent = c.text;
    on(el, 'click', () => onCard(c.id));
    els[c.id] = el;
  }

  const isMatched = (id) => state.matched.includes(id);
  const placeCards = () => grid.append(...state.layout.map((id) => els[id]));
  const setUp = (id, up) => {
    const el = els[id];
    el.classList.toggle('is-up', up);
    el.setAttribute('aria-label', up ? `${byId[id].side === 'circuit' ? 'Circuit' : 'System'} card: ${byId[id].text}` : 'Face-down card');
  };

  function setFeedback(kind, text) {
    feedback.className = 'bb-feedback cm-feedback' + (kind ? ' is-' + kind : '');
    feedback.textContent = text || '';
  }
  function renderStats() {
    const m = Math.floor(state.matched.length / 2);
    $('.cm-s-matched').textContent = `${m}/${totalPairs}`;
    const s = $('.cm-s-streak');
    s.textContent = String(state.streak);
    s.classList.toggle('is-hot', state.streak > 0);
    $('.cm-s-left').textContent = String(totalPairs - m);
  }
  function renderBoard() {
    for (const id of allIds) {
      const m = isMatched(id);
      els[id].classList.toggle('is-matched', m);
      setUp(id, m);
    }
    board.classList.toggle('is-locked', phase !== 'play' || busy);
  }
  const replay = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

  function dealIn(stagger) {
    allIds.forEach((id) => els[id].classList.remove('is-dealing'));
    void grid.offsetWidth;
    state.layout.forEach((id, i) => {
      const el = els[id];
      el.style.animationDelay = `${i * stagger}ms`;
      el.classList.add('is-dealing');
    });
    const total = state.layout.length * stagger + 520;
    return wait(total).then(() => {
      allIds.forEach((id) => { els[id].classList.remove('is-dealing'); els[id].style.animationDelay = ''; });
    });
  }

  // Fly the given cards to the board centre, reorder them into `newLayout`, fly them back.
  async function shuffleAnim(ids, newLayout) {
    const cx = grid.clientWidth / 2, cy = grid.clientHeight / 2;
    const offset = (el) => [cx - (el.offsetLeft + el.offsetWidth / 2), cy - (el.offsetTop + el.offsetHeight / 2)];
    const rot = {};
    ids.forEach((id, i) => {
      const el = els[id];
      const [dx, dy] = offset(el);
      rot[id] = (Math.random() * 24 - 12).toFixed(1);
      el.style.zIndex = String(10 + i);
      el.style.transition = 'transform .4s var(--ease-move)';
      el.style.transform = `translate(${dx}px, ${dy}px) rotate(${rot[id]}deg) scale(.82)`;
    });
    await wait(440);
    state.layout = newLayout;
    placeCards();
    ids.forEach((id) => {
      const el = els[id];
      el.style.transition = 'none';
      const [dx, dy] = offset(el);
      el.style.transform = `translate(${dx}px, ${dy}px) rotate(${rot[id]}deg) scale(.82)`;
    });
    void grid.offsetWidth;
    ids.forEach((id, i) => {
      const el = els[id];
      el.style.transition = `transform .45s var(--ease-move) ${i * 28}ms`;
      el.style.transform = '';
    });
    await wait(460 + ids.length * 28);
    ids.forEach((id) => { const el = els[id]; el.style.transition = ''; el.style.transform = ''; el.style.zIndex = ''; });
  }

  // Shuffle only the unmatched cards among their own positions.
  function reshuffledLayout() {
    const slots = [], loose = [];
    state.layout.forEach((id, i) => { if (!isMatched(id)) { slots.push(i); loose.push(id); } });
    let perm = loose;
    for (let t = 0; t < 12 && loose.length > 1; t++) {
      perm = shuffled(loose);
      if (perm.every((id, k) => id !== loose[k])) break;
    }
    const next = [...state.layout];
    slots.forEach((pos, k) => { next[pos] = perm[k]; });
    return next;
  }

  // ── preview (first visit only) ──
  async function runPreview() {
    const finalLayout = shuffled(allIds);
    state.previewDone = true;
    const shown = state.layout;
    state.layout = finalLayout;
    save();                                   // a refresh from here on skips the preview
    state.layout = shown;
    placeCards();
    grid.classList.add('is-instant');           // no flip transition while setting up
    renderBoard();
    allIds.forEach((id) => setUp(id, true));
    void grid.offsetWidth;
    grid.classList.remove('is-instant');
    await dealIn(55);
    study.hidden = false;
    const bar = $('.cm-study__bar');
    const count = $('.cm-study__count');
    bar.style.transition = 'none';
    bar.style.width = '100%';
    void bar.offsetWidth;
    bar.style.transition = `width ${CONTENT.previewMs}ms linear`;
    bar.style.width = '0%';
    const step = CONTENT.previewMs / 3;
    for (const n of [3, 2, 1]) {
      count.textContent = String(n);
      replay(count, 'is-beat');
      await wait(step);
    }
    study.hidden = true;
    allIds.forEach((id, i) => later(() => setUp(id, false), i * 18));
    await wait(cards.length * 18 + 480);
    setFeedback('info', '🔀 Shuffling…');
    await shuffleAnim(shuffled(state.layout), finalLayout);
    startPlay();
    setFeedback('info', 'Go! Flip one purple and one teal card.');
  }

  function startPlay() {
    phase = 'play';
    renderBoard();
    if (state.cooldownUntil > Date.now()) startCooldown(false);
  }

  // ── cooldown + reshuffle ──
  function startCooldown(reshuffle) {
    phase = 'cooldown';
    renderBoard();
    penalty.classList.add('is-show');
    const cnt = $('.cm-penalty__count');
    const tick = () => {
      const left = Math.max(0, Math.ceil((state.cooldownUntil - Date.now()) / 1000));
      cnt.textContent = String(left);
      if (left <= 0) {
        intervals.forEach(clearInterval); intervals.clear();
        penalty.classList.remove('is-show');
        state.cooldownUntil = 0;
        save();
        phase = 'play';
        renderBoard();
        setFeedback('info', 'Cooldown over. Read before you flip.');
      }
    };
    intervals.add(setInterval(() => { if (alive) tick(); }, 250));
    tick();
    if (reshuffle) {
      const loose = state.layout.filter((id) => !isMatched(id));
      const next = state.pendingLayout || state.layout;
      delete state.pendingLayout;
      if (loose.length >= 2) {
        setFeedback('warning', "🔀 The board doesn't like guessers: the face-down cards just moved.");
        shuffleAnim(shuffled(loose), next);
      }
    }
  }

  // ── a turn ──
  async function onCard(id) {
    if (phase !== 'play' || busy || completed) return;
    if (isMatched(id) || id === first) return;
    setUp(id, true);
    if (!first) { first = id; setFeedback(null); return; }

    const a = first, b = id;
    first = null;
    if (byId[a].side === byId[b].side) {
      busy = true; renderBoard();
      const colour = byId[a].side === 'circuit' ? 'purple ⚡ CIRCUIT' : 'teal 🌐 SYSTEM';
      setFeedback('warning', `⚠️ Two ${colour} cards. A pair is one purple + one teal. (Not counted as wrong.)`);
      await wait(950);
      setUp(a, false); setUp(b, false);
      await wait(300);
      busy = false; renderBoard();
      return;
    }

    busy = true; renderBoard();
    let ok = false, failed = false;
    try {
      ok = await ctx.checkAnswer('pair', [a, b]);
    } catch {
      failed = true;
    }
    if (!alive) return;

    if (failed) {
      setFeedback('warning', 'Could not reach the server. Try that pair again.');
      await wait(800);
      setUp(a, false); setUp(b, false);
      busy = false; renderBoard();
      return;
    }

    if (ok) {
      state.matched.push(a, b);
      state.streak = 0;
      save();
      [a, b].forEach((x) => { els[x].classList.add('is-matched'); replay(els[x], 'is-pop'); });
      renderStats();
      const m = state.matched.length / 2;
      if (m >= totalPairs) {
        phase = 'done';
        busy = false; renderBoard();
        grid.classList.add('is-solved');
        setFeedback('success', '✅ All 9 pairs matched. Every circuit found its system!');
        later(finish, 1200);
        return;
      }
      setFeedback('success', `✅ Match! ${totalPairs - m} pair${totalPairs - m === 1 ? '' : 's'} to go.`);
      busy = false; renderBoard();
      return;
    }

    // wrong
    state.streak += 1;
    const trip = state.streak >= CONTENT.maxWrongStreak;
    if (trip) {
      state.streak = 0;
      state.cooldownUntil = Date.now() + CONTENT.cooldownMs;
      const current = state.layout;
      state.pendingLayout = reshuffledLayout();
      state.layout = state.pendingLayout;    // persist the new positions right away (refresh-proof)
      save();
      state.layout = current;                // the DOM still shows the old order until the animation
    } else {
      save();
    }
    renderStats();
    [a, b].forEach((x) => replay(els[x], 'is-wrong'));
    replay(flash, 'is-flash');
    setFeedback('error', trip
      ? '🚨 Three wrong in a row. Cooldown, and the board noticed…'
      : `❌ Not a pair. Wrong streak ${state.streak}/${CONTENT.maxWrongStreak}.`);
    await wait(750);
    setUp(a, false); setUp(b, false);
    [a, b].forEach((x) => els[x].classList.remove('is-wrong'));
    await wait(450);
    busy = false;
    if (trip) startCooldown(true);
    else renderBoard();
  }

  function finish() {
    if (completed) return;
    completed = true;
    ctx.complete();
  }

  // ── start ──
  renderStats();
  if (!state.previewDone) {
    runPreview();
  } else {
    placeCards();
    grid.classList.add('is-instant');
    renderBoard();
    void grid.offsetWidth;
    grid.classList.remove('is-instant');
    if (state.matched.length >= cards.length) {
      phase = 'done';
      grid.classList.add('is-solved');
      setFeedback('success', '✅ All 9 pairs matched.');
      later(finish, 600);
    } else {
      dealIn(30).then(startPlay);
    }
  }

  return {
    unmount() {
      alive = false;
      timers.forEach(clearTimeout); timers.clear();
      intervals.forEach(clearInterval); intervals.clear();
    },
  };
}
