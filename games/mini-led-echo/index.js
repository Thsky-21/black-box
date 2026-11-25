import { CONTENT } from './content.js';

export const meta = {
  id: 'mini-led-echo',
  kind: 'mini',
  title: 'LED Echo',
  answerKeys: ['level-1', 'level-2', 'level-3'],
  estimatedMinutes: 4,
};

const TRACES = `<svg class="le-traces" viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true">
  <path d="M0 40 H70 L90 60 H160"/><path d="M400 50 H320 L300 70 H250"/>
  <path d="M0 250 H60 L85 225 H150"/><path d="M400 260 H330 L310 240 H260"/>
  <path d="M200 0 V30 L215 45 V70"/><path d="M200 300 V270 L185 255 V230"/>
  <circle cx="160" cy="60" r="3"/><circle cx="250" cy="70" r="3"/><circle cx="150" cy="225" r="3"/><circle cx="260" cy="240" r="3"/><circle cx="215" cy="70" r="3"/><circle cx="185" cy="230" r="3"/>
</svg>`;

export function mount(root, ctx) {
  const P = 'game-mini-led-echo';
  root.classList.add(P);
  const levels = CONTENT.levels;
  const colourIds = CONTENT.leds.map((l) => l.id);

  // ── timers (all cleared in unmount) ──
  const timeouts = new Set();
  const intervals = new Set();
  const later = (fn, ms) => { const t = setTimeout(() => { timeouts.delete(t); fn(); }, ms); timeouts.add(t); return t; };
  const every = (fn, ms) => { const t = setInterval(fn, ms); intervals.add(t); return t; };
  const stopEvery = (t) => { clearInterval(t); intervals.delete(t); };

  // ── state (restored from ctx.progress) ──
  const saved = ctx.progress.get() || {};
  const keys = levels.map((l) => l.key);
  const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
  const state = {
    solved: Array.isArray(saved.solved) ? saved.solved.filter((k) => keys.includes(k)) : [],
    watches: obj(saved.watches),   // key → how many times the sequence was played
    streak: obj(saved.streak),     // key → wrong entries in a row (mirrors the server's count)
    lockUntil: Number.isFinite(saved.lockUntil) ? saved.lockUntil : 0,
    lockKind: saved.lockKind === 'jam' ? 'jam' : 'wrong',
  };
  const save = () => ctx.progress.set({
    solved: state.solved, watches: state.watches, streak: state.streak,
    lockUntil: state.lockUntil, lockKind: state.lockKind,
  });

  let input = [];
  let playing = false;
  let warming = false;
  let busy = false;
  let locked = false;
  let done = false;
  let completed = false;
  let lockTimer = null;
  let warmTimer = null;

  const levelIdx = () => levels.findIndex((l) => !state.solved.includes(l.key));
  const cur = () => levels[levelIdx()] || null;
  const watchesOf = (lvl) => state.watches[lvl.key] || 0;

  // ── markup ──
  root.innerHTML = `
    <div class="bb-badge">⏱ First playback is free · every replay costs <span class="bb-mono">3 s</span> · a wrong echo locks the board</div>
    <p class="bb-subtitle">${CONTENT.subtitle}</p>
    <div class="bb-instructions">
      <div class="bb-rule"><span>🎯</span><span>Press <strong>Watch</strong>, memorise the flashes, then tap them back on the LEDs.</span></div>
      <div class="bb-rule"><span>🔢</span><span>Each level has a <strong>fixed length</strong>. When the last dot fills, your echo is sent automatically.</span></div>
      <div class="bb-rule"><span>🪞</span><span><strong>Level 2</strong> runs through a mirror pinned at the very centre of the board.</span></div>
      <div class="bb-rule"><span>⏪</span><span><strong>Level 3</strong> is an echo: the last signal returns first.</span></div>
      <div class="bb-rule"><span>🚨</span><span>A wrong echo locks the board for <strong>5 s</strong>. Replays after the first one need a <strong>3 s</strong> warm-up.</span></div>
      <div class="bb-rule"><span>✅</span><span>Clear all <strong>3 levels</strong> to finish.</span></div>
    </div>

    <div class="le-stats">
      <div class="bb-pips le-pips">${levels.map((_, i) => `<div class="bb-pip" data-i="${i}">${i + 1}</div>`).join('')}</div>
      <div class="bb-stat"><div class="bb-stat__val le-steps">0</div><div class="bb-stat__lbl">Steps</div></div>
      <div class="bb-stat"><div class="bb-stat__val le-watches">0</div><div class="bb-stat__lbl">Playbacks</div></div>
    </div>

    <div class="bb-penalty le-penalty">
      <div class="bb-penalty__title le-penalty__title"></div>
      <div class="bb-penalty__count le-penalty__count">0</div>
    </div>

    <div class="le-panel-wrap">
      <div class="le-panel">
        ${TRACES}
        <div class="le-head">
          <span class="bb-label le-tag"></span>
          <span class="le-status bb-mono"><span class="le-status__dot"></span><span class="le-status__txt"></span></span>
        </div>
        <p class="le-note"></p>
        <div class="le-grid">
          ${CONTENT.leds.map((l) => `
            <button class="le-led le-led--${l.id}" type="button" data-c="${l.id}" aria-label="${l.id} LED">
              <span class="le-led__lbl bb-mono">${l.label}</span>
            </button>`).join('')}
        </div>
        <div class="le-dots" aria-label="Presses entered"></div>
        <div class="bb-hidden-hint le-hidden"></div>
      </div>
      <div class="bb-flash"></div>
    </div>

    <div class="le-actions">
      <button class="bb-btn bb-btn--gradient le-watch" type="button"></button>
      <button class="bb-btn bb-btn--ghost le-clear" type="button">✕ Clear</button>
    </div>
    <div class="bb-feedback le-feedback"></div>
  `;

  const $ = (sel) => root.querySelector(sel);
  const $$ = (sel) => [...root.querySelectorAll(sel)];
  const on = (el, ev, fn) => el.addEventListener(ev, fn, { signal: ctx.signal });
  const panel = $('.le-panel');
  const flash = $('.bb-flash');
  const ledEls = Object.fromEntries($$('.le-led').map((b) => [b.dataset.c, b]));
  const watchBtn = $('.le-watch');
  const clearBtn = $('.le-clear');
  const dotsEl = $('.le-dots');
  const feedback = $('.le-feedback');
  const penaltyEl = $('.le-penalty');
  const statusTxt = $('.le-status__txt');
  const statusEl = $('.le-status');

  const replay = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

  function setFeedback(kind, text) {
    feedback.className = 'bb-feedback le-feedback' + (kind ? ' is-' + kind : '');
    feedback.textContent = text || '';
  }

  // ── render ──
  function canInput() {
    const lvl = cur();
    return !!lvl && !playing && !warming && !busy && !locked && !done && watchesOf(lvl) > 0;
  }

  function setStatus(kind, text) {
    statusEl.dataset.kind = kind;
    statusTxt.textContent = text;
  }

  function renderStatus() {
    const lvl = cur();
    if (done) return setStatus('ok', 'ALL CHANNELS CLEAR');
    if (!lvl) return;
    if (busy) return setStatus('busy', 'CHECKING…');
    if (locked) return setStatus('err', 'BOARD LOCKED');
    if (playing) return setStatus('busy', 'RECEIVING…');
    if (warming) return;   // the warm-up countdown writes its own status
    if (watchesOf(lvl) === 0) return setStatus('idle', 'PRESS WATCH');
    setStatus('live', `YOUR TURN · ${input.length}/${lvl.flash.length}`);
  }

  function renderDots() {
    const lvl = cur();
    const n = lvl ? lvl.flash.length : 0;
    let html = '';
    for (let i = 0; i < n; i++) {
      const c = input[i];
      html += `<span class="le-dot${c ? ' is-filled le-dot--' + c : ''}"></span>`;
    }
    dotsEl.innerHTML = html;
  }

  function renderControls() {
    const lvl = cur();
    const w = lvl ? watchesOf(lvl) : 0;
    if (!warming) watchBtn.textContent = w === 0 ? '▶ Watch the signal' : `↻ Watch again (${CONTENT.replayWaitMs / 1000} s wait)`;
    watchBtn.disabled = !lvl || done || playing || warming || busy || locked;
    clearBtn.disabled = !lvl || done || busy || playing || input.length === 0;
    panel.classList.toggle('is-input', canInput());
    $('.le-watches').textContent = String(w);
    renderStatus();
  }

  function renderLevel() {
    const i = levelIdx();
    const lvl = levels[i];
    $$('.le-pips .bb-pip').forEach((p, k) => {
      p.classList.toggle('is-done', state.solved.includes(levels[k].key));
      p.classList.toggle('is-current', k === i);
    });
    if (lvl) {
      $('.le-tag').textContent = lvl.tag;
      $('.le-note').textContent = lvl.note;
      $('.le-hidden').textContent = lvl.hidden;
      $('.le-steps').textContent = String(lvl.flash.length);
      panel.dataset.level = String(i + 1);
    }
    renderDots();
    renderControls();
  }

  // ── LEDs ──
  function lightOn(c) {
    const el = ledEls[c];
    if (!el) return;
    el.classList.add('is-on');
    replay(el, 'is-flare');
  }
  function lightOff(c) { ledEls[c]?.classList.remove('is-on'); }
  function allOff() { colourIds.forEach(lightOff); }

  // ── playback ──
  function play() {
    const lvl = cur();
    if (!lvl) return;
    playing = true;
    input = [];
    state.watches[lvl.key] = watchesOf(lvl) + 1;
    save();
    setFeedback('info', 'Receiving… watch closely.');
    renderLevel();
    const step = lvl.stepMs;
    const lead = 450;
    lvl.flash.forEach((c, k) => {
      later(() => lightOn(c), lead + k * step);
      later(() => lightOff(c), lead + k * step + Math.round(step * 0.6));
    });
    later(() => {
      playing = false;
      allOff();
      setFeedback('info', `Signal sent. Echo all ${lvl.flash.length} steps.`);
      renderControls();
    }, lead + lvl.flash.length * step + 150);
  }

  function onWatch() {
    const lvl = cur();
    if (!lvl || done || playing || warming || busy || locked) return;
    if (watchesOf(lvl) === 0) return play();
    // replays need a warm-up
    warming = true;
    input = [];
    renderDots();
    let left = Math.ceil(CONTENT.replayWaitMs / 1000);
    const tick = () => {
      watchBtn.textContent = `⏳ Warming up… ${left}`;
      setStatus('warn', `WARMING UP · ${left}`);
    };
    renderControls();
    tick();
    warmTimer = every(() => {
      left -= 1;
      if (left > 0) return tick();
      stopEvery(warmTimer);
      warmTimer = null;
      warming = false;
      play();
    }, 1000);
  }

  // ── input ──
  function onPress(c) {
    const lvl = cur();
    if (!lvl || done) return;
    if (!canInput()) {
      if (!playing && !warming && !busy && !locked && watchesOf(lvl) === 0) {
        setFeedback('warning', 'Nothing received yet. Press Watch first.');
        replay(flash, 'is-flash');
      }
      return;
    }
    if (input.length >= lvl.flash.length) return;
    input.push(c);
    const el = ledEls[c];
    el.classList.add('is-on');
    replay(el, 'is-flare');
    later(() => { if (!playing) el.classList.remove('is-on'); }, 220);
    renderDots();
    dotsEl.children[input.length - 1]?.classList.add('is-pop');
    renderControls();
    if (input.length === lvl.flash.length) later(submit, 260);
  }

  function onClear() {
    if (busy || playing || done) return;
    input = [];
    setFeedback(null);
    renderDots();
    renderControls();
  }

  async function submit() {
    const lvl = cur();
    if (!lvl || busy || done || input.length !== lvl.flash.length) return;
    busy = true;
    renderControls();
    setFeedback('info', 'Checking your echo…');
    let ok = false;
    let failed = false;
    try {
      ok = await ctx.checkAnswer(lvl.key, input.slice());
    } catch {
      failed = true;
    }
    busy = false;
    if (failed) {
      input = [];
      renderDots();
      renderControls();
      setFeedback('warning', 'Could not reach the server. Enter the sequence again.');
      return;
    }
    if (ok) return onCorrect(lvl);
    onWrong(lvl);
  }

  function onCorrect(lvl) {
    state.solved.push(lvl.key);
    state.streak[lvl.key] = 0;
    save();
    panel.classList.add('is-solved');
    colourIds.forEach((c) => { ledEls[c].classList.add('is-on'); replay(ledEls[c], 'is-flare'); });
    const pip = $(`.le-pips .bb-pip[data-i="${levels.indexOf(lvl)}"]`);
    pip.classList.add('is-done');
    replay(pip, 'is-pop');
    const next = cur();
    if (!next) {
      done = true;
      setFeedback('success', '✅ All three channels echoed perfectly. Board unlocked!');
      renderControls();
      later(() => { if (!completed) { completed = true; ctx.complete(); } }, 1300);
      return;
    }
    busy = true;   // hold the board during the transition
    setFeedback('success', `✅ ${lvl.tag.split('·')[0].trim()} cleared. Next: ${next.tag.split('·')[0].trim()}.`);
    renderControls();
    later(() => {
      busy = false;
      allOff();
      panel.classList.remove('is-solved');
      input = [];
      renderLevel();
      replay(panel, 'is-enter');
      setFeedback('info', next.note);
    }, 1400);
  }

  function onWrong(lvl) {
    const n = (state.streak[lvl.key] || 0) + 1;
    const jam = n >= CONTENT.jamAfter;
    state.streak[lvl.key] = jam ? 0 : n;
    input = [];
    replay(panel, 'is-wrong');
    replay(flash, 'is-flash');
    renderDots();
    if (jam) {
      setFeedback('error', '❌ Too many wrong echoes in a row. The board is jammed: any echo sent before the countdown ends will fail.');
      startLock(CONTENT.jamWaitMs, 'jam');
    } else {
      const left = CONTENT.jamAfter - n;
      setFeedback('error', `❌ That's not the echo the board expected. ${left} more miss${left === 1 ? '' : 'es'} in a row jams it for ${CONTENT.jamWaitMs / 1000} s.`);
      startLock(CONTENT.wrongWaitMs, 'wrong');
    }
  }

  // ── lockout (wrong echo / jam) ──
  function startLock(ms, kind) {
    state.lockUntil = Date.now() + ms;
    state.lockKind = kind;
    save();
    runLock();
  }

  function runLock() {
    const remaining = () => Math.max(0, state.lockUntil - Date.now());
    if (remaining() <= 0) return;
    locked = true;
    $('.le-penalty__title').textContent = state.lockKind === 'jam' ? '📡 Signal jammed: board offline' : '⚠️ Wrong echo: board locked';
    penaltyEl.classList.add('is-show');
    const count = $('.le-penalty__count');
    const draw = () => { count.textContent = String(Math.ceil(remaining() / 1000)); };
    draw();
    renderControls();
    if (lockTimer) stopEvery(lockTimer);
    lockTimer = every(() => {
      draw();
      if (remaining() > 0) return;
      stopEvery(lockTimer);
      lockTimer = null;
      locked = false;
      state.lockUntil = 0;
      save();
      penaltyEl.classList.remove('is-show');
      setFeedback('info', 'Board back online. Watch again, or echo from memory.');
      renderControls();
    }, 200);
  }

  // ── wire up ──
  Object.values(ledEls).forEach((el) => on(el, 'click', () => onPress(el.dataset.c)));
  on(watchBtn, 'click', onWatch);
  on(clearBtn, 'click', onClear);

  // ── start ──
  if (levelIdx() < 0) {
    // everything was already solved before a refresh
    done = true;
    renderLevel();
    panel.classList.add('is-solved');
    setFeedback('success', '✅ All three channels echoed perfectly. Board unlocked!');
    later(() => { if (!completed) { completed = true; ctx.complete(); } }, 600);
  } else {
    renderLevel();
    if (state.lockUntil > Date.now()) runLock();
    else if (state.lockUntil) { state.lockUntil = 0; save(); }
    const lvl = cur();
    if (!locked) setFeedback('info', watchesOf(lvl) > 0 ? `${lvl.tag.split('·')[0].trim()}: press Watch to see the signal again, or echo it from memory.` : lvl.note);
  }

  return {
    unmount() {
      timeouts.forEach(clearTimeout);
      timeouts.clear();
      intervals.forEach(clearInterval);
      intervals.clear();
    },
  };
}
